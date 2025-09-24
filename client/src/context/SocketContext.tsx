import React, { createContext, useContext, useEffect } from 'react'
import { Socket } from 'socket.io-client'
import useSocket from '../hooks/useSocket'

interface SocketContextType {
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

const SocketContext = createContext<SocketContextType | null>(null)

export const useSocketContext = (): SocketContextType => {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocketContext must be used within a SocketProvider')
  }
  return context
}

interface SocketProviderProps {
  children: React.ReactNode
}

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const socketHook = useSocket()

  useEffect(() => {
    // Request notification permission on socket connect
    if (socketHook.isConnected && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission()
      }
    }
  }, [socketHook.isConnected])

  return (
    <SocketContext.Provider value={socketHook}>
      {children}
    </SocketContext.Provider>
  )
}