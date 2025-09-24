import { createClient, RedisClientType } from 'redis'

class CacheService {
  private client: RedisClientType | null = null
  private isConnected = false

  async initialize() {
    try {
      this.client = createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        socket: {
          connectTimeout: 5000,
          lazyConnect: true,
        },
      })

      this.client.on('error', (err) => {
        console.error('Redis Client Error:', err)
        this.isConnected = false
      })

      this.client.on('connect', () => {
        console.log('Redis Client Connected')
        this.isConnected = true
      })

      this.client.on('disconnect', () => {
        console.log('Redis Client Disconnected')
        this.isConnected = false
      })

      await this.client.connect()
      console.log('🔴 Redis cache service initialized')
    } catch (error) {
      console.error('Failed to initialize Redis:', error)
      // Continue without Redis if connection fails
      this.client = null
      this.isConnected = false
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.isConnected || !this.client) return null

    try {
      const data = await this.client.get(key)
      return data ? JSON.parse(data) : null
    } catch (error) {
      console.error('Cache get error:', error)
      return null
    }
  }

  async set(key: string, value: any, ttlSeconds?: number): Promise<boolean> {
    if (!this.isConnected || !this.client) return false

    try {
      const serializedValue = JSON.stringify(value)

      if (ttlSeconds) {
        await this.client.setEx(key, ttlSeconds, serializedValue)
      } else {
        await this.client.set(key, serializedValue)
      }

      return true
    } catch (error) {
      console.error('Cache set error:', error)
      return false
    }
  }

  async del(key: string): Promise<boolean> {
    if (!this.isConnected || !this.client) return false

    try {
      await this.client.del(key)
      return true
    } catch (error) {
      console.error('Cache delete error:', error)
      return false
    }
  }

  async exists(key: string): Promise<boolean> {
    if (!this.isConnected || !this.client) return false

    try {
      const result = await this.client.exists(key)
      return result === 1
    } catch (error) {
      console.error('Cache exists error:', error)
      return false
    }
  }

  async increment(key: string, amount = 1): Promise<number | null> {
    if (!this.isConnected || !this.client) return null

    try {
      return await this.client.incrBy(key, amount)
    } catch (error) {
      console.error('Cache increment error:', error)
      return null
    }
  }

  async expire(key: string, ttlSeconds: number): Promise<boolean> {
    if (!this.isConnected || !this.client) return false

    try {
      await this.client.expire(key, ttlSeconds)
      return true
    } catch (error) {
      console.error('Cache expire error:', error)
      return false
    }
  }

  async flush(): Promise<boolean> {
    if (!this.isConnected || !this.client) return false

    try {
      await this.client.flushAll()
      return true
    } catch (error) {
      console.error('Cache flush error:', error)
      return false
    }
  }

  async getPattern(pattern: string): Promise<string[]> {
    if (!this.isConnected || !this.client) return []

    try {
      return await this.client.keys(pattern)
    } catch (error) {
      console.error('Cache pattern search error:', error)
      return []
    }
  }

  async setHash(key: string, field: string, value: any): Promise<boolean> {
    if (!this.isConnected || !this.client) return false

    try {
      await this.client.hSet(key, field, JSON.stringify(value))
      return true
    } catch (error) {
      console.error('Cache hash set error:', error)
      return false
    }
  }

  async getHash<T>(key: string, field: string): Promise<T | null> {
    if (!this.isConnected || !this.client) return null

    try {
      const data = await this.client.hGet(key, field)
      return data ? JSON.parse(data) : null
    } catch (error) {
      console.error('Cache hash get error:', error)
      return null
    }
  }

  async getAllHash<T>(key: string): Promise<{ [field: string]: T } | null> {
    if (!this.isConnected || !this.client) return null

    try {
      const data = await this.client.hGetAll(key)
      const result: { [field: string]: T } = {}

      Object.keys(data).forEach(field => {
        try {
          result[field] = JSON.parse(data[field])
        } catch (error) {
          console.error(`Error parsing hash field ${field}:`, error)
        }
      })

      return result
    } catch (error) {
      console.error('Cache get all hash error:', error)
      return null
    }
  }

  async addToSet(key: string, value: string): Promise<boolean> {
    if (!this.isConnected || !this.client) return false

    try {
      await this.client.sAdd(key, value)
      return true
    } catch (error) {
      console.error('Cache set add error:', error)
      return false
    }
  }

  async isInSet(key: string, value: string): Promise<boolean> {
    if (!this.isConnected || !this.client) return false

    try {
      const result = await this.client.sIsMember(key, value)
      return result
    } catch (error) {
      console.error('Cache set member check error:', error)
      return false
    }
  }

  async getSetMembers(key: string): Promise<string[]> {
    if (!this.isConnected || !this.client) return []

    try {
      return await this.client.sMembers(key)
    } catch (error) {
      console.error('Cache get set members error:', error)
      return []
    }
  }

  async addToSortedSet(key: string, score: number, member: string): Promise<boolean> {
    if (!this.isConnected || !this.client) return false

    try {
      await this.client.zAdd(key, { score, value: member })
      return true
    } catch (error) {
      console.error('Cache sorted set add error:', error)
      return false
    }
  }

  async getSortedSetRange(key: string, start = 0, end = -1): Promise<string[]> {
    if (!this.isConnected || !this.client) return []

    try {
      return await this.client.zRange(key, start, end)
    } catch (error) {
      console.error('Cache sorted set range error:', error)
      return []
    }
  }

  async getSortedSetRangeByScore(key: string, min: number, max: number): Promise<string[]> {
    if (!this.isConnected || !this.client) return []

    try {
      return await this.client.zRangeByScore(key, min, max)
    } catch (error) {
      console.error('Cache sorted set range by score error:', error)
      return []
    }
  }

  // Session management
  async setSession(sessionId: string, userId: string, data: any, ttlSeconds = 86400): Promise<boolean> {
    const sessionKey = `session:${sessionId}`
    const sessionData = {
      userId,
      data,
      createdAt: new Date().toISOString(),
      lastAccess: new Date().toISOString()
    }

    return await this.set(sessionKey, sessionData, ttlSeconds)
  }

  async getSession(sessionId: string): Promise<any | null> {
    const sessionKey = `session:${sessionId}`
    const session = await this.get<any>(sessionKey)

    if (session) {
      // Update last access time
      session.lastAccess = new Date().toISOString()
      await this.set(sessionKey, session, 86400) // Refresh TTL
    }

    return session
  }

  async deleteSession(sessionId: string): Promise<boolean> {
    const sessionKey = `session:${sessionId}`
    return await this.del(sessionKey)
  }

  // Rate limiting
  async checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    if (!this.isConnected || !this.client) {
      return { allowed: true, remaining: limit, resetTime: Date.now() + windowSeconds * 1000 }
    }

    const rateLimitKey = `rate_limit:${key}`

    try {
      const current = await this.client.get(rateLimitKey)
      const now = Date.now()
      const resetTime = now + windowSeconds * 1000

      if (!current) {
        await this.client.setEx(rateLimitKey, windowSeconds, '1')
        return { allowed: true, remaining: limit - 1, resetTime }
      }

      const count = parseInt(current)

      if (count >= limit) {
        const ttl = await this.client.ttl(rateLimitKey)
        return {
          allowed: false,
          remaining: 0,
          resetTime: now + ttl * 1000
        }
      }

      await this.client.incr(rateLimitKey)
      return { allowed: true, remaining: limit - count - 1, resetTime }

    } catch (error) {
      console.error('Rate limit check error:', error)
      return { allowed: true, remaining: limit, resetTime: Date.now() + windowSeconds * 1000 }
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.quit()
      this.isConnected = false
    }
  }

  isHealthy(): boolean {
    return this.isConnected
  }
}

// Create singleton instance
export const cacheService = new CacheService()

// Cache key generators
export const CacheKeys = {
  user: (id: string) => `user:${id}`,
  userProfile: (id: string) => `user:profile:${id}`,
  artwork: (id: string) => `artwork:${id}`,
  artworksByArtist: (artistId: string) => `artworks:artist:${artistId}`,
  searchResults: (query: string, filters: string) => `search:${Buffer.from(query + filters).toString('base64')}`,
  recommendations: (userId: string, algorithm: string) => `recommendations:${userId}:${algorithm}`,
  trending: (timeframe: string) => `trending:${timeframe}`,
  featured: () => 'featured:artworks',
  userMatches: (userId: string) => `matches:${userId}`,
  conversation: (conversationId: string) => `conversation:${conversationId}`,
  analytics: (type: string, date: string) => `analytics:${type}:${date}`,
  rateLimit: (identifier: string, action: string) => `${identifier}:${action}`,
  onlineUsers: () => 'users:online',
  notificationCount: (userId: string) => `notifications:count:${userId}`
}

// Cache TTL constants (in seconds)
export const CacheTTL = {
  USER_PROFILE: 3600, // 1 hour
  ARTWORK: 1800, // 30 minutes
  SEARCH_RESULTS: 900, // 15 minutes
  RECOMMENDATIONS: 1800, // 30 minutes
  TRENDING: 3600, // 1 hour
  FEATURED: 7200, // 2 hours
  MATCHES: 300, // 5 minutes
  CONVERSATION: 180, // 3 minutes
  ANALYTICS: 86400, // 24 hours
  ONLINE_USERS: 60, // 1 minute
  NOTIFICATION_COUNT: 300 // 5 minutes
}