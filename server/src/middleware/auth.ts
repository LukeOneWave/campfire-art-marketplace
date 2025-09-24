import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import User, { IUser } from '../models/User'

export interface AuthenticatedRequest extends Request {
  user?: IUser
}

// JWT payload interface
interface JwtPayload {
  userId: string
  iat: number
  exp: number
}

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization
    const token = authHeader && authHeader.split(' ')[1]

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      })
    }

    // Verify JWT token
    let decoded: JwtPayload
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as JwtPayload
    } catch (jwtError: any) {
      let message = 'Invalid token'
      if (jwtError.name === 'TokenExpiredError') {
        message = 'Token has expired'
      } else if (jwtError.name === 'JsonWebTokenError') {
        message = 'Invalid token format'
      }

      return res.status(403).json({
        success: false,
        message,
        code: jwtError.name
      })
    }

    // Find user by ID from token
    const user = await User.findById(decoded.userId).select('-password')

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found or account deactivated'
      })
    }

    // Check if user account is verified (optional, can be removed if not needed)
    // if (user.verificationStatus !== 'verified') {
    //   return res.status(401).json({
    //     success: false,
    //     message: 'Account not verified. Please check your email.',
    //     code: 'ACCOUNT_NOT_VERIFIED'
    //   })
    // }

    // Attach user to request
    req.user = user
    next()

  } catch (error: any) {
    console.error('Authentication middleware error:', error)
    return res.status(500).json({
      success: false,
      message: 'Authentication service unavailable',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
}

export const requireRole = (roles: string | string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      })
    }

    const allowedRoles = Array.isArray(roles) ? roles : [roles]

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}`,
        userRole: req.user.role,
        requiredRoles: allowedRoles
      })
    }

    next()
  }
}

// Optional middleware to check if user is verified
export const requireVerified = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    })
  }

  if (req.user.verificationStatus !== 'verified') {
    return res.status(401).json({
      success: false,
      message: 'Account verification required. Please check your email.',
      code: 'ACCOUNT_NOT_VERIFIED',
      verificationStatus: req.user.verificationStatus
    })
  }

  next()
}

// Optional middleware for checking if user is online (soft check)
export const updateUserActivity = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  if (req.user) {
    try {
      // Update user's last seen and online status
      await User.findByIdAndUpdate(req.user._id, {
        lastSeen: new Date(),
        isOnline: true
      })
    } catch (error) {
      // Don't block the request if activity update fails
      console.warn('Failed to update user activity:', error)
    }
  }
  next()
}