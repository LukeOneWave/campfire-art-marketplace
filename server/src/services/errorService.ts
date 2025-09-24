import winston from 'winston'
import path from 'path'

// Custom error types
export class AppError extends Error {
  public statusCode: number
  public isOperational: boolean
  public errorCode?: string

  constructor(message: string, statusCode: number, errorCode?: string) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = true
    this.errorCode = errorCode

    Error.captureStackTrace(this, this.constructor)
  }
}

export class ValidationError extends AppError {
  public field: string
  public value: any

  constructor(message: string, field: string, value: any) {
    super(message, 400, 'VALIDATION_ERROR')
    this.field = field
    this.value = value
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication failed') {
    super(message, 401, 'AUTHENTICATION_ERROR')
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Access denied') {
    super(message, 403, 'AUTHORIZATION_ERROR')
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`, 404, 'NOT_FOUND_ERROR')
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT_ERROR')
  }
}

export class RateLimitError extends AppError {
  public retryAfter: number

  constructor(message: string, retryAfter: number) {
    super(message, 429, 'RATE_LIMIT_ERROR')
    this.retryAfter = retryAfter
  }
}

export class ExternalServiceError extends AppError {
  public service: string

  constructor(message: string, service: string, statusCode: number = 502) {
    super(message, statusCode, 'EXTERNAL_SERVICE_ERROR')
    this.service = service
  }
}

// Logger configuration
const createLogger = () => {
  const logFormat = winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
      let logMessage = `${timestamp} [${level.toUpperCase()}]: ${message}`

      if (Object.keys(meta).length > 0) {
        logMessage += `\n${JSON.stringify(meta, null, 2)}`
      }

      if (stack) {
        logMessage += `\n${stack}`
      }

      return logMessage
    })
  )

  const transports: winston.transport[] = [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        logFormat
      )
    })
  ]

  // Add file transports in production
  if (process.env.NODE_ENV === 'production') {
    const logsDir = process.env.LOGS_DIR || path.join(__dirname, '../../logs')

    transports.push(
      new winston.transports.File({
        filename: path.join(logsDir, 'error.log'),
        level: 'error',
        format: logFormat,
        maxsize: 10 * 1024 * 1024, // 10MB
        maxFiles: 5
      }),
      new winston.transports.File({
        filename: path.join(logsDir, 'combined.log'),
        format: logFormat,
        maxsize: 10 * 1024 * 1024, // 10MB
        maxFiles: 10
      })
    )
  }

  return winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    transports,
    exitOnError: false
  })
}

export const logger = createLogger()

// Error reporting service
class ErrorReportingService {
  private errorCounts = new Map<string, number>()
  private lastReportTime = new Map<string, number>()
  private reportThreshold = 5 // Report after 5 occurrences
  private reportInterval = 300000 // 5 minutes

  async reportError(error: Error, context?: any) {
    const errorKey = this.getErrorKey(error)
    const now = Date.now()

    // Increment error count
    const count = (this.errorCounts.get(errorKey) || 0) + 1
    this.errorCounts.set(errorKey, count)

    const lastReport = this.lastReportTime.get(errorKey) || 0
    const shouldReport = count >= this.reportThreshold &&
                        (now - lastReport) >= this.reportInterval

    if (shouldReport) {
      await this.sendErrorReport(error, count, context)
      this.lastReportTime.set(errorKey, now)
      this.errorCounts.set(errorKey, 0) // Reset count after reporting
    }

    // Log the error
    this.logError(error, context)
  }

  private getErrorKey(error: Error): string {
    return `${error.name}:${error.message}`
  }

  private async sendErrorReport(error: Error, count: number, context?: any) {
    // In a real application, you would send this to an error reporting service
    // like Sentry, Bugsnag, or your own monitoring system

    const report = {
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      },
      count,
      context,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
      version: process.env.npm_package_version
    }

    logger.error('Error report generated', report)

    // TODO: Integrate with actual error reporting service
    // await sendToSentry(report)
    // await sendToSlack(report)
    // await sendEmail(report)
  }

  private logError(error: Error, context?: any) {
    const logData = {
      message: error.message,
      stack: error.stack,
      context
    }

    if (error instanceof AppError) {
      logData.statusCode = error.statusCode
      logData.errorCode = error.errorCode
    }

    logger.error('Application error', logData)
  }

  getErrorStats() {
    return {
      errorCounts: Array.from(this.errorCounts.entries()),
      lastReportTimes: Array.from(this.lastReportTime.entries())
    }
  }

  clearStats() {
    this.errorCounts.clear()
    this.lastReportTime.clear()
  }
}

export const errorReporter = new ErrorReportingService()

// Error context builders
export const ErrorContext = {
  user: (userId: string, action?: string) => ({
    userId,
    action,
    timestamp: new Date().toISOString()
  }),

  request: (req: any) => ({
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id,
    timestamp: new Date().toISOString()
  }),

  database: (operation: string, collection: string, query?: any) => ({
    operation,
    collection,
    query,
    timestamp: new Date().toISOString()
  }),

  external: (service: string, endpoint: string, statusCode?: number) => ({
    service,
    endpoint,
    statusCode,
    timestamp: new Date().toISOString()
  }),

  validation: (field: string, value: any, rule: string) => ({
    field,
    value,
    rule,
    timestamp: new Date().toISOString()
  })
}

// Performance monitoring
class PerformanceMonitor {
  private metrics = new Map<string, number[]>()
  private maxMetrics = 1000

  recordMetric(name: string, value: number) {
    const values = this.metrics.get(name) || []
    values.push(value)

    // Keep only recent metrics
    if (values.length > this.maxMetrics) {
      values.splice(0, values.length - this.maxMetrics)
    }

    this.metrics.set(name, values)
  }

  getMetricStats(name: string) {
    const values = this.metrics.get(name) || []
    if (values.length === 0) {
      return null
    }

    const sorted = [...values].sort((a, b) => a - b)
    const len = sorted.length

    return {
      count: len,
      min: sorted[0],
      max: sorted[len - 1],
      average: sorted.reduce((sum, val) => sum + val, 0) / len,
      median: len % 2 === 0
        ? (sorted[len / 2 - 1] + sorted[len / 2]) / 2
        : sorted[Math.floor(len / 2)],
      p95: sorted[Math.floor(len * 0.95)],
      p99: sorted[Math.floor(len * 0.99)]
    }
  }

  getAllMetrics() {
    const result: any = {}
    for (const [name] of this.metrics) {
      result[name] = this.getMetricStats(name)
    }
    return result
  }

  clearMetrics() {
    this.metrics.clear()
  }
}

export const performanceMonitor = new PerformanceMonitor()

// Timing decorator
export function timed(metricName: string) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value

    descriptor.value = async function (...args: any[]) {
      const startTime = Date.now()

      try {
        const result = await originalMethod.apply(this, args)
        const duration = Date.now() - startTime
        performanceMonitor.recordMetric(metricName, duration)
        return result
      } catch (error) {
        const duration = Date.now() - startTime
        performanceMonitor.recordMetric(`${metricName}_error`, duration)
        throw error
      }
    }

    return descriptor
  }
}

// Health check utilities
export const HealthCheck = {
  async database() {
    try {
      // This would check your database connection
      // For now, we'll just check if mongoose is connected
      const mongoose = require('mongoose')
      return {
        status: 'healthy',
        connected: mongoose.connection.readyState === 1,
        timestamp: new Date().toISOString()
      }
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString()
      }
    }
  },

  async cache() {
    try {
      const { cacheService } = require('./cacheService')
      return {
        status: cacheService.isHealthy() ? 'healthy' : 'unhealthy',
        connected: cacheService.isHealthy(),
        timestamp: new Date().toISOString()
      }
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString()
      }
    }
  },

  async external() {
    // Check external services (Cloudinary, etc.)
    const services = ['cloudinary', 'email']
    const results: any = {}

    for (const service of services) {
      try {
        // Implement actual health checks for each service
        results[service] = {
          status: 'healthy',
          timestamp: new Date().toISOString()
        }
      } catch (error) {
        results[service] = {
          status: 'unhealthy',
          error: error.message,
          timestamp: new Date().toISOString()
        }
      }
    }

    return results
  },

  async system() {
    const used = process.memoryUsage()
    const uptime = process.uptime()

    return {
      memory: {
        rss: Math.round(used.rss / 1024 / 1024 * 100) / 100,
        heapTotal: Math.round(used.heapTotal / 1024 / 1024 * 100) / 100,
        heapUsed: Math.round(used.heapUsed / 1024 / 1024 * 100) / 100,
        external: Math.round(used.external / 1024 / 1024 * 100) / 100,
      },
      uptime: {
        seconds: uptime,
        formatted: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m ${Math.floor(uptime % 60)}s`
      },
      timestamp: new Date().toISOString()
    }
  },

  async all() {
    const [database, cache, external, system] = await Promise.all([
      this.database(),
      this.cache(),
      this.external(),
      this.system()
    ])

    return {
      database,
      cache,
      external,
      system,
      overall: 'healthy', // You could determine this based on critical services
      timestamp: new Date().toISOString()
    }
  }
}