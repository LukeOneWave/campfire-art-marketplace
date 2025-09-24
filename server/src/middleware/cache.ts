import { Request, Response, NextFunction } from 'express'
import { cacheService, CacheKeys, CacheTTL } from '../services/cacheService'

interface CacheOptions {
  ttl?: number
  keyGenerator?: (req: Request) => string
  condition?: (req: Request, res: Response) => boolean
  invalidatePattern?: string
}

// Generic cache middleware
export const cache = (options: CacheOptions = {}) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Generate cache key
      const cacheKey = options.keyGenerator
        ? options.keyGenerator(req)
        : `${req.method}:${req.originalUrl}`

      // Check if caching condition is met
      if (options.condition && !options.condition(req, res)) {
        return next()
      }

      // Try to get cached response
      const cachedResponse = await cacheService.get(cacheKey)
      if (cachedResponse) {
        res.set('X-Cache', 'HIT')
        return res.json(cachedResponse)
      }

      // Store original json method
      const originalJson = res.json.bind(res)

      // Override json method to cache the response
      res.json = function(data: any) {
        // Cache successful responses
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const ttl = options.ttl || 300 // Default 5 minutes
          cacheService.set(cacheKey, data, ttl)
        }

        res.set('X-Cache', 'MISS')
        return originalJson(data)
      }

      next()
    } catch (error) {
      console.error('Cache middleware error:', error)
      next()
    }
  }
}

// User profile cache middleware
export const cacheUserProfile = cache({
  ttl: CacheTTL.USER_PROFILE,
  keyGenerator: (req) => CacheKeys.userProfile(req.params.id || (req as any).user?.id),
  condition: (req) => req.method === 'GET'
})

// Artwork cache middleware
export const cacheArtwork = cache({
  ttl: CacheTTL.ARTWORK,
  keyGenerator: (req) => {
    if (req.params.id) {
      return CacheKeys.artwork(req.params.id)
    }
    return CacheKeys.artworksByArtist(req.query.artist as string || 'all')
  },
  condition: (req) => req.method === 'GET'
})

// Search results cache middleware
export const cacheSearchResults = cache({
  ttl: CacheTTL.SEARCH_RESULTS,
  keyGenerator: (req) => {
    const query = req.query.q as string || ''
    const filters = JSON.stringify(req.query)
    return CacheKeys.searchResults(query, filters)
  },
  condition: (req) => req.method === 'GET' && (req.query.q || Object.keys(req.query).length > 0)
})

// Recommendations cache middleware
export const cacheRecommendations = cache({
  ttl: CacheTTL.RECOMMENDATIONS,
  keyGenerator: (req) => {
    const userId = (req as any).user?.id
    const algorithm = req.query.algorithm as string || 'hybrid'
    return CacheKeys.recommendations(userId, algorithm)
  },
  condition: (req) => req.method === 'GET' && (req as any).user
})

// Trending content cache middleware
export const cacheTrending = cache({
  ttl: CacheTTL.TRENDING,
  keyGenerator: (req) => {
    const timeframe = req.query.timeframe as string || 'today'
    return CacheKeys.trending(timeframe)
  },
  condition: (req) => req.method === 'GET'
})

// Featured content cache middleware
export const cacheFeatured = cache({
  ttl: CacheTTL.FEATURED,
  keyGenerator: () => CacheKeys.featured(),
  condition: (req) => req.method === 'GET'
})

// User matches cache middleware
export const cacheMatches = cache({
  ttl: CacheTTL.MATCHES,
  keyGenerator: (req) => CacheKeys.userMatches((req as any).user?.id),
  condition: (req) => req.method === 'GET' && (req as any).user
})

// Conversation cache middleware
export const cacheConversation = cache({
  ttl: CacheTTL.CONVERSATION,
  keyGenerator: (req) => CacheKeys.conversation(req.params.conversationId),
  condition: (req) => req.method === 'GET'
})

// Cache invalidation middleware
export const invalidateCache = (patterns: string[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Store original methods
      const originalJson = res.json.bind(res)
      const originalSend = res.send.bind(res)

      const invalidateCacheKeys = async () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          for (const pattern of patterns) {
            // Replace placeholders with actual values
            const resolvedPattern = pattern
              .replace(':userId', (req as any).user?.id || '')
              .replace(':artworkId', req.params.artworkId || req.params.id || '')
              .replace(':artistId', req.params.artistId || '')

            const keysToDelete = await cacheService.getPattern(resolvedPattern)
            for (const key of keysToDelete) {
              await cacheService.del(key)
            }
          }
        }
      }

      // Override response methods
      res.json = function(data: any) {
        invalidateCacheKeys()
        return originalJson(data)
      }

      res.send = function(data: any) {
        invalidateCacheKeys()
        return originalSend(data)
      }

      next()
    } catch (error) {
      console.error('Cache invalidation error:', error)
      next()
    }
  }
}

// Specific cache invalidation patterns
export const invalidateUserCache = invalidateCache([
  'user:*:userId*',
  'recommendations:*:userId*',
  'matches:*:userId*'
])

export const invalidateArtworkCache = invalidateCache([
  'artwork:*:artworkId*',
  'artworks:artist:*:artistId*',
  'search:*',
  'trending:*',
  'recommendations:*'
])

export const invalidateSearchCache = invalidateCache([
  'search:*',
  'recommendations:*',
  'trending:*'
])

// Rate limiting with cache
export const rateLimitWithCache = (
  identifier: (req: Request) => string,
  limit: number,
  windowSeconds: number,
  errorMessage = 'Too many requests'
) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = identifier(req)
      const { allowed, remaining, resetTime } = await cacheService.checkRateLimit(
        key,
        limit,
        windowSeconds
      )

      // Set rate limit headers
      res.set({
        'X-RateLimit-Limit': limit.toString(),
        'X-RateLimit-Remaining': remaining.toString(),
        'X-RateLimit-Reset': new Date(resetTime).toISOString()
      })

      if (!allowed) {
        return res.status(429).json({
          success: false,
          error: errorMessage,
          retryAfter: Math.ceil((resetTime - Date.now()) / 1000)
        })
      }

      next()
    } catch (error) {
      console.error('Rate limit error:', error)
      next()
    }
  }
}

// Common rate limiting configurations
export const apiRateLimit = rateLimitWithCache(
  (req) => `api:${req.ip}`,
  100, // 100 requests
  900, // per 15 minutes
  'API rate limit exceeded'
)

export const searchRateLimit = rateLimitWithCache(
  (req) => `search:${req.ip}`,
  30, // 30 searches
  60, // per minute
  'Search rate limit exceeded'
)

export const uploadRateLimit = rateLimitWithCache(
  (req) => `upload:${(req as any).user?.id || req.ip}`,
  10, // 10 uploads
  3600, // per hour
  'Upload rate limit exceeded'
)

export const userActionRateLimit = rateLimitWithCache(
  (req) => `action:${(req as any).user?.id}`,
  1000, // 1000 actions
  3600, // per hour
  'User action rate limit exceeded'
)

// Cache warming utilities
export const warmCache = {
  async warmUserProfile(userId: string) {
    // Pre-load user profile data
    // This would typically be called after user login
    const cacheKey = CacheKeys.userProfile(userId)

    // Check if already cached
    const exists = await cacheService.exists(cacheKey)
    if (!exists) {
      // Load from database and cache
      // Implementation depends on your user service
      console.log(`Warming cache for user profile: ${userId}`)
    }
  },

  async warmTrendingContent() {
    // Pre-load trending content
    const cacheKey = CacheKeys.trending('today')

    const exists = await cacheService.exists(cacheKey)
    if (!exists) {
      // Load trending content and cache
      console.log('Warming trending content cache')
    }
  },

  async warmFeaturedContent() {
    // Pre-load featured content
    const cacheKey = CacheKeys.featured()

    const exists = await cacheService.exists(cacheKey)
    if (!exists) {
      // Load featured content and cache
      console.log('Warming featured content cache')
    }
  }
}

// Cache statistics middleware
export const cacheStats = async (req: Request, res: Response, next: NextFunction) => {
  if ((req as any).user?.role === 'admin' && req.path.includes('/cache-stats')) {
    try {
      const stats = {
        connected: cacheService.isHealthy(),
        // Add more statistics as needed
        timestamp: new Date().toISOString()
      }

      return res.json({
        success: true,
        data: stats
      })
    } catch (error) {
      return res.status(500).json({
        success: false,
        error: 'Failed to get cache statistics'
      })
    }
  }

  next()
}