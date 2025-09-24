import { Server as SocketIOServer } from 'socket.io'
import { AuthenticatedSocket } from './socketAuth'
import Match from '../models/Match'
import { Conversation } from '../models/Message'

export const handleMatchEvents = (socket: AuthenticatedSocket, io: SocketIOServer) => {
  // Accept match
  socket.on('match:accept', async (data: { matchId: string, initialMessage?: string }) => {
    try {
      const { matchId, initialMessage } = data

      const match = await Match.findOne({
        _id: matchId,
        artist: socket.userId,
        status: 'pending'
      }).populate('buyer', 'firstName lastName profileImage')
        .populate('artwork', 'title images')

      if (!match) {
        socket.emit('error', { message: 'Match not found or access denied' })
        return
      }

      // Accept the match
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
            sender: socket.userId,
            content: initialMessage,
            messageType: 'text'
          })
          await message.save()

          conversation.lastMessage = message._id
          await conversation.save()

          // Emit the message to the conversation
          io.to(`conversation:${conversation._id}`).emit('message:new', {
            ...message.toObject(),
            sender: socket.user
          })
        }
      }

      // Populate match data
      const populatedMatch = await Match.findById(match._id)
        .populate('buyer', 'firstName lastName profileImage')
        .populate('artist', 'firstName lastName profileImage bio')
        .populate('artwork', 'title description images price')
        .populate('conversation')

      // Emit to both users
      io.to(`user:${match.buyer._id}`).emit('match:accepted', {
        match: populatedMatch,
        acceptedBy: socket.user
      })

      io.to(`user:${match.artist._id}`).emit('match:accepted', {
        match: populatedMatch,
        acceptedBy: socket.user
      })

      socket.emit('match:accept:success', { match: populatedMatch })

    } catch (error) {
      console.error('Match accept error:', error)
      socket.emit('error', { message: 'Failed to accept match' })
    }
  })

  // Reject match
  socket.on('match:reject', async (data: { matchId: string }) => {
    try {
      const { matchId } = data

      const match = await Match.findOne({
        _id: matchId,
        artist: socket.userId,
        status: 'pending'
      }).populate('buyer', 'firstName lastName')

      if (!match) {
        socket.emit('error', { message: 'Match not found or access denied' })
        return
      }

      await match.rejectMatch()

      // Notify the buyer
      io.to(`user:${match.buyer._id}`).emit('match:rejected', {
        matchId,
        rejectedBy: socket.user
      })

      socket.emit('match:reject:success', { matchId })

    } catch (error) {
      console.error('Match reject error:', error)
      socket.emit('error', { message: 'Failed to reject match' })
    }
  })

  // Unmatch/block user
  socket.on('match:unmatch', async (data: { matchId: string, reason?: string }) => {
    try {
      const { matchId, reason } = data

      const match = await Match.findOne({
        _id: matchId,
        $or: [
          { buyer: socket.userId },
          { artist: socket.userId }
        ]
      })

      if (!match) {
        socket.emit('error', { message: 'Match not found or access denied' })
        return
      }

      // Deactivate conversation
      if (match.conversation) {
        await Conversation.findByIdAndUpdate(match.conversation, {
          isActive: false
        })
      }

      // Update match status
      match.status = 'expired'
      match.lastActivity = new Date()
      await match.save()

      // Determine the other user
      const otherUserId = match.buyer._id.toString() === socket.userId
        ? match.artist._id.toString()
        : match.buyer._id.toString()

      // Notify the other user
      io.to(`user:${otherUserId}`).emit('match:unmatched', {
        matchId,
        unmatchedBy: socket.userId,
        reason
      })

      socket.emit('match:unmatch:success', { matchId })

    } catch (error) {
      console.error('Match unmatch error:', error)
      socket.emit('error', { message: 'Failed to unmatch user' })
    }
  })

  // Get online status of match partners
  socket.on('matches:online_status', async (data: { matchIds: string[] }) => {
    try {
      const matches = await Match.find({
        _id: { $in: data.matchIds },
        $or: [
          { buyer: socket.userId },
          { artist: socket.userId }
        ]
      })

      const onlineStatus: { [key: string]: boolean } = {}

      matches.forEach(match => {
        const partnerId = match.buyer._id.toString() === socket.userId
          ? match.artist._id.toString()
          : match.buyer._id.toString()

        // Check if partner is online (simplified - in a real app you'd check actual online status)
        onlineStatus[match._id.toString()] = false // Set to false for now, implement actual online detection
      })

      socket.emit('matches:online_status:response', onlineStatus)

    } catch (error) {
      console.error('Get online status error:', error)
      socket.emit('error', { message: 'Failed to get online status' })
    }
  })
}