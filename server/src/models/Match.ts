import mongoose, { Document, Schema } from 'mongoose'

export interface IMatch extends Document {
  buyer: mongoose.Types.ObjectId
  artwork: mongoose.Types.ObjectId
  artist: mongoose.Types.ObjectId
  status: 'pending' | 'accepted' | 'rejected' | 'expired' | 'active'
  matchedAt: Date
  expiresAt: Date
  lastActivity: Date
  mutualMatch: boolean
  buyerLikedAt: Date
  artistAcceptedAt?: Date
  matchType: 'buyer_interest' | 'mutual_match'
  conversation?: mongoose.Types.ObjectId
  metadata: {
    swipeType: 'like' | 'super_like'
    initialMessage?: string
  }
}

const MatchSchema = new Schema<IMatch>({
  buyer: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Buyer is required'],
  },
  artwork: {
    type: Schema.Types.ObjectId,
    ref: 'Artwork',
    required: [true, 'Artwork is required'],
  },
  artist: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Artist is required'],
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'expired', 'active'],
    default: 'pending',
  },
  matchedAt: {
    type: Date,
    default: Date.now,
  },
  expiresAt: {
    type: Date,
    default: function() {
      return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
    },
  },
  lastActivity: {
    type: Date,
    default: Date.now,
  },
  mutualMatch: {
    type: Boolean,
    default: false,
  },
  buyerLikedAt: {
    type: Date,
    default: Date.now,
  },
  artistAcceptedAt: {
    type: Date,
  },
  matchType: {
    type: String,
    enum: ['buyer_interest', 'mutual_match'],
    default: 'buyer_interest',
  },
  conversation: {
    type: Schema.Types.ObjectId,
    ref: 'Conversation',
  },
  metadata: {
    swipeType: {
      type: String,
      enum: ['like', 'super_like'],
      required: true,
    },
    initialMessage: {
      type: String,
      maxlength: 500,
    },
  },
}, {
  timestamps: true,
})

// Compound indexes
MatchSchema.index({ buyer: 1, artwork: 1 }, { unique: true })
MatchSchema.index({ artist: 1, status: 1 })
MatchSchema.index({ expiresAt: 1 })
MatchSchema.index({ lastActivity: 1 })
MatchSchema.index({ mutualMatch: 1, status: 1 })

// Pre-save middleware to update lastActivity
MatchSchema.pre('save', function(next) {
  if (this.isModified() && !this.isNew) {
    this.lastActivity = new Date()
  }
  next()
})

// Static method to create mutual match
MatchSchema.statics.createMutualMatch = async function(buyerId: string, artistId: string, artworkId: string, swipeType: string, initialMessage?: string) {
  const match = new this({
    buyer: buyerId,
    artist: artistId,
    artwork: artworkId,
    status: 'active',
    mutualMatch: true,
    matchType: 'mutual_match',
    artistAcceptedAt: new Date(),
    metadata: {
      swipeType,
      initialMessage,
    },
  })
  return await match.save()
}

// Instance method to accept match
MatchSchema.methods.acceptMatch = function() {
  this.status = 'active'
  this.mutualMatch = true
  this.matchType = 'mutual_match'
  this.artistAcceptedAt = new Date()
  this.lastActivity = new Date()
  return this.save()
}

// Instance method to reject match
MatchSchema.methods.rejectMatch = function() {
  this.status = 'rejected'
  this.lastActivity = new Date()
  return this.save()
}

// Static method to find expired matches
MatchSchema.statics.findExpired = function() {
  return this.find({
    status: { $in: ['pending', 'active'] },
    expiresAt: { $lt: new Date() },
  })
}

export default mongoose.model<IMatch>('Match', MatchSchema)