import mongoose, { Document, Schema } from 'mongoose'

export interface IArtwork extends Document {
  artist: mongoose.Types.ObjectId
  title: string
  description: string
  images: string[]
  category: string
  tags: string[]
  price: number
  dimensions?: {
    width: number
    height: number
    depth?: number
    unit: 'cm' | 'in'
  }
  medium: string
  yearCreated?: number
  isAvailable: boolean
  isFeatured: boolean
  likes: mongoose.Types.ObjectId[]
  views: number
  status: 'draft' | 'active' | 'sold' | 'archived' | 'under_review'
  location?: {
    city: string
    state?: string
    country: string
  }
  shipping?: {
    domestic: boolean
    international: boolean
    freeShipping: boolean
    shippingCost?: number
  }
  commission?: {
    isCommissionWork: boolean
    originalRequest?: mongoose.Types.ObjectId
  }
  socialMetrics: {
    shareCount: number
    saveCount: number
    commentCount: number
  }
  seo: {
    metaTitle?: string
    metaDescription?: string
    keywords: string[]
  }
  verification?: {
    isVerified: boolean
    verifiedAt?: Date
    certificates?: string[]
  }
  boost?: {
    isBoosted: boolean
    boostEndsAt?: Date
  }
}

const ArtworkSchema = new Schema<IArtwork>({
  artist: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Artist is required'],
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters'],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
  },
  images: [{
    type: String,
    required: true,
  }],
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'painting',
      'sculpture',
      'photography',
      'digital',
      'mixed_media',
      'drawing',
      'printmaking',
      'textile',
      'ceramics',
      'jewelry',
      'other'
    ],
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
  }],
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative'],
  },
  dimensions: {
    width: {
      type: Number,
      min: [0, 'Width cannot be negative'],
    },
    height: {
      type: Number,
      min: [0, 'Height cannot be negative'],
    },
    depth: {
      type: Number,
      min: [0, 'Depth cannot be negative'],
    },
    unit: {
      type: String,
      enum: ['cm', 'in'],
      default: 'cm',
    },
  },
  medium: {
    type: String,
    required: [true, 'Medium is required'],
    trim: true,
  },
  yearCreated: {
    type: Number,
    min: [1000, 'Year must be valid'],
    max: [new Date().getFullYear(), 'Year cannot be in the future'],
  },
  isAvailable: {
    type: Boolean,
    default: true,
  },
  isFeatured: {
    type: Boolean,
    default: false,
  },
  likes: [{
    type: Schema.Types.ObjectId,
    ref: 'User',
  }],
  views: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'sold', 'archived', 'under_review'],
    default: 'active',
  },
  location: {
    city: String,
    state: String,
    country: String,
  },
  shipping: {
    domestic: {
      type: Boolean,
      default: true,
    },
    international: {
      type: Boolean,
      default: false,
    },
    freeShipping: {
      type: Boolean,
      default: false,
    },
    shippingCost: {
      type: Number,
      min: 0,
    },
  },
  commission: {
    isCommissionWork: {
      type: Boolean,
      default: false,
    },
    originalRequest: {
      type: Schema.Types.ObjectId,
      ref: 'CommissionRequest',
    },
  },
  socialMetrics: {
    shareCount: {
      type: Number,
      default: 0,
    },
    saveCount: {
      type: Number,
      default: 0,
    },
    commentCount: {
      type: Number,
      default: 0,
    },
  },
  seo: {
    metaTitle: String,
    metaDescription: String,
    keywords: [String],
  },
  verification: {
    isVerified: {
      type: Boolean,
      default: false,
    },
    verifiedAt: Date,
    certificates: [String],
  },
  boost: {
    isBoosted: {
      type: Boolean,
      default: false,
    },
    boostEndsAt: Date,
  },
}, {
  timestamps: true,
})

// Indexes for efficient querying
ArtworkSchema.index({ artist: 1 })
ArtworkSchema.index({ category: 1 })
ArtworkSchema.index({ tags: 1 })
ArtworkSchema.index({ price: 1 })
ArtworkSchema.index({ createdAt: -1 })
ArtworkSchema.index({ isFeatured: 1, createdAt: -1 })
ArtworkSchema.index({ status: 1 })
ArtworkSchema.index({ 'boost.isBoosted': 1, 'boost.boostEndsAt': 1 })
ArtworkSchema.index({ 'location.city': 1, 'location.country': 1 })
ArtworkSchema.index({ views: -1 })
ArtworkSchema.index({ 'socialMetrics.saveCount': -1 })

// Compound indexes for complex queries
ArtworkSchema.index({ status: 1, category: 1, price: 1 })
ArtworkSchema.index({ artist: 1, status: 1, createdAt: -1 })

// Geospatial index for location-based searches
ArtworkSchema.index({ 'location.coordinates': '2dsphere' })

// Text index for search
ArtworkSchema.index({
  title: 'text',
  description: 'text',
  tags: 'text',
  medium: 'text'
}, {
  weights: {
    title: 10,
    tags: 5,
    medium: 3,
    description: 1
  }
})

export default mongoose.model<IArtwork>('Artwork', ArtworkSchema)