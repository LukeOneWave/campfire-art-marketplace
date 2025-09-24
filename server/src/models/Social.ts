import mongoose, { Document, Schema } from 'mongoose'

export interface IFollower extends Document {
  follower: mongoose.Types.ObjectId
  following: mongoose.Types.ObjectId
  followedAt: Date
  isActive: boolean
}

const FollowerSchema = new Schema<IFollower>({
  follower: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  following: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  followedAt: {
    type: Date,
    default: Date.now,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
})

// Prevent duplicate follows and self-following
FollowerSchema.index({ follower: 1, following: 1 }, { unique: true })
FollowerSchema.index({ following: 1, isActive: 1 })

// Validation to prevent self-following
FollowerSchema.pre('save', function(next) {
  if (this.follower.equals(this.following)) {
    next(new Error('Users cannot follow themselves'))
  } else {
    next()
  }
})

export const Follower = mongoose.model<IFollower>('Follower', FollowerSchema)

export interface ICollection extends Document {
  user: mongoose.Types.ObjectId
  name: string
  description?: string
  artworks: mongoose.Types.ObjectId[]
  isPublic: boolean
  isDefault: boolean
  coverImage?: string
  tags: string[]
  collaborators?: mongoose.Types.ObjectId[]
}

const CollectionSchema = new Schema<ICollection>({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: true,
    maxlength: 100,
  },
  description: {
    type: String,
    maxlength: 500,
  },
  artworks: [{
    type: Schema.Types.ObjectId,
    ref: 'Artwork',
  }],
  isPublic: {
    type: Boolean,
    default: true,
  },
  isDefault: {
    type: Boolean,
    default: false,
  },
  coverImage: String,
  tags: [{
    type: String,
    lowercase: true,
    trim: true,
  }],
  collaborators: [{
    type: Schema.Types.ObjectId,
    ref: 'User',
  }],
}, {
  timestamps: true,
})

CollectionSchema.index({ user: 1, name: 1 })
CollectionSchema.index({ isPublic: 1 })
CollectionSchema.index({ tags: 1 })

export const Collection = mongoose.model<ICollection>('Collection', CollectionSchema)

export interface IReport extends Document {
  reporter: mongoose.Types.ObjectId
  reported: mongoose.Types.ObjectId
  reportType: 'user' | 'artwork' | 'message'
  targetId: mongoose.Types.ObjectId
  reason: 'inappropriate_content' | 'spam' | 'harassment' | 'fake_profile' | 'copyright' | 'other'
  description?: string
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed'
  moderatorId?: mongoose.Types.ObjectId
  moderatorNotes?: string
  actionTaken?: 'none' | 'warning' | 'content_removed' | 'user_suspended' | 'user_banned'
  resolvedAt?: Date
}

const ReportSchema = new Schema<IReport>({
  reporter: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  reported: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  reportType: {
    type: String,
    enum: ['user', 'artwork', 'message'],
    required: true,
  },
  targetId: {
    type: Schema.Types.ObjectId,
    required: true,
  },
  reason: {
    type: String,
    enum: ['inappropriate_content', 'spam', 'harassment', 'fake_profile', 'copyright', 'other'],
    required: true,
  },
  description: {
    type: String,
    maxlength: 1000,
  },
  status: {
    type: String,
    enum: ['pending', 'reviewed', 'resolved', 'dismissed'],
    default: 'pending',
  },
  moderatorId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
  },
  moderatorNotes: {
    type: String,
    maxlength: 1000,
  },
  actionTaken: {
    type: String,
    enum: ['none', 'warning', 'content_removed', 'user_suspended', 'user_banned'],
  },
  resolvedAt: Date,
}, {
  timestamps: true,
})

ReportSchema.index({ status: 1, createdAt: -1 })
ReportSchema.index({ reported: 1 })
ReportSchema.index({ reporter: 1 })

export const Report = mongoose.model<IReport>('Report', ReportSchema)

export interface INotification extends Document {
  user: mongoose.Types.ObjectId
  type: 'match' | 'message' | 'like' | 'super_like' | 'follow' | 'artwork_featured' | 'system'
  title: string
  message: string
  data?: any
  isRead: boolean
  isPush: boolean
  pushSentAt?: Date
  relatedUser?: mongoose.Types.ObjectId
  relatedArtwork?: mongoose.Types.ObjectId
  relatedMatch?: mongoose.Types.ObjectId
  expiresAt?: Date
}

const NotificationSchema = new Schema<INotification>({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: ['match', 'message', 'like', 'super_like', 'follow', 'artwork_featured', 'system'],
    required: true,
  },
  title: {
    type: String,
    required: true,
    maxlength: 100,
  },
  message: {
    type: String,
    required: true,
    maxlength: 500,
  },
  data: Schema.Types.Mixed,
  isRead: {
    type: Boolean,
    default: false,
  },
  isPush: {
    type: Boolean,
    default: false,
  },
  pushSentAt: Date,
  relatedUser: {
    type: Schema.Types.ObjectId,
    ref: 'User',
  },
  relatedArtwork: {
    type: Schema.Types.ObjectId,
    ref: 'Artwork',
  },
  relatedMatch: {
    type: Schema.Types.ObjectId,
    ref: 'Match',
  },
  expiresAt: Date,
}, {
  timestamps: true,
})

NotificationSchema.index({ user: 1, isRead: 1, createdAt: -1 })
NotificationSchema.index({ expiresAt: 1 })

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema)