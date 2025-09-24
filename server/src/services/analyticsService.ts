import { UserAnalytics, ArtworkAnalytics, PlatformAnalytics } from '../models/Analytics'
import { cacheService, CacheKeys, CacheTTL } from './cacheService'

interface UserEvent {
  userId: string
  event: string
  data?: any
  timestamp?: Date
}

interface ArtworkEvent {
  artworkId: string
  userId?: string
  event: 'view' | 'like' | 'unlike' | 'share' | 'save' | 'match'
  data?: any
  timestamp?: Date
}

interface PageViewEvent {
  userId?: string
  page: string
  duration?: number
  source?: string
  timestamp?: Date
}

interface ConversionEvent {
  userId: string
  action: 'signup' | 'profile_complete' | 'first_match' | 'first_message' | 'subscription' | 'purchase'
  value?: number
  data?: any
  timestamp?: Date
}

class AnalyticsService {
  // Track user events
  async trackUserEvent(event: UserEvent) {
    try {
      const { userId, event: eventName, data, timestamp = new Date() } = event

      // Update real-time analytics in cache
      await this.updateRealTimeMetrics('user_events', eventName, 1)

      // Store event for batch processing
      await this.storeEventForBatch('user_events', {
        userId,
        event: eventName,
        data,
        timestamp
      })

      // Update user-specific metrics
      await this.updateUserMetrics(userId, eventName, data)

    } catch (error) {
      console.error('Error tracking user event:', error)
    }
  }

  // Track artwork interactions
  async trackArtworkEvent(event: ArtworkEvent) {
    try {
      const { artworkId, userId, event: eventName, data, timestamp = new Date() } = event

      // Update real-time analytics in cache
      await this.updateRealTimeMetrics('artwork_events', eventName, 1)

      // Store event for batch processing
      await this.storeEventForBatch('artwork_events', {
        artworkId,
        userId,
        event: eventName,
        data,
        timestamp
      })

      // Update artwork-specific metrics
      await this.updateArtworkMetrics(artworkId, eventName, userId, data)

    } catch (error) {
      console.error('Error tracking artwork event:', error)
    }
  }

  // Track page views
  async trackPageView(event: PageViewEvent) {
    try {
      const { userId, page, duration, source, timestamp = new Date() } = event

      // Update real-time analytics
      await this.updateRealTimeMetrics('page_views', page, 1)

      if (duration) {
        await this.updateRealTimeMetrics('page_duration', page, duration)
      }

      // Store for batch processing
      await this.storeEventForBatch('page_views', {
        userId,
        page,
        duration,
        source,
        timestamp
      })

    } catch (error) {
      console.error('Error tracking page view:', error)
    }
  }

  // Track conversions
  async trackConversion(event: ConversionEvent) {
    try {
      const { userId, action, value, data, timestamp = new Date() } = event

      // Update real-time analytics
      await this.updateRealTimeMetrics('conversions', action, 1)

      if (value) {
        await this.updateRealTimeMetrics('conversion_value', action, value)
      }

      // Store for batch processing
      await this.storeEventForBatch('conversions', {
        userId,
        action,
        value,
        data,
        timestamp
      })

      // Update user conversion metrics
      await this.updateUserConversions(userId, action, value)

    } catch (error) {
      console.error('Error tracking conversion:', error)
    }
  }

  // Update user metrics in real-time
  private async updateUserMetrics(userId: string, event: string, data?: any) {
    const cacheKey = `user_metrics:${userId}`
    const metrics = await cacheService.get(cacheKey) || {}

    switch (event) {
      case 'profile_view':
        metrics.profileViews = (metrics.profileViews || 0) + 1
        break
      case 'swipe':
        metrics.swipesSent = (metrics.swipesSent || 0) + 1
        break
      case 'match':
        metrics.matches = (metrics.matches || 0) + 1
        break
      case 'message_sent':
        metrics.messagesSent = (metrics.messagesSent || 0) + 1
        break
      case 'message_received':
        metrics.messagesReceived = (metrics.messagesReceived || 0) + 1
        break
    }

    await cacheService.set(cacheKey, metrics, CacheTTL.ANALYTICS)
  }

  // Update artwork metrics in real-time
  private async updateArtworkMetrics(artworkId: string, event: string, userId?: string, data?: any) {
    const cacheKey = `artwork_metrics:${artworkId}`
    const metrics = await cacheService.get(cacheKey) || {}

    // Track unique viewers
    if (userId) {
      const viewersKey = `artwork_viewers:${artworkId}`
      await cacheService.addToSet(viewersKey, userId)
    }

    switch (event) {
      case 'view':
        metrics.views = (metrics.views || 0) + 1
        break
      case 'like':
        metrics.likes = (metrics.likes || 0) + 1
        break
      case 'unlike':
        metrics.likes = Math.max(0, (metrics.likes || 0) - 1)
        break
      case 'share':
        metrics.shareCount = (metrics.shareCount || 0) + 1
        break
      case 'save':
        metrics.saveCount = (metrics.saveCount || 0) + 1
        break
      case 'match':
        metrics.matches = (metrics.matches || 0) + 1
        break
    }

    await cacheService.set(cacheKey, metrics, CacheTTL.ANALYTICS)
  }

  // Update user conversion tracking
  private async updateUserConversions(userId: string, action: string, value?: number) {
    const cacheKey = `user_conversions:${userId}`
    const conversions = await cacheService.get(cacheKey) || {}

    if (!conversions[action]) {
      conversions[action] = { count: 0, totalValue: 0 }
    }

    conversions[action].count += 1
    if (value) {
      conversions[action].totalValue += value
    }

    await cacheService.set(cacheKey, conversions, CacheTTL.ANALYTICS)
  }

  // Update real-time metrics
  private async updateRealTimeMetrics(category: string, metric: string, value: number) {
    const cacheKey = `realtime:${category}:${metric}`
    await cacheService.increment(cacheKey, value)
    await cacheService.expire(cacheKey, 3600) // 1 hour TTL
  }

  // Store events for batch processing
  private async storeEventForBatch(category: string, event: any) {
    const batchKey = `batch:${category}:${Date.now()}`
    await cacheService.set(batchKey, event, 7200) // 2 hours TTL
  }

  // Get real-time analytics dashboard data
  async getDashboardData(userId?: string) {
    try {
      const [userMetrics, artworkMetrics, platformMetrics] = await Promise.all([
        this.getRealTimeUserMetrics(userId),
        this.getRealTimeArtworkMetrics(),
        this.getRealTimePlatformMetrics()
      ])

      return {
        user: userMetrics,
        artwork: artworkMetrics,
        platform: platformMetrics,
        timestamp: new Date().toISOString()
      }

    } catch (error) {
      console.error('Error getting dashboard data:', error)
      return null
    }
  }

  // Get real-time user metrics
  private async getRealTimeUserMetrics(userId?: string) {
    if (!userId) return null

    const [cachedMetrics, conversions] = await Promise.all([
      cacheService.get(`user_metrics:${userId}`),
      cacheService.get(`user_conversions:${userId}`)
    ])

    return {
      metrics: cachedMetrics || {},
      conversions: conversions || {},
      timestamp: new Date().toISOString()
    }
  }

  // Get real-time artwork metrics
  private async getRealTimeArtworkMetrics() {
    const topArtworks = []
    // Get top performing artworks from cache
    // This would be populated by batch processing

    return {
      topArtworks,
      totalViews: 0, // These would come from aggregated data
      totalLikes: 0,
      totalShares: 0,
      timestamp: new Date().toISOString()
    }
  }

  // Get real-time platform metrics
  private async getRealTimePlatformMetrics() {
    const onlineUsersKey = CacheKeys.onlineUsers()
    const onlineUsers = await cacheService.getSetMembers(onlineUsersKey)

    return {
      onlineUsers: onlineUsers.length,
      // Other metrics would come from cached aggregations
      timestamp: new Date().toISOString()
    }
  }

  // Batch process analytics data (called by cron job)
  async processBatchAnalytics() {
    try {
      console.log('Starting batch analytics processing...')

      const today = new Date().toISOString().split('T')[0]

      // Process user analytics
      await this.processBatchUserAnalytics(today)

      // Process artwork analytics
      await this.processBatchArtworkAnalytics(today)

      // Process platform analytics
      await this.processBatchPlatformAnalytics(today)

      console.log('Batch analytics processing completed')

    } catch (error) {
      console.error('Error in batch analytics processing:', error)
    }
  }

  // Process user analytics batch
  private async processBatchUserAnalytics(date: string) {
    // Get all user metric keys from cache
    const userKeys = await cacheService.getPattern('user_metrics:*')

    for (const key of userKeys) {
      try {
        const userId = key.split(':')[1]
        const metrics = await cacheService.get(key)

        if (metrics && userId) {
          await UserAnalytics.findOneAndUpdate(
            { user: userId, date: new Date(date) },
            {
              $inc: {
                'metrics.profileViews': metrics.profileViews || 0,
                'metrics.swipesSent': metrics.swipesSent || 0,
                'metrics.matches': metrics.matches || 0,
                'metrics.messagesSent': metrics.messagesSent || 0,
                'metrics.messagesReceived': metrics.messagesReceived || 0
              }
            },
            { upsert: true }
          )
        }
      } catch (error) {
        console.error(`Error processing user analytics for key ${key}:`, error)
      }
    }
  }

  // Process artwork analytics batch
  private async processBatchArtworkAnalytics(date: string) {
    const artworkKeys = await cacheService.getPattern('artwork_metrics:*')

    for (const key of artworkKeys) {
      try {
        const artworkId = key.split(':')[1]
        const metrics = await cacheService.get(key)

        if (metrics && artworkId) {
          // Get unique viewers count
          const viewersKey = `artwork_viewers:${artworkId}`
          const uniqueViewers = await cacheService.getSetMembers(viewersKey)

          await ArtworkAnalytics.findOneAndUpdate(
            { artwork: artworkId, date: new Date(date) },
            {
              $inc: {
                'metrics.views': metrics.views || 0,
                'metrics.likes': metrics.likes || 0,
                'metrics.shares': metrics.shareCount || 0,
                'metrics.matches': metrics.matches || 0
              },
              $set: {
                'metrics.uniqueViewers': uniqueViewers.length
              }
            },
            { upsert: true }
          )

          // Calculate performance metrics
          const totalInteractions = (metrics.likes || 0) + (metrics.shares || 0) + (metrics.matches || 0)
          const likeRate = metrics.views ? (metrics.likes / metrics.views) : 0
          const engagementScore = metrics.views ? (totalInteractions / metrics.views) : 0

          await ArtworkAnalytics.findOneAndUpdate(
            { artwork: artworkId, date: new Date(date) },
            {
              $set: {
                'performance.likeRate': likeRate,
                'performance.engagementScore': engagementScore
              }
            }
          )
        }
      } catch (error) {
        console.error(`Error processing artwork analytics for key ${key}:`, error)
      }
    }
  }

  // Process platform analytics batch
  private async processBatchPlatformAnalytics(date: string) {
    try {
      // This would aggregate data from various sources
      const platformData = {
        systemMetrics: {
          // These would come from database counts and cached metrics
          totalUsers: 0,
          activeUsers: 0,
          newRegistrations: 0,
          totalArtworks: 0,
          newArtworks: 0,
          totalMatches: 0,
          newMatches: 0,
          totalMessages: 0,
          newMessages: 0
        },
        engagement: {
          // These would be calculated from user metrics
          dailyActiveUsers: 0,
          monthlyActiveUsers: 0,
          retentionRate: 0,
          churnRate: 0
        }
      }

      await PlatformAnalytics.findOneAndUpdate(
        { date: new Date(date) },
        platformData,
        { upsert: true }
      )

    } catch (error) {
      console.error('Error processing platform analytics:', error)
    }
  }

  // Get analytics report for admin dashboard
  async getAnalyticsReport(startDate: Date, endDate: Date) {
    try {
      const [userAnalytics, artworkAnalytics, platformAnalytics] = await Promise.all([
        UserAnalytics.aggregate([
          {
            $match: {
              date: { $gte: startDate, $lte: endDate }
            }
          },
          {
            $group: {
              _id: null,
              totalProfileViews: { $sum: '$metrics.profileViews' },
              totalMatches: { $sum: '$metrics.matches' },
              totalMessages: { $sum: '$metrics.messagesSent' },
              avgProfileViews: { $avg: '$metrics.profileViews' }
            }
          }
        ]),
        ArtworkAnalytics.aggregate([
          {
            $match: {
              date: { $gte: startDate, $lte: endDate }
            }
          },
          {
            $group: {
              _id: null,
              totalViews: { $sum: '$metrics.views' },
              totalLikes: { $sum: '$metrics.likes' },
              totalShares: { $sum: '$metrics.shareCount' },
              avgLikeRate: { $avg: '$performance.likeRate' }
            }
          }
        ]),
        PlatformAnalytics.find({
          date: { $gte: startDate, $lte: endDate }
        }).sort({ date: -1 })
      ])

      return {
        user: userAnalytics[0] || {},
        artwork: artworkAnalytics[0] || {},
        platform: platformAnalytics,
        dateRange: { startDate, endDate },
        timestamp: new Date().toISOString()
      }

    } catch (error) {
      console.error('Error generating analytics report:', error)
      return null
    }
  }

  // Track user session
  async trackUserSession(userId: string, action: 'start' | 'end', data?: any) {
    const cacheKey = `session:${userId}`

    if (action === 'start') {
      const sessionData = {
        startTime: new Date(),
        lastActivity: new Date(),
        pageViews: 0,
        actions: 0,
        ...data
      }
      await cacheService.set(cacheKey, sessionData, 3600) // 1 hour

      // Add to online users set
      await cacheService.addToSet(CacheKeys.onlineUsers(), userId)

    } else if (action === 'end') {
      const sessionData = await cacheService.get(cacheKey)
      if (sessionData) {
        const duration = Date.now() - new Date(sessionData.startTime).getTime()

        // Track session analytics
        await this.trackUserEvent({
          userId,
          event: 'session_end',
          data: {
            duration,
            pageViews: sessionData.pageViews,
            actions: sessionData.actions
          }
        })
      }

      await cacheService.del(cacheKey)
      // Remove from online users set (would need Redis SREM)
    }
  }
}

export const analyticsService = new AnalyticsService()

// Middleware to track API usage
export const trackApiUsage = (req: any, res: any, next: any) => {
  const startTime = Date.now()

  res.on('finish', () => {
    const duration = Date.now() - startTime
    const userId = req.user?.id

    analyticsService.trackUserEvent({
      userId: userId || 'anonymous',
      event: 'api_call',
      data: {
        method: req.method,
        endpoint: req.originalUrl,
        statusCode: res.statusCode,
        duration,
        userAgent: req.get('User-Agent'),
        ip: req.ip
      }
    })
  })

  next()
}