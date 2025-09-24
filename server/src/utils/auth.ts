import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'

// Password validation constants
export const PASSWORD_REQUIREMENTS = {
  minLength: 6,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: false
}

// JWT token utilities
export class TokenService {
  private static readonly JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret'
  private static readonly ACCESS_TOKEN_EXPIRE = '7d'
  private static readonly REFRESH_TOKEN_EXPIRE = '30d'

  static generateAccessToken(userId: string): string {
    return jwt.sign(
      { userId, type: 'access' },
      this.JWT_SECRET,
      { expiresIn: this.ACCESS_TOKEN_EXPIRE }
    )
  }

  static generateRefreshToken(userId: string): string {
    return jwt.sign(
      { userId, type: 'refresh' },
      this.JWT_SECRET,
      { expiresIn: this.REFRESH_TOKEN_EXPIRE }
    )
  }

  static verifyAccessToken(token: string): { userId: string } | null {
    try {
      const decoded = jwt.verify(token, this.JWT_SECRET) as any
      if (decoded.type !== 'access') return null
      return { userId: decoded.userId }
    } catch {
      return null
    }
  }

  static verifyRefreshToken(token: string): { userId: string } | null {
    try {
      const decoded = jwt.verify(token, this.JWT_SECRET) as any
      if (decoded.type !== 'refresh') return null
      return { userId: decoded.userId }
    } catch {
      return null
    }
  }
}

// Password utilities
export class PasswordService {
  private static readonly SALT_ROUNDS = 12

  /**
   * Hash a password using bcrypt
   */
  static async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(this.SALT_ROUNDS)
    return bcrypt.hash(password, salt)
  }

  /**
   * Compare a password with its hash
   */
  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash)
  }

  /**
   * Validate password strength
   */
  static validatePassword(password: string): {
    isValid: boolean
    errors: string[]
  } {
    const errors: string[] = []

    if (password.length < PASSWORD_REQUIREMENTS.minLength) {
      errors.push(`Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters long`)
    }

    if (PASSWORD_REQUIREMENTS.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter')
    }

    if (PASSWORD_REQUIREMENTS.requireLowercase && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter')
    }

    if (PASSWORD_REQUIREMENTS.requireNumbers && !/\d/.test(password)) {
      errors.push('Password must contain at least one number')
    }

    if (PASSWORD_REQUIREMENTS.requireSpecialChars && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * Generate a secure random password
   */
  static generateSecurePassword(length: number = 12): string {
    const lowercase = 'abcdefghijklmnopqrstuvwxyz'
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    const numbers = '0123456789'
    const specialChars = '!@#$%^&*'

    let password = ''
    password += this.getRandomChar(uppercase)
    password += this.getRandomChar(lowercase)
    password += this.getRandomChar(numbers)

    const allChars = lowercase + uppercase + numbers + specialChars
    for (let i = 3; i < length; i++) {
      password += this.getRandomChar(allChars)
    }

    // Shuffle the password
    return password.split('').sort(() => Math.random() - 0.5).join('')
  }

  private static getRandomChar(chars: string): string {
    return chars[Math.floor(Math.random() * chars.length)]
  }
}

// Token generation utilities for password reset, email verification, etc.
export class SecurityTokenService {
  /**
   * Generate a secure random token
   */
  static generateSecureToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex')
  }

  /**
   * Generate a time-based token with expiration
   */
  static generateTimeBasedToken(data: any, expirationMinutes: number = 60): string {
    const payload = {
      data,
      exp: Date.now() + (expirationMinutes * 60 * 1000)
    }
    return Buffer.from(JSON.stringify(payload)).toString('base64')
  }

  /**
   * Verify and decode a time-based token
   */
  static verifyTimeBasedToken(token: string): { data: any; isValid: boolean } {
    try {
      const payload = JSON.parse(Buffer.from(token, 'base64').toString())
      const isValid = payload.exp > Date.now()
      return { data: payload.data, isValid }
    } catch {
      return { data: null, isValid: false }
    }
  }

  /**
   * Generate a 6-digit verification code
   */
  static generateVerificationCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString()
  }
}

// Rate limiting utilities
export class RateLimitService {
  private static attempts = new Map<string, { count: number; lastAttempt: number }>()

  /**
   * Check if an IP or user has exceeded login attempts
   */
  static checkLoginAttempts(identifier: string, maxAttempts: number = 5, windowMinutes: number = 15): boolean {
    const now = Date.now()
    const windowMs = windowMinutes * 60 * 1000
    const userAttempts = this.attempts.get(identifier)

    if (!userAttempts) {
      this.attempts.set(identifier, { count: 1, lastAttempt: now })
      return true
    }

    // Reset if window has passed
    if (now - userAttempts.lastAttempt > windowMs) {
      this.attempts.set(identifier, { count: 1, lastAttempt: now })
      return true
    }

    // Check if max attempts exceeded
    if (userAttempts.count >= maxAttempts) {
      return false
    }

    // Increment attempts
    userAttempts.count++
    userAttempts.lastAttempt = now
    return true
  }

  /**
   * Reset login attempts for an identifier
   */
  static resetLoginAttempts(identifier: string): void {
    this.attempts.delete(identifier)
  }

  /**
   * Get remaining lockout time in minutes
   */
  static getLockoutTime(identifier: string, windowMinutes: number = 15): number {
    const userAttempts = this.attempts.get(identifier)
    if (!userAttempts) return 0

    const now = Date.now()
    const windowMs = windowMinutes * 60 * 1000
    const timeLeft = windowMs - (now - userAttempts.lastAttempt)

    return Math.max(0, Math.ceil(timeLeft / (60 * 1000)))
  }
}

// Input sanitization utilities
export class SecurityService {
  /**
   * Sanitize user input to prevent XSS
   */
  static sanitizeInput(input: string): string {
    return input
      .replace(/[<>]/g, '') // Remove angle brackets
      .replace(/javascript:/gi, '') // Remove javascript: protocol
      .replace(/on\w+=/gi, '') // Remove event handlers
      .trim()
  }

  /**
   * Validate email format
   */
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email) && email.length <= 254
  }

  /**
   * Validate username format
   */
  static isValidUsername(username: string): boolean {
    const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/
    return usernameRegex.test(username)
  }

  /**
   * Check if a string contains potentially malicious content
   */
  static containsMaliciousContent(input: string): boolean {
    const maliciousPatterns = [
      /<script/i,
      /javascript:/i,
      /vbscript:/i,
      /onload=/i,
      /onerror=/i,
      /onclick=/i
    ]

    return maliciousPatterns.some(pattern => pattern.test(input))
  }
}