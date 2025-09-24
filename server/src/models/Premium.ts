import mongoose, { Document, Schema } from 'mongoose'

export interface ISubscription extends Document {
  user: mongoose.Types.ObjectId
  plan: 'basic' | 'premium' | 'artist_pro' | 'collector_plus'
  status: 'active' | 'canceled' | 'expired' | 'past_due'
  billingCycle: 'monthly' | 'yearly'
  price: number
  currency: string
  startDate: Date
  endDate: Date
  features: string[]
  paymentMethod: string
  stripeSubscriptionId?: string
  canceledAt?: Date
  cancelReason?: string
}

const SubscriptionSchema = new Schema<ISubscription>({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  plan: {
    type: String,
    enum: ['basic', 'premium', 'artist_pro', 'collector_plus'],
    required: true,
  },
  status: {
    type: String,
    enum: ['active', 'canceled', 'expired', 'past_due'],
    default: 'active',
  },
  billingCycle: {
    type: String,
    enum: ['monthly', 'yearly'],
    required: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  currency: {
    type: String,
    default: 'USD',
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  features: [{
    type: String,
  }],
  paymentMethod: {
    type: String,
    required: true,
  },
  stripeSubscriptionId: String,
  canceledAt: Date,
  cancelReason: String,
}, {
  timestamps: true,
})

SubscriptionSchema.index({ user: 1 })
SubscriptionSchema.index({ status: 1, endDate: 1 })

export const Subscription = mongoose.model<ISubscription>('Subscription', SubscriptionSchema)

export interface IBoost extends Document {
  user: mongoose.Types.ObjectId
  boostType: 'profile' | 'artwork'
  target?: mongoose.Types.ObjectId // artwork ID if type is 'artwork'
  duration: number // hours
  startDate: Date
  endDate: Date
  isActive: boolean
  price: number
  currency: string
  paymentId?: string
  metrics?: {
    extraViews: number
    extraMatches: number
    engagementIncrease: number
  }
}

const BoostSchema = new Schema<IBoost>({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  boostType: {
    type: String,
    enum: ['profile', 'artwork'],
    required: true,
  },
  target: {
    type: Schema.Types.ObjectId,
    ref: 'Artwork',
  },
  duration: {
    type: Number,
    required: true,
    min: 1,
    max: 168, // 7 days max
  },
  startDate: {
    type: Date,
    required: true,
  },
  endDate: {
    type: Date,
    required: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  currency: {
    type: String,
    default: 'USD',
  },
  paymentId: String,
  metrics: {
    extraViews: { type: Number, default: 0 },
    extraMatches: { type: Number, default: 0 },
    engagementIncrease: { type: Number, default: 0 },
  },
}, {
  timestamps: true,
})

BoostSchema.index({ user: 1, isActive: 1 })
BoostSchema.index({ endDate: 1 })

// Middleware to deactivate expired boosts
BoostSchema.pre('find', function() {
  this.where({
    $or: [
      { isActive: false },
      {
        isActive: true,
        endDate: { $gte: new Date() }
      }
    ]
  })
})

export const Boost = mongoose.model<IBoost>('Boost', BoostSchema)

export interface ISuperLike extends Document {
  user: mongoose.Types.ObjectId
  artwork: mongoose.Types.ObjectId
  artist: mongoose.Types.ObjectId
  used: boolean
  usedAt?: Date
  expiresAt: Date
  source: 'daily_free' | 'premium_subscription' | 'purchased'
  cost?: number
  message?: string
}

const SuperLikeSchema = new Schema<ISuperLike>({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  artwork: {
    type: Schema.Types.ObjectId,
    ref: 'Artwork',
  },
  artist: {
    type: Schema.Types.ObjectId,
    ref: 'User',
  },
  used: {
    type: Boolean,
    default: false,
  },
  usedAt: Date,
  expiresAt: {
    type: Date,
    required: true,
  },
  source: {
    type: String,
    enum: ['daily_free', 'premium_subscription', 'purchased'],
    required: true,
  },
  cost: {
    type: Number,
    min: 0,
  },
  message: {
    type: String,
    maxlength: 200,
  },
}, {
  timestamps: true,
})

SuperLikeSchema.index({ user: 1, used: 1 })
SuperLikeSchema.index({ expiresAt: 1 })

export const SuperLike = mongoose.model<ISuperLike>('SuperLike', SuperLikeSchema)