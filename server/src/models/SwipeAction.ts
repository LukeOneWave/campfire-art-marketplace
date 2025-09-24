import mongoose, { Document, Schema } from 'mongoose'

export interface ISwipeAction extends Document {
  user: mongoose.Types.ObjectId
  artwork: mongoose.Types.ObjectId
  action: 'like' | 'pass' | 'super_like'
  timestamp: Date
  boost?: {
    isBoost: boolean
    boostType: 'profile' | 'artwork'
    boostEndsAt: Date
  }
  metadata?: {
    swipeSource: 'discover' | 'search' | 'trending' | 'recommendation'
    userLocation?: string
    deviceType?: string
  }
}

const SwipeActionSchema = new Schema<ISwipeAction>({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required'],
  },
  artwork: {
    type: Schema.Types.ObjectId,
    ref: 'Artwork',
    required: [true, 'Artwork is required'],
  },
  action: {
    type: String,
    enum: ['like', 'pass', 'super_like'],
    required: [true, 'Action is required'],
  },
  boost: {
    isBoost: {
      type: Boolean,
      default: false,
    },
    boostType: {
      type: String,
      enum: ['profile', 'artwork'],
    },
    boostEndsAt: Date,
  },
  metadata: {
    swipeSource: {
      type: String,
      enum: ['discover', 'search', 'trending', 'recommendation'],
      default: 'discover',
    },
    userLocation: String,
    deviceType: String,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
})

// Compound index to prevent duplicate swipes
SwipeActionSchema.index({ user: 1, artwork: 1 }, { unique: true })

// Indexes for analytics
SwipeActionSchema.index({ user: 1, timestamp: -1 })
SwipeActionSchema.index({ artwork: 1, action: 1 })

export default mongoose.model<ISwipeAction>('SwipeAction', SwipeActionSchema)