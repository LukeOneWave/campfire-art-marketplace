import jwt from 'jsonwebtoken'
import { Socket } from 'socket.io'
import User from '../models/User'

export interface AuthenticatedSocket extends Socket {
  userId?: string
  user?: any
}

export const authenticateSocket = async (socket: AuthenticatedSocket, next: Function) => {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '')

    if (!token) {
      return next(new Error('Authentication error: No token provided'))
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any
    const user = await User.findById(decoded.id).select('-password')

    if (!user) {
      return next(new Error('Authentication error: User not found'))
    }

    socket.userId = user._id.toString()
    socket.user = user
    next()
  } catch (error) {
    console.error('Socket authentication error:', error)
    next(new Error('Authentication error: Invalid token'))
  }
}