import { Router, Request, Response } from 'express'
import { body, validationResult } from 'express-validator'
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth'
import SwipeAction from '../models/SwipeAction'
import Artwork from '../models/Artwork'
import Match from '../models/Match'

const router = Router()

// POST /api/swipes - Record a swipe action
router.post('/', [
  authenticateToken,
  body('artworkId').isMongoId().withMessage('Valid artwork ID is required'),
  body('action').isIn(['like', 'pass', 'super_like']).withMessage('Action must be like, pass, or super_like')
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

    const { artworkId, action } = req.body

    // Check if artwork exists
    const artwork = await Artwork.findById(artworkId).populate('artist')
    if (!artwork) {
      return res.status(404).json({
        success: false,
        message: 'Artwork not found'
      })
    }

    // Check if user already swiped on this artwork
    const existingSwipe = await SwipeAction.findOne({
      user: req.user!._id,
      artwork: artworkId
    })

    if (existingSwipe) {
      return res.status(409).json({
        success: false,
        message: 'You have already swiped on this artwork'
      })
    }

    // Create swipe action
    const swipeAction = new SwipeAction({
      user: req.user!._id,
      artwork: artworkId,
      action,
      timestamp: new Date()
    })

    await swipeAction.save()

    // Check for mutual like (match) if this was a like or super_like
    let match = null
    let isNewMatch = false
    if (action === 'like' || action === 'super_like') {
      // Check if there's already an existing match for this buyer-artwork combination
      const existingMatch = await Match.findOne({
        buyer: req.user!._id,
        artwork: artworkId,
        artist: artwork.artist
      })

      if (existingMatch) {
        return res.status(409).json({
          success: false,
          message: 'Match already exists for this artwork'
        })
      }

      // Create a new match
      match = new Match({
        buyer: req.user!._id,
        artwork: artworkId,
        artist: artwork.artist,
        status: 'pending',
        mutualMatch: false,
        matchType: 'buyer_interest',
        buyerLikedAt: new Date(),
        metadata: {
          swipeType: action
        }
      })

      await match.save()
      isNewMatch = true

      // Check if this creates a mutual match scenario
      // This could happen if the artist has previously liked the buyer's profile or artwork
      // For now, we'll keep it simple - artist needs to explicitly accept the match
    }

    res.status(201).json({
      success: true,
      message: 'Swipe recorded successfully',
      data: {
        swipe: swipeAction,
        match: match ? {
          _id: match._id,
          status: match.status,
          matchedAt: match.matchedAt,
          mutualMatch: match.mutualMatch,
          matchType: match.matchType,
          isNewMatch
        } : null
      }
    })

  } catch (error: any) {
    console.error('Record swipe error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to record swipe',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// GET /api/swipes/stats - Get user's swipe statistics
router.get('/stats', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const stats = await SwipeAction.aggregate([
      { $match: { user: req.user!._id } },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 },
          todayCount: {
            $sum: {
              $cond: [
                { $gte: ['$timestamp', today] },
                1,
                0
              ]
            }
          }
        }
      }
    ])

    const result = {
      totalSwipes: 0,
      likes: 0,
      passes: 0,
      superLikes: 0,
      todaySwipes: 0,
      matches: 0
    }

    stats.forEach(stat => {
      result.totalSwipes += stat.count
      result.todaySwipes += stat.todayCount

      switch (stat._id) {
        case 'like':
          result.likes = stat.count
          break
        case 'pass':
          result.passes = stat.count
          break
        case 'super_like':
          result.superLikes = stat.count
          break
      }
    })

    // Get matches count
    const matchesCount = await Match.countDocuments({
      $or: [
        { buyer: req.user!._id },
        { artist: req.user!._id }
      ]
    })

    result.matches = matchesCount

    res.json({
      success: true,
      data: result
    })

  } catch (error: any) {
    console.error('Get swipe stats error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get swipe statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// DELETE /api/swipes/undo - Undo last swipe (within time limit)
router.delete('/undo', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const timeLimit = 5 * 60 * 1000 // 5 minutes
    const cutoffTime = new Date(Date.now() - timeLimit)

    // Find the most recent swipe
    const lastSwipe = await SwipeAction.findOne({
      user: req.user!._id,
      timestamp: { $gte: cutoffTime }
    }).sort({ timestamp: -1 })

    if (!lastSwipe) {
      return res.status(400).json({
        success: false,
        message: 'No recent swipe found or time limit exceeded'
      })
    }

    // Delete the swipe
    await SwipeAction.findByIdAndDelete(lastSwipe._id)

    // If there was a match created from this swipe, remove it too
    if (lastSwipe.action === 'like' || lastSwipe.action === 'super_like') {
      await Match.findOneAndDelete({
        buyer: req.user!._id,
        artwork: lastSwipe.artwork,
        status: 'pending'
      })
    }

    res.json({
      success: true,
      message: 'Swipe undone successfully'
    })

  } catch (error: any) {
    console.error('Undo swipe error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to undo swipe',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// GET /api/swipes/history - Get user's swipe history
router.get('/history', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1
    const limit = parseInt(req.query.limit as string) || 50
    const skip = (page - 1) * limit

    const swipes = await SwipeAction.find({ user: req.user!._id })
      .populate({
        path: 'artwork',
        populate: {
          path: 'artist',
          select: 'firstName lastName profileImage'
        }
      })
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)

    const total = await SwipeAction.countDocuments({ user: req.user!._id })
    const hasMore = skip + swipes.length < total

    res.json({
      success: true,
      data: swipes,
      total,
      page,
      limit,
      hasMore
    })

  } catch (error: any) {
    console.error('Get swipe history error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get swipe history',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

export default router
