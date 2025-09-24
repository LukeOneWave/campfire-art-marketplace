import { Router, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { body, validationResult } from 'express-validator'
import User, { IUser } from '../models/User'
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth'
import crypto from 'crypto'

const router = Router()

// Helper function to generate JWT token
const generateToken = (userId: string): string => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET || 'fallback-secret',
    { expiresIn: '7d' }
  )
}

// Helper function to send verification email (mock for now)
const sendVerificationEmail = async (user: IUser, token: string): Promise<void> => {
  // Mock email service - in production, use nodemailer with real email service
  console.log(`
    === MOCK EMAIL SERVICE ===
    To: ${user.email}
    Subject: Verify your Campfire account

    Hi ${user.firstName},

    Welcome to Campfire! Please verify your email by clicking the link below:
    http://localhost:3000/verify-email?token=${token}

    If you didn't create this account, please ignore this email.

    Best regards,
    The Campfire Team
    =========================
  `)
}

// Helper function to send password reset email (mock for now)
const sendPasswordResetEmail = async (user: IUser, token: string): Promise<void> => {
  console.log(`
    === MOCK EMAIL SERVICE ===
    To: ${user.email}
    Subject: Reset your Campfire password

    Hi ${user.firstName},

    You requested a password reset for your Campfire account.
    Click the link below to reset your password:
    http://localhost:3000/reset-password?token=${token}

    This link will expire in 1 hour.

    If you didn't request this, please ignore this email.

    Best regards,
    The Campfire Team
    =========================
  `)
}

// Validation middleware
const registerValidation = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 })
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username must be 3-30 characters and contain only letters, numbers, and underscores'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 6 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must be at least 6 characters with uppercase, lowercase, and number'),
  body('firstName')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('First name is required and must be less than 50 characters'),
  body('lastName')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Last name is required and must be less than 50 characters'),
  body('role')
    .isIn(['artist', 'buyer'])
    .withMessage('Role must be either artist or buyer'),
  body('bio')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Bio cannot exceed 500 characters'),
  body('location.city')
    .optional()
    .trim()
    .isLength({ max: 100 }),
  body('location.country')
    .optional()
    .trim()
    .isLength({ max: 100 })
]

const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 1 })
    .withMessage('Password is required')
]

// POST /api/auth/register
router.post('/register', registerValidation, async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      })
    }

    const {
      username,
      email,
      password,
      firstName,
      lastName,
      bio,
      role,
      location,
      preferences
    } = req.body

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    })

    if (existingUser) {
      const field = existingUser.email === email ? 'email' : 'username'
      return res.status(409).json({
        success: false,
        message: `A user with this ${field} already exists`
      })
    }

    // Create new user
    const userData: Partial<IUser> = {
      username,
      email,
      password,
      firstName,
      lastName,
      role,
      bio: bio || '',
      location: location || undefined,
      preferences: preferences || undefined,
      verificationStatus: 'pending',
      isOnline: false
    }

    const user = new User(userData)
    await user.save()

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex')

    // In a real app, store this token in database with expiration
    // For now, we'll use a simple approach

    // Send verification email
    await sendVerificationEmail(user, verificationToken)

    // Generate JWT token
    const token = generateToken(user._id.toString())

    // Return user data without password
    const userResponse = user.toJSON()

    res.status(201).json({
      success: true,
      message: 'User registered successfully. Please check your email to verify your account.',
      data: {
        user: userResponse,
        token
      }
    })

  } catch (error: any) {
    console.error('Registration error:', error)

    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0]
      return res.status(409).json({
        success: false,
        message: `A user with this ${field} already exists`
      })
    }

    res.status(500).json({
      success: false,
      message: 'Failed to register user',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// POST /api/auth/login
router.post('/login', loginValidation, async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      })
    }

    const { email, password } = req.body

    // Find user by email
    const user = await User.findOne({ email }).select('+password')
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      })
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password)
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      })
    }

    // Update user online status
    user.isOnline = true
    user.lastSeen = new Date()
    await user.save()

    // Generate JWT token
    const token = generateToken(user._id.toString())

    // Return user data without password
    const userResponse = user.toJSON()

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: userResponse,
        token
      }
    })

  } catch (error: any) {
    console.error('Login error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to login',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// POST /api/auth/logout
router.post('/logout', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.user) {
      // Update user offline status
      req.user.isOnline = false
      req.user.lastSeen = new Date()
      await req.user.save()
    }

    res.json({
      success: true,
      message: 'Logout successful'
    })

  } catch (error: any) {
    console.error('Logout error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to logout',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// GET /api/auth/me
router.get('/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      })
    }

    res.json({
      success: true,
      data: {
        user: req.user.toJSON()
      }
    })

  } catch (error: any) {
    console.error('Get user error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to get user data',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// POST /api/auth/forgot-password
router.post('/forgot-password', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address')
], async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      })
    }

    const { email } = req.body

    const user = await User.findOne({ email })
    if (!user) {
      // Don't reveal whether user exists or not for security
      return res.json({
        success: true,
        message: 'If an account with this email exists, a password reset link has been sent.'
      })
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex')

    // In a real app, store this token in database with expiration (1 hour)
    // For now, we'll use a simple approach

    // Send password reset email
    await sendPasswordResetEmail(user, resetToken)

    res.json({
      success: true,
      message: 'If an account with this email exists, a password reset link has been sent.'
    })

  } catch (error: any) {
    console.error('Forgot password error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to process password reset request',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// POST /api/auth/reset-password
router.post('/reset-password', [
  body('token')
    .isLength({ min: 1 })
    .withMessage('Reset token is required'),
  body('password')
    .isLength({ min: 6 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must be at least 6 characters with uppercase, lowercase, and number')
], async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      })
    }

    const { token, password } = req.body

    // In a real app, verify the token from database and check expiration
    // For now, we'll accept any token and find user by email from token
    // This is a simplified implementation

    // For demo purposes, let's assume token contains email (base64 encoded)
    // In production, store tokens in database with user association and expiration

    return res.status(400).json({
      success: false,
      message: 'Password reset functionality requires database token storage. Please implement token verification.'
    })

    // Commented out simplified implementation:
    /*
    try {
      const email = Buffer.from(token, 'hex').toString('utf8')
      const user = await User.findOne({ email })

      if (!user) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired reset token'
        })
      }

      user.password = password
      await user.save()

      res.json({
        success: true,
        message: 'Password reset successful'
      })
    } catch (decodeError) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token'
      })
    }
    */

  } catch (error: any) {
    console.error('Reset password error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to reset password',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

export default router
