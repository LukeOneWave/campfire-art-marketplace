import { Server as SocketIOServer } from 'socket.io'
import { AuthenticatedSocket } from './socketAuth'
import Message, { Conversation } from '../models/Message'
import Match from '../models/Match'

export const handleChatEvents = (socket: AuthenticatedSocket, io: SocketIOServer) => {
  // Join conversation room
  socket.on('conversation:join', async (data: { conversationId: string }) => {
    try {
      const { conversationId } = data

      // Verify user is part of this conversation
      const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: socket.userId,
        isActive: true
      })

      if (!conversation) {
        socket.emit('error', { message: 'Conversation not found or access denied' })
        return
      }

      socket.join(`conversation:${conversationId}`)
      socket.emit('conversation:joined', { conversationId })

      // Mark messages as read
      await Message.updateMany(
        {
          conversation: conversationId,
          sender: { $ne: socket.userId },
          isRead: false
        },
        { isRead: true }
      )

      // Notify other participants about read status
      socket.to(`conversation:${conversationId}`).emit('messages:read', {
        conversationId,
        readerId: socket.userId
      })

    } catch (error) {
      console.error('Conversation join error:', error)
      socket.emit('error', { message: 'Failed to join conversation' })
    }
  })

  // Leave conversation room
  socket.on('conversation:leave', (data: { conversationId: string }) => {
    socket.leave(`conversation:${data.conversationId}`)
    socket.emit('conversation:left', { conversationId: data.conversationId })
  })

  // Send message
  socket.on('message:send', async (data: {
    conversationId: string
    content: string
    messageType?: 'text' | 'image' | 'artwork_link'
    replyTo?: string
  }) => {
    try {
      const { conversationId, content, messageType = 'text', replyTo } = data

      // Verify conversation access
      const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: socket.userId,
        isActive: true
      })

      if (!conversation) {
        socket.emit('error', { message: 'Conversation not found or access denied' })
        return
      }

      // Create message
      const message = new Message({
        conversation: conversationId,
        sender: socket.userId,
        content,
        messageType,
        replyTo
      })

      await message.save()

      // Update conversation's last message
      conversation.lastMessage = message._id
      await conversation.save()

      // Populate message data for real-time emission
      const populatedMessage = await Message.findById(message._id)
        .populate('sender', 'firstName lastName profileImage')
        .populate('replyTo', 'content sender')

      // Emit to conversation room
      io.to(`conversation:${conversationId}`).emit('message:new', populatedMessage)

      // Send push notification to offline users
      const offlineParticipants = conversation.participants.filter(
        (participantId: any) => participantId.toString() !== socket.userId
      )

      // Note: In a real app, you'd implement push notifications here
      // For now, we'll just emit to user rooms
      offlineParticipants.forEach((participantId: any) => {
        io.to(`user:${participantId}`).emit('notification:new_message', {
          conversationId,
          sender: socket.user,
          preview: content.substring(0, 50)
        })
      })

    } catch (error) {
      console.error('Message send error:', error)
      socket.emit('error', { message: 'Failed to send message' })
    }
  })

  // Mark message as read
  socket.on('message:read', async (data: { messageId: string }) => {
    try {
      const message = await Message.findById(data.messageId)

      if (!message) {
        socket.emit('error', { message: 'Message not found' })
        return
      }

      // Verify user is part of the conversation
      const conversation = await Conversation.findOne({
        _id: message.conversation,
        participants: socket.userId
      })

      if (!conversation) {
        socket.emit('error', { message: 'Access denied' })
        return
      }

      message.isRead = true
      await message.save()

      // Emit to conversation
      socket.to(`conversation:${message.conversation}`).emit('message:read', {
        messageId: data.messageId,
        readerId: socket.userId
      })

    } catch (error) {
      console.error('Mark message read error:', error)
      socket.emit('error', { message: 'Failed to mark message as read' })
    }
  })

  // Delete message
  socket.on('message:delete', async (data: { messageId: string }) => {
    try {
      const message = await Message.findOne({
        _id: data.messageId,
        sender: socket.userId
      })

      if (!message) {
        socket.emit('error', { message: 'Message not found or access denied' })
        return
      }

      await Message.findByIdAndDelete(data.messageId)

      // Emit to conversation
      io.to(`conversation:${message.conversation}`).emit('message:deleted', {
        messageId: data.messageId,
        deletedBy: socket.userId
      })

    } catch (error) {
      console.error('Delete message error:', error)
      socket.emit('error', { message: 'Failed to delete message' })
    }
  })
}