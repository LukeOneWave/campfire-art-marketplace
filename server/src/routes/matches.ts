import { Router, Response } from 'express'
import { query, param, body, validationResult } from 'express-validator'
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth'
import Match from '../models/Match'
import { Conversation } from '../models/Message'
import User from '../models/User'
import Artwork from '../models/Artwork'

const router = Router()

// GET /api/matches - Get user's matches with pagination and filters
router.get('/', [
  authenticateToken,
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('status').optional().isIn(['pending', 'active', 'rejected', 'expired']).withMessage('Invalid status filter'),
  query('filter').optional().isIn(['recent', 'unread', 'all']).withMessage('Invalid filter type')
], async (req: AuthenticatedRequest, res: Response) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      })
    }

    const page = parseInt(req.query.page as string) || 1
    const limit = parseInt(req.query.limit as string) || 20
    const skip = (page - 1) * limit
    const statusFilter = req.query.status as string
    const filter = req.query.filter as string || 'all'

    // Build query
    const query: any = {
      $or: [
        { buyer: req.user!._id },
        { artist: req.user!._id }
      ]
    }

    if (statusFilter) {
      query.status = statusFilter
    }

    // Apply filters
    if (filter === 'recent') {
      query.lastActivity = { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } // Last 7 days
    } else if (filter === 'unread') {
      // Find matches with unread messages
      const conversationsWithUnread = await Conversation.find({
        participants: req.user!._id
      }).populate({
        path: 'lastMessage',
        match: { isRead: false, sender: { $ne: req.user!._id } }
      })

      const conversationIds = conversationsWithUnread
        .filter(conv => conv.lastMessage)
        .map(conv => conv._id)

      query.conversation = { $in: conversationIds }
    }

    const matches = await Match.find(query)
      .populate({
        path: 'buyer',
        select: 'firstName lastName profileImage'
      })
      .populate({
        path: 'artist',
        select: 'firstName lastName profileImage bio'
      })
      .populate({
        path: 'artwork',
        select: 'title description images price'
      })
      .populate({
        path: 'conversation',
        populate: {
          path: 'lastMessage',
          select: 'content messageType sentAt isRead'
        }
      })
      .sort({ lastActivity: -1 })
      .skip(skip)
      .limit(limit)

    const total = await Match.countDocuments(query)

    // Transform matches to include partner info
    const transformedMatches = matches.map(match => {
      const isUserBuyer = match.buyer._id.toString() === req.user!._id.toString()
      const partner = isUserBuyer ? match.artist : match.buyer

      return {
        _id: match._id,
        partner,
        artwork: match.artwork,
        status: match.status,
        matchedAt: match.matchedAt,
        lastActivity: match.lastActivity,
        mutualMatch: match.mutualMatch,
        matchType: match.matchType,
        conversation: match.conversation,
        metadata: match.metadata,
        userRole: isUserBuyer ? 'buyer' : 'artist'
      }
    })

    res.json({
      success: true,
      data: transformedMatches,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasMore: skip + matches.length < total
      }
    })

  } catch (error: any) {
    console.error('Get matches error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get matches',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// GET /api/matches/:id - Get specific match details
router.get('/:id', [
  authenticateToken,
  param('id').isMongoId().withMessage('Valid match ID is required')
], async (req: AuthenticatedRequest, res: Response) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      })
    }

    const match = await Match.findOne({
      _id: req.params.id,
      $or: [
        { buyer: req.user!._id },
        { artist: req.user!._id }
      ]
    })
      .populate({
        path: 'buyer',
        select: 'firstName lastName profileImage bio'
      })
      .populate({
        path: 'artist',
        select: 'firstName lastName profileImage bio'
      })
      .populate({
        path: 'artwork',
        select: 'title description images price dimensions medium'
      })
      .populate('conversation')

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Match not found'
      })
    }

    const isUserBuyer = match.buyer._id.toString() === req.user!._id.toString()
    const partner = isUserBuyer ? match.artist : match.buyer

    res.json({
      success: true,
      data: {
        _id: match._id,
        partner,
        artwork: match.artwork,
        status: match.status,
        matchedAt: match.matchedAt,
        lastActivity: match.lastActivity,
        mutualMatch: match.mutualMatch,
        matchType: match.matchType,
        conversation: match.conversation,
        metadata: match.metadata,
        userRole: isUserBuyer ? 'buyer' : 'artist'
      }
    })

  } catch (error: any) {
    console.error('Get match error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get match',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// PATCH /api/matches/:id - Accept or reject match
router.patch('/:id', [
  authenticateToken,
  param('id').isMongoId().withMessage('Valid match ID is required'),
  body('action').isIn(['accept', 'reject']).withMessage('Action must be accept or reject'),
  body('initialMessage').optional().isString().isLength({ max: 500 }).withMessage('Initial message must be a string with max 500 characters')
], async (req: AuthenticatedRequest, res: Response) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      })
    }

    const { action, initialMessage } = req.body

    const match = await Match.findOne({
      _id: req.params.id,
      artist: req.user!._id, // Only artist can accept/reject
      status: 'pending'
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Pending match not found or you are not authorized'
      })
    }

    if (action === 'accept') {
      await match.acceptMatch()

      // Create conversation if it doesn't exist
      if (!match.conversation) {
        const conversation = new Conversation({
          participants: [match.buyer, match.artist],
          artwork: match.artwork,
          isActive: true
        })
        await conversation.save()

        match.conversation = conversation._id
        await match.save()

        // Send initial message if provided
        if (initialMessage) {
          const Message = require('../models/Message').default
          const message = new Message({
            conversation: conversation._id,
            sender: req.user!._id,
            content: initialMessage,
            messageType: 'text'
          })
          await message.save()

          conversation.lastMessage = message._id
          await conversation.save()
        }
      }

      res.json({
        success: true,
        message: 'Match accepted successfully',
        data: match
      })
    } else {
      await match.rejectMatch()

      res.json({
        success: true,
        message: 'Match rejected',
        data: match
      })
    }

  } catch (error: any) {
    console.error('Update match error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to update match',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// DELETE /api/matches/:id - Unmatch or block user
router.delete('/:id', [
  authenticateToken,
  param('id').isMongoId().withMessage('Valid match ID is required'),
  body('reason').optional().isIn(['unmatch', 'block', 'inappropriate']).withMessage('Invalid reason')
], async (req: AuthenticatedRequest, res: Response) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      })
    }

    const match = await Match.findOne({
      _id: req.params.id,
      $or: [
        { buyer: req.user!._id },
        { artist: req.user!._id }
      ]
    })

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Match not found'
      })
    }

    // Deactivate conversation if it exists
    if (match.conversation) {
      await Conversation.findByIdAndUpdate(match.conversation, {
        isActive: false
      })
    }

    // Update match status
    match.status = 'expired'
    match.lastActivity = new Date()
    await match.save()

    res.json({
      success: true,
      message: 'Match removed successfully'
    })

  } catch (error: any) {
    console.error('Delete match error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to remove match',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// GET /api/matches/stats - Get match statistics
router.get('/stats/overview', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const stats = await Match.aggregate([
      {
        $match: {
          $or: [
            { buyer: req.user!._id },
            { artist: req.user!._id }
          ]
        }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ])

    const result = {
      total: 0,
      pending: 0,
      active: 0,
      rejected: 0,
      expired: 0,
      mutualMatches: 0
    }

    stats.forEach(stat => {
      result.total += stat.count
      result[stat._id as keyof typeof result] = stat.count
    })

    // Get mutual matches count
    const mutualMatchesCount = await Match.countDocuments({
      $or: [
        { buyer: req.user!._id },
        { artist: req.user!._id }
      ],
      mutualMatch: true,
      status: 'active'
    })

    result.mutualMatches = mutualMatchesCount

    res.json({
      success: true,
      data: result
    })

  } catch (error: any) {
    console.error('Get match stats error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get match statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

export default router
