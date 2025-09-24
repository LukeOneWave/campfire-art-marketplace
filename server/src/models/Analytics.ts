import mongoose, { Document, Schema } from 'mongoose'

export interface IUserAnalytics extends Document {
  user: mongoose.Types.ObjectId
  date: Date
  metrics: {
    profileViews: number
    artworkViews: number
    swipesReceived: number
    swipesSent: number
    matches: number
    messagesReceived: number
    messagesSent: number
    uniqueViewers: number
    averageTimeSpent: number
  }
  demographic?: {
    viewerAgeRanges: Map<string, number>
    viewerLocations: Map<string, number>
    viewerInterests: Map<string, number>
  }
}

const UserAnalyticsSchema = new Schema<IUserAnalytics>({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  date: {
    type: Date,
    required: true,
  },
  metrics: {
    profileViews: { type: Number, default: 0 },
    artworkViews: { type: Number, default: 0 },
    swipesReceived: { type: Number, default: 0 },
    swipesSent: { type: Number, default: 0 },
    matches: { type: Number, default: 0 },
    messagesReceived: { type: Number, default: 0 },
    messagesSent: { type: Number, default: 0 },
    uniqueViewers: { type: Number, default: 0 },
    averageTimeSpent: { type: Number, default: 0 },
  },
  demographic: {
    viewerAgeRanges: {
      type: Map,
      of: Number,
    },
    viewerLocations: {
      type: Map,
      of: Number,
    },
    viewerInterests: {
      type: Map,
      of: Number,
    },
  },
}, {
  timestamps: true,
})

// Compound index for efficient querying
UserAnalyticsSchema.index({ user: 1, date: -1 })

export const UserAnalytics = mongoose.model<IUserAnalytics>('UserAnalytics', UserAnalyticsSchema)

export interface IArtworkAnalytics extends Document {
  artwork: mongoose.Types.ObjectId
  date: Date
  metrics: {
    views: number
    likes: number
    passes: number
    superLikes: number
    matches: number
    uniqueViewers: number
    averageViewTime: number
    shareCount: number
  }
  performance: {
    likeRate: number
    matchRate: number
    engagementScore: number
  }
}

const ArtworkAnalyticsSchema = new Schema<IArtworkAnalytics>({
  artwork: {
    type: Schema.Types.ObjectId,
    ref: 'Artwork',
    required: true,
  },
  date: {
    type: Date,
    required: true,
  },
  metrics: {
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    passes: { type: Number, default: 0 },
    superLikes: { type: Number, default: 0 },
    matches: { type: Number, default: 0 },
    uniqueViewers: { type: Number, default: 0 },
    averageViewTime: { type: Number, default: 0 },
    shareCount: { type: Number, default: 0 },
  },
  performance: {
    likeRate: { type: Number, default: 0 },
    matchRate: { type: Number, default: 0 },
    engagementScore: { type: Number, default: 0 },
  },
}, {
  timestamps: true,
})

ArtworkAnalyticsSchema.index({ artwork: 1, date: -1 })

export const ArtworkAnalytics = mongoose.model<IArtworkAnalytics>('ArtworkAnalytics', ArtworkAnalyticsSchema)

export interface IPlatformAnalytics extends Document {
  date: Date
  systemMetrics: {
    totalUsers: number
    activeUsers: number
    newRegistrations: number
    totalArtworks: number
    newArtworks: number
    totalMatches: number
    newMatches: number
    totalMessages: number
    newMessages: number
    averageSessionTime: number
    bounceRate: number
  }
  engagement: {
    dailyActiveUsers: number
    monthlyActiveUsers: number
    retentionRate: number
    churnRate: number
    averageSwipesPerUser: number
    averageMatchesPerUser: number
  }
  revenue?: {
    subscriptionRevenue: number
    boostRevenue: number
    commissionRevenue: number
    totalRevenue: number
  }
}

const PlatformAnalyticsSchema = new Schema<IPlatformAnalytics>({
  date: {
    type: Date,
    required: true,
    unique: true,
  },
  systemMetrics: {
    totalUsers: { type: Number, default: 0 },
    activeUsers: { type: Number, default: 0 },
    newRegistrations: { type: Number, default: 0 },
    totalArtworks: { type: Number, default: 0 },
    newArtworks: { type: Number, default: 0 },
    totalMatches: { type: Number, default: 0 },
    newMatches: { type: Number, default: 0 },
    totalMessages: { type: Number, default: 0 },
    newMessages: { type: Number, default: 0 },
    averageSessionTime: { type: Number, default: 0 },
    bounceRate: { type: Number, default: 0 },
  },
  engagement: {
    dailyActiveUsers: { type: Number, default: 0 },
    monthlyActiveUsers: { type: Number, default: 0 },
    retentionRate: { type: Number, default: 0 },
    churnRate: { type: Number, default: 0 },
    averageSwipesPerUser: { type: Number, default: 0 },
    averageMatchesPerUser: { type: Number, default: 0 },
  },
  revenue: {
    subscriptionRevenue: { type: Number, default: 0 },
    boostRevenue: { type: Number, default: 0 },
    commissionRevenue: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
  },
}, {
  timestamps: true,
})

PlatformAnalyticsSchema.index({ date: -1 })

export const PlatformAnalytics = mongoose.model<IPlatformAnalytics>('PlatformAnalytics', PlatformAnalyticsSchema)