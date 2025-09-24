import { useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import { useAuth } from './useAuth'
import { toast } from 'react-hot-toast'

interface UseSocketReturn {
  socket: Socket | null
  isConnected: boolean
  joinConversation: (conversationId: string) => void
  leaveConversation: (conversationId: string) => void
  sendMessage: (data: { conversationId: string; content: string; messageType?: string }) => void
  sendTyping: (conversationId: string, isTyping: boolean) => void
  acceptMatch: (matchId: string, initialMessage?: string) => void
  rejectMatch: (matchId: string) => void
  unmatchUser: (matchId: string, reason?: string) => void
}

const useSocket = (): UseSocketReturn => {
  const { token, user } = useAuth()
  const socketRef = useRef<Socket | null>(null)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (token && user) {
      // Initialize socket connection
      const serverUrl = process.env.REACT_APP_SERVER_URL || 'http://localhost:5000'

      socketRef.current = io(serverUrl, {
        auth: {
          token
        },
        autoConnect: true,
      })

      const socket = socketRef.current

      // Connection event handlers
      socket.on('connect', () => {
        console.log('Connected to socket server')
        setIsConnected(true)
      })

      socket.on('disconnect', () => {
        console.log('Disconnected from socket server')
        setIsConnected(false)
      })

      socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error)
        setIsConnected(false)
        toast.error('Failed to connect to real-time service')
      })

      // Chat event handlers
      socket.on('message:new', (message) => {
        // Handle new message
        console.log('New message received:', message)
        // Trigger custom event for components to listen to
        window.dispatchEvent(new CustomEvent('newMessage', { detail: message }))
      })

      socket.on('message:read', (data) => {
        console.log('Message read:', data)
        window.dispatchEvent(new CustomEvent('messageRead', { detail: data }))
      })

      socket.on('message:deleted', (data) => {
        console.log('Message deleted:', data)
        window.dispatchEvent(new CustomEvent('messageDeleted', { detail: data }))
      })

      // Typing indicators
      socket.on('typing:start', (data) => {
        console.log('User started typing:', data)
        window.dispatchEvent(new CustomEvent('typingStart', { detail: data }))
      })

      socket.on('typing:stop', (data) => {
        console.log('User stopped typing:', data)
        window.dispatchEvent(new CustomEvent('typingStop', { detail: data }))
      })

      // Match event handlers
      socket.on('match:new', (matchData) => {
        console.log('New match:', matchData)
        toast.success('🎉 You have a new match!')
        window.dispatchEvent(new CustomEvent('newMatch', { detail: matchData }))
      })

      socket.on('match:accepted', (data) => {
        console.log('Match accepted:', data)
        toast.success(`${data.acceptedBy.firstName} accepted your match! 💫`)
        window.dispatchEvent(new CustomEvent('matchAccepted', { detail: data }))
      })

      socket.on('match:rejected', (data) => {
        console.log('Match rejected:', data)
        window.dispatchEvent(new CustomEvent('matchRejected', { detail: data }))
      })

      socket.on('match:unmatched', (data) => {
        console.log('User unmatched:', data)
        toast('Someone unmatched with you', { icon: '💔' })
        window.dispatchEvent(new CustomEvent('userUnmatched', { detail: data }))
      })

      // Notification handlers
      socket.on('notification:new_message', (data) => {
        console.log('New message notification:', data)
        if (Notification.permission === 'granted') {
          new Notification(`New message from ${data.sender.firstName}`, {
            body: data.preview,
            icon: data.sender.profileImage || '/default-avatar.png',
            tag: 'message'
          })
        }
      })

      // User status updates
      socket.on('user:status:update', (data) => {
        console.log('User status update:', data)
        window.dispatchEvent(new CustomEvent('userStatusUpdate', { detail: data }))
      })

      // Error handling
      socket.on('error', (error) => {
        console.error('Socket error:', error)
        toast.error(error.message || 'Something went wrong')
      })

      return () => {
        if (socketRef.current) {
          socketRef.current.disconnect()
          socketRef.current = null
        }
        setIsConnected(false)
      }
    }
  }, [token, user])

  // Helper methods
  const joinConversation = (conversationId: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('conversation:join', { conversationId })
    }
  }

  const leaveConversation = (conversationId: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('conversation:leave', { conversationId })
    }
  }

  const sendMessage = (data: { conversationId: string; content: string; messageType?: string }) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('message:send', data)
    }
  }

  const sendTyping = (conversationId: string, isTyping: boolean) => {
    if (socketRef.current && isConnected) {
      if (isTyping) {
        socketRef.current.emit('typing:start', { conversationId })
      } else {
        socketRef.current.emit('typing:stop', { conversationId })
      }
    }
  }

  const acceptMatch = (matchId: string, initialMessage?: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('match:accept', { matchId, initialMessage })
    }
  }

  const rejectMatch = (matchId: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('match:reject', { matchId })
    }
  }

  const unmatchUser = (matchId: string, reason?: string) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('match:unmatch', { matchId, reason })
    }
  }

  return {
    socket: socketRef.current,
    isConnected,
    joinConversation,
    leaveConversation,
    sendMessage,
    sendTyping,
    acceptMatch,
    rejectMatch,
    unmatchUser,
  }
}

export default useSocket