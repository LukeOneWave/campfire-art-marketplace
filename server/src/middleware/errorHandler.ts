import { Request, Response, NextFunction } from 'express'
import {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  ExternalServiceError,
  errorReporter,
  ErrorContext
} from '../services/errorService'

export interface ApiError extends Error {
  statusCode?: number
}

export const errorHandler = async (
  err: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let error = err

  // Report error for monitoring
  await errorReporter.reportError(error, ErrorContext.request(req))

  // Handle specific error types
  if (err.name === 'CastError') {
    error = new NotFoundError('Resource')
  } else if ((err as any).code === 11000) {
    const field = Object.keys((err as any).keyValue || {})[0] || 'field'
    error = new ConflictError(`${field} already exists`)
  } else if (err.name === 'ValidationError') {
    const message = Object.values((err as any).errors)
      .map((val: any) => val.message)
      .join(', ')
    error = new ValidationError(message, 'multiple', (err as any).errors)
  } else if (err.name === 'JsonWebTokenError') {
    error = new AuthenticationError('Invalid token')
  } else if (err.name === 'TokenExpiredError') {
    error = new AuthenticationError('Token expired')
  } else if (err.name === 'MulterError') {
    if ((err as any).code === 'LIMIT_FILE_SIZE') {
      error = new ValidationError('File size too large', 'file', (err as any).field)
    } else if ((err as any).code === 'LIMIT_FILE_COUNT') {
      error = new ValidationError('Too many files', 'files', (err as any).field)
    }
  }

  // If it's not an operational error, convert it
  if (!(error instanceof AppError)) {
    error = new AppError(
      error.message || 'Internal Server Error',
      error.statusCode || 500,
      'INTERNAL_ERROR'
    )
  }

  // Send error response
  const response: any = {
    success: false,
    error: {
      message: error.message,
      code: (error as any).errorCode
    }
  }

  // Add additional error details in development
  if (process.env.NODE_ENV === 'development') {
    response.error.stack = error.stack
    if (error instanceof ValidationError) {
      response.error.field = error.field
      response.error.value = error.value
    }
    if (error instanceof ExternalServiceError) {
      response.error.service = error.service
    }
    if (error instanceof RateLimitError) {
      response.error.retryAfter = error.retryAfter
    }
  }

  // Set appropriate headers for specific errors
  if (error instanceof RateLimitError) {
    res.set('Retry-After', (error as any).retryAfter?.toString() || '60')
  }

  res.status((error as any).statusCode || 500).json(response)
}