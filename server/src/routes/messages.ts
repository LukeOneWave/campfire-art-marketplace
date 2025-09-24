import { Router, Response } from 'express'
import { query, param, body, validationResult } from 'express-validator'
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth'
import Message, { Conversation } from '../models/Message'
import Match from '../models/Match'
import { getSocketManager } from '../socket/socketManager'

const router = Router()

// GET /api/messages/conversations - Get user's conversations
router.get('/conversations', [
  authenticateToken,
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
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

    const conversations = await Conversation.find({
      participants: req.user!._id,
      isActive: true
    })
      .populate({
        path: 'participants',
        select: 'firstName lastName profileImage',
        match: { _id: { $ne: req.user!._id } }
      })
      .populate({
        path: 'artwork',
        select: 'title images price'
      })
      .populate({
        path: 'lastMessage',
        select: 'content messageType sentAt isRead sender'
      })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)

    const total = await Conversation.countDocuments({
      participants: req.user!._id,
      isActive: true
    })

    // Calculate unread count for each conversation
    const conversationsWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          conversation: conv._id,
          sender: { $ne: req.user!._id },
          isRead: false
        })

        return {
          ...conv.toObject(),
          unreadCount,
          partner: conv.participants[0] // First participant (excluding current user)
        }
      })
    )

    res.json({
      success: true,
      data: conversationsWithUnread,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasMore: skip + conversations.length < total
      }
    })

  } catch (error: any) {
    console.error('Get conversations error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get conversations',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// GET /api/messages/:conversationId - Get messages for a conversation
router.get('/:conversationId', [
  authenticateToken,
  param('conversationId').isMongoId().withMessage('Valid conversation ID is required'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('before').optional().isISO8601().withMessage('Before must be a valid date')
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

    const { conversationId } = req.params
    const page = parseInt(req.query.page as string) || 1
    const limit = parseInt(req.query.limit as string) || 50
    const skip = (page - 1) * limit
    const before = req.query.before as string

    // Verify user is part of the conversation
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user!._id,
      isActive: true
    })

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found or access denied'
      })
    }

    // Build query
    const query: any = { conversation: conversationId }
    if (before) {
      query.sentAt = { $lt: new Date(before) }
    }

    const messages = await Message.find(query)
      .populate({
        path: 'sender',
        select: 'firstName lastName profileImage'
      })
      .populate({
        path: 'replyTo',
        select: 'content sender messageType',
        populate: {
          path: 'sender',
          select: 'firstName lastName'
        }
      })
      .sort({ sentAt: -1 })
      .skip(skip)
      .limit(limit)

    const total = await Message.countDocuments({ conversation: conversationId })

    // Mark messages as read (only messages from other participants)
    await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: req.user!._id },
        isRead: false
      },
      { isRead: true }
    )

    res.json({
      success: true,
      data: messages.reverse(), // Reverse to get chronological order
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasMore: skip + messages.length < total
      }
    })

  } catch (error: any) {
    console.error('Get messages error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get messages',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// POST /api/messages/:conversationId - Send a message
router.post('/:conversationId', [
  authenticateToken,
  param('conversationId').isMongoId().withMessage('Valid conversation ID is required'),
  body('content').notEmpty().withMessage('Message content is required').isLength({ max: 1000 }).withMessage('Message too long'),
  body('messageType').optional().isIn(['text', 'image', 'artwork_link']).withMessage('Invalid message type'),
  body('replyTo').optional().isMongoId().withMessage('Reply to must be a valid message ID')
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

    const { conversationId } = req.params
    const { content, messageType = 'text', replyTo } = req.body

    // Verify conversation access
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user!._id,
      isActive: true
    })

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found or access denied'
      })
    }

    // Validate replyTo message if provided
    if (replyTo) {
      const replyMessage = await Message.findOne({
        _id: replyTo,
        conversation: conversationId
      })

      if (!replyMessage) {
        return res.status(400).json({
          success: false,
          message: 'Reply message not found in this conversation'
        })
      }
    }

    // Create message
    const message = new Message({
      conversation: conversationId,
      sender: req.user!._id,
      content,
      messageType,
      replyTo
    })

    await message.save()

    // Update conversation's last message and timestamp
    conversation.lastMessage = message._id
    await conversation.save()

    // Populate message for response
    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'firstName lastName profileImage')
      .populate({
        path: 'replyTo',
        select: 'content sender messageType',
        populate: {
          path: 'sender',
          select: 'firstName lastName'
        }
      })

    // Emit real-time message
    const socketManager = getSocketManager()
    if (socketManager) {
      socketManager.emitToConversation(conversationId, 'message:new', populatedMessage)

      // Emit notification to offline users
      const offlineParticipants = conversation.participants.filter(
        (participantId: any) => participantId.toString() !== req.user!._id.toString()
      )

      offlineParticipants.forEach((participantId: any) => {
        socketManager.emitToUser(participantId.toString(), 'notification:new_message', {
          conversationId,
          sender: req.user,
          preview: content.substring(0, 50),
          messageType
        })
      })
    }

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: populatedMessage
    })

  } catch (error: any) {
    console.error('Send message error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// PATCH /api/messages/:messageId/read - Mark message as read
router.patch('/:messageId/read', [
  authenticateToken,
  param('messageId').isMongoId().withMessage('Valid message ID is required')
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

    const { messageId } = req.params

    const message = await Message.findById(messageId)

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      })
    }

    // Verify user is part of the conversation
    const conversation = await Conversation.findOne({
      _id: message.conversation,
      participants: req.user!._id
    })

    if (!conversation) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    // Can't mark own messages as read
    if (message.sender.toString() === req.user!._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot mark your own message as read'
      })
    }

    message.isRead = true
    await message.save()

    // Emit read receipt
    const socketManager = getSocketManager()
    if (socketManager) {
      socketManager.emitToConversation(message.conversation.toString(), 'message:read', {
        messageId,
        readerId: req.user!._id
      })
    }

    res.json({
      success: true,
      message: 'Message marked as read'
    })

  } catch (error: any) {
    console.error('Mark message read error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to mark message as read',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// DELETE /api/messages/:messageId - Delete a message
router.delete('/:messageId', [
  authenticateToken,
  param('messageId').isMongoId().withMessage('Valid message ID is required')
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

    const { messageId } = req.params

    const message = await Message.findOne({
      _id: messageId,
      sender: req.user!._id
    })

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found or you can only delete your own messages'
      })
    }

    // Check if message is older than 24 hours
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
    if (message.sentAt < twentyFourHoursAgo) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete messages older than 24 hours'
      })
    }

    await Message.findByIdAndDelete(messageId)

    // Update conversation's last message if this was the last message
    const conversation = await Conversation.findById(message.conversation)
    if (conversation && conversation.lastMessage?.toString() === messageId) {
      const lastMessage = await Message.findOne({
        conversation: message.conversation
      }).sort({ sentAt: -1 })

      conversation.lastMessage = lastMessage ? lastMessage._id : undefined
      await conversation.save()
    }

    // Emit deletion event
    const socketManager = getSocketManager()
    if (socketManager) {
      socketManager.emitToConversation(message.conversation.toString(), 'message:deleted', {
        messageId,
        deletedBy: req.user!._id
      })
    }

    res.json({
      success: true,
      message: 'Message deleted successfully'
    })

  } catch (error: any) {
    console.error('Delete message error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to delete message',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// GET /api/messages/search/:conversationId - Search messages in conversation
router.get('/search/:conversationId', [
  authenticateToken,
  param('conversationId').isMongoId().withMessage('Valid conversation ID is required'),
  query('q').notEmpty().withMessage('Search query is required'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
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

    const { conversationId } = req.params
    const searchQuery = req.query.q as string
    const limit = parseInt(req.query.limit as string) || 20

    // Verify conversation access
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user!._id,
      isActive: true
    })

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found or access denied'
      })
    }

    // Search messages
    const messages = await Message.find({
      conversation: conversationId,
      content: { $regex: searchQuery, $options: 'i' }
    })
      .populate('sender', 'firstName lastName profileImage')
      .sort({ sentAt: -1 })
      .limit(limit)

    res.json({
      success: true,
      data: messages,
      total: messages.length
    })

  } catch (error: any) {
    console.error('Search messages error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to search messages',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

export default router
