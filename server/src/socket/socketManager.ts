import { Server as SocketIOServer, Socket } from 'socket.io'
import { Server as HttpServer } from 'http'
import { authenticateSocket, AuthenticatedSocket } from './socketAuth'
import { handleChatEvents } from './chatHandlers'
import { handleMatchEvents } from './matchHandlers'

export class SocketManager {
  private io: SocketIOServer
  private connectedUsers: Map<string, string> = new Map() // userId -> socketId

  constructor(server: HttpServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:3000',
        credentials: true,
      },
    })

    this.setupMiddleware()
    this.setupEventHandlers()
  }

  private setupMiddleware() {
    this.io.use(authenticateSocket)
  }

  private setupEventHandlers() {
    this.io.on('connection', (socket: AuthenticatedSocket) => {
      console.log(`User ${socket.user?.firstName} (${socket.userId}) connected`)

      // Store user connection
      if (socket.userId) {
        this.connectedUsers.set(socket.userId, socket.id)

        // Join user to their personal room for notifications
        socket.join(`user:${socket.userId}`)
      }

      // Handle chat events
      handleChatEvents(socket, this.io)

      // Handle match events
      handleMatchEvents(socket, this.io)

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log(`User ${socket.user?.firstName} (${socket.userId}) disconnected`)
        if (socket.userId) {
          this.connectedUsers.delete(socket.userId)
        }
      })

      // Handle user online status
      socket.on('user:status', (status: 'online' | 'away' | 'offline') => {
        if (socket.userId) {
          socket.broadcast.emit('user:status:update', {
            userId: socket.userId,
            status,
            lastSeen: new Date()
          })
        }
      })

      // Handle typing indicators
      socket.on('typing:start', (data: { conversationId: string }) => {
        socket.to(`conversation:${data.conversationId}`).emit('typing:start', {
          userId: socket.userId,
          conversationId: data.conversationId
        })
      })

      socket.on('typing:stop', (data: { conversationId: string }) => {
        socket.to(`conversation:${data.conversationId}`).emit('typing:stop', {
          userId: socket.userId,
          conversationId: data.conversationId
        })
      })
    })
  }

  // Helper methods for other parts of the application
  public emitToUser(userId: string, event: string, data: any) {
    const socketId = this.connectedUsers.get(userId)
    if (socketId) {
      this.io.to(socketId).emit(event, data)
    }
  }

  public emitToConversation(conversationId: string, event: string, data: any) {
    this.io.to(`conversation:${conversationId}`).emit(event, data)
  }

  public emitNewMatch(userId1: string, userId2: string, matchData: any) {
    this.emitToUser(userId1, 'match:new', matchData)
    this.emitToUser(userId2, 'match:new', matchData)
  }

  public getConnectedUsers() {
    return Array.from(this.connectedUsers.keys())
  }

  public isUserOnline(userId: string): boolean {
    return this.connectedUsers.has(userId)
  }
}

let socketManager: SocketManager | null = null

export const initializeSocketManager = (server: HttpServer): SocketManager => {
  if (!socketManager) {
    socketManager = new SocketManager(server)
  }
  return socketManager
}

export const getSocketManager = (): SocketManager | null => {
  return socketManager
}