import mongoose, { Document, Schema } from 'mongoose'
import bcrypt from 'bcryptjs'

export interface IUser extends Document {
  username: string
  email: string
  password: string
  firstName: string
  lastName: string
  bio?: string
  profileImage?: string
  role: 'artist' | 'buyer'
  location?: {
    address?: string
    city: string
    state?: string
    country: string
    zipCode?: string
    coordinates: [number, number]
    isPublic: boolean
  }

  // Artist-specific fields
  artistProfile?: {
    artisticStyle: string[]
    experienceLevel: 'beginner' | 'intermediate' | 'advanced' | 'professional'
    specialties: string[]
    mediums: string[]
    availableForCommissions: boolean
    commissionPriceRange?: {
      min: number
      max: number
    }
    portfolio: string[]
    exhibitions?: {
      name: string
      year: number
      location: string
      type: 'solo' | 'group'
    }[]
    achievements?: string[]
    education?: {
      institution: string
      degree: string
      year: number
    }[]
    socialMedia?: {
      website?: string
      instagram?: string
      twitter?: string
      facebook?: string
      behance?: string
      deviantart?: string
    }
    studioInfo?: {
      hasStudio: boolean
      studioLocation?: string
      offersStudioVisits: boolean
    }
    professionalCredentials?: {
      certifications: string[]
      memberships: string[]
    }
  }

  // Buyer-specific fields
  buyerProfile?: {
    collectingInterests: string[]
    preferredStyles: string[]
    preferredMediums: string[]
    budgetRange: {
      min: number
      max: number
    }
    collectionGoals: string[]
    spaceInfo?: {
      homeType: string
      wallSpace: 'limited' | 'moderate' | 'extensive'
      displayPreferences: string[]
    }
    purchaseHistory?: {
      totalPurchases: number
      averagePurchasePrice: number
    }
    interestedInCommissions: boolean
    preferredArtistExperience?: string[]
    shippingPreferences?: {
      domesticOnly: boolean
      internationalShipping: boolean
      preferredCarriers: string[]
    }
  }

  preferences?: {
    artStyles: string[]
    priceRange: {
      min: number
      max: number
    }
    maxDistance?: number
    showOnlineOnly: boolean
    matchingCriteria: {
      location: boolean
      style: boolean
      priceRange: boolean
    }
    notifications: {
      newMatches: boolean
      messages: boolean
      profileViews: boolean
      email: boolean
      push: boolean
    }
  }

  privacy: {
    profileVisibility: 'public' | 'private' | 'members_only'
    showLocation: 'exact' | 'city' | 'hidden'
    showOnlineStatus: boolean
    allowMessages: 'everyone' | 'matches' | 'verified_only'
    showPortfolio: boolean
    searchable: boolean
  }

  verificationStatus: 'pending' | 'verified' | 'rejected'
  verificationInfo?: {
    identityVerified: boolean
    portfolioVerified: boolean
    professionalVerified: boolean
    verifiedAt?: Date
    verificationBadges: string[]
  }

  profileCompletion: {
    percentage: number
    completedSections: string[]
    missingSections: string[]
  }

  analytics?: {
    profileViews: number
    artworkViews: number
    matchesReceived: number
    messagesReceived: number
    followerCount: number
    followingCount: number
  }

  blockedUsers: string[]
  reportedUsers: string[]
  savedArtworks: string[]

  isOnline: boolean
  lastSeen: Date
  comparePassword(candidatePassword: string): Promise<boolean>
}

const UserSchema = new Schema<IUser>({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters'],
    maxlength: [30, 'Username cannot exceed 30 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\\S+@\\S+\\.\\S+$/, 'Please enter a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
  },
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters'],
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters'],
  },
  bio: {
    type: String,
    maxlength: [500, 'Bio cannot exceed 500 characters'],
  },
  profileImage: {
    type: String,
    default: null,
  },
  role: {
    type: String,
    enum: ['artist', 'buyer'],
    required: [true, 'User role is required'],
  },
  location: {
    address: String,
    city: String,
    state: String,
    country: String,
    zipCode: String,
    coordinates: {
      type: [Number],
      index: '2dsphere',
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
  },

  // Artist-specific fields
  artistProfile: {
    artisticStyle: [{
      type: String,
    }],
    experienceLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'professional'],
    },
    specialties: [{
      type: String,
    }],
    mediums: [{
      type: String,
    }],
    availableForCommissions: {
      type: Boolean,
      default: false,
    },
    commissionPriceRange: {
      min: Number,
      max: Number,
    },
    portfolio: [{
      type: String,
    }],
    exhibitions: [{
      name: String,
      year: Number,
      location: String,
      type: {
        type: String,
        enum: ['solo', 'group'],
      },
    }],
    achievements: [{
      type: String,
    }],
    education: [{
      institution: String,
      degree: String,
      year: Number,
    }],
    socialMedia: {
      website: String,
      instagram: String,
      twitter: String,
      facebook: String,
      behance: String,
      deviantart: String,
    },
    studioInfo: {
      hasStudio: {
        type: Boolean,
        default: false,
      },
      studioLocation: String,
      offersStudioVisits: {
        type: Boolean,
        default: false,
      },
    },
    professionalCredentials: {
      certifications: [{
        type: String,
      }],
      memberships: [{
        type: String,
      }],
    },
  },

  // Buyer-specific fields
  buyerProfile: {
    collectingInterests: [{
      type: String,
    }],
    preferredStyles: [{
      type: String,
    }],
    preferredMediums: [{
      type: String,
    }],
    budgetRange: {
      min: {
        type: Number,
        default: 0,
      },
      max: {
        type: Number,
        default: 10000,
      },
    },
    collectionGoals: [{
      type: String,
    }],
    spaceInfo: {
      homeType: String,
      wallSpace: {
        type: String,
        enum: ['limited', 'moderate', 'extensive'],
      },
      displayPreferences: [{
        type: String,
      }],
    },
    purchaseHistory: {
      totalPurchases: {
        type: Number,
        default: 0,
      },
      averagePurchasePrice: {
        type: Number,
        default: 0,
      },
    },
    interestedInCommissions: {
      type: Boolean,
      default: false,
    },
    preferredArtistExperience: [{
      type: String,
    }],
    shippingPreferences: {
      domesticOnly: {
        type: Boolean,
        default: true,
      },
      internationalShipping: {
        type: Boolean,
        default: false,
      },
      preferredCarriers: [{
        type: String,
      }],
    },
  },

  preferences: {
    artStyles: [{
      type: String,
    }],
    priceRange: {
      min: {
        type: Number,
        default: 0,
      },
      max: {
        type: Number,
        default: 10000,
      },
    },
    maxDistance: Number,
    showOnlineOnly: {
      type: Boolean,
      default: false,
    },
    matchingCriteria: {
      location: {
        type: Boolean,
        default: true,
      },
      style: {
        type: Boolean,
        default: true,
      },
      priceRange: {
        type: Boolean,
        default: true,
      },
    },
    notifications: {
      newMatches: {
        type: Boolean,
        default: true,
      },
      messages: {
        type: Boolean,
        default: true,
      },
      profileViews: {
        type: Boolean,
        default: true,
      },
      email: {
        type: Boolean,
        default: true,
      },
      push: {
        type: Boolean,
        default: true,
      },
    },
  },

  privacy: {
    profileVisibility: {
      type: String,
      enum: ['public', 'private', 'members_only'],
      default: 'public',
    },
    showLocation: {
      type: String,
      enum: ['exact', 'city', 'hidden'],
      default: 'city',
    },
    showOnlineStatus: {
      type: Boolean,
      default: true,
    },
    allowMessages: {
      type: String,
      enum: ['everyone', 'matches', 'verified_only'],
      default: 'matches',
    },
    showPortfolio: {
      type: Boolean,
      default: true,
    },
    searchable: {
      type: Boolean,
      default: true,
    },
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending',
  },
  verificationInfo: {
    identityVerified: {
      type: Boolean,
      default: false,
    },
    portfolioVerified: {
      type: Boolean,
      default: false,
    },
    professionalVerified: {
      type: Boolean,
      default: false,
    },
    verifiedAt: Date,
    verificationBadges: [{
      type: String,
    }],
  },

  profileCompletion: {
    percentage: {
      type: Number,
      default: 0,
    },
    completedSections: [{
      type: String,
    }],
    missingSections: [{
      type: String,
    }],
  },

  analytics: {
    profileViews: {
      type: Number,
      default: 0,
    },
    artworkViews: {
      type: Number,
      default: 0,
    },
    matchesReceived: {
      type: Number,
      default: 0,
    },
    messagesReceived: {
      type: Number,
      default: 0,
    },
    followerCount: {
      type: Number,
      default: 0,
    },
    followingCount: {
      type: Number,
      default: 0,
    },
  },

  blockedUsers: [{
    type: Schema.Types.ObjectId,
    ref: 'User',
  }],
  reportedUsers: [{
    type: Schema.Types.ObjectId,
    ref: 'User',
  }],
  savedArtworks: [{
    type: Schema.Types.ObjectId,
    ref: 'Artwork',
  }],

  isOnline: {
    type: Boolean,
    default: false,
  },
  lastSeen: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
})

// Index for text search
UserSchema.index({ username: 'text', firstName: 'text', lastName: 'text' })

// Hash password before saving
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next()

  try {
    const salt = await bcrypt.genSalt(10)
    this.password = await bcrypt.hash(this.password, salt)
    next()
  } catch (error: any) {
    next(error)
  }
})

// Compare password method
UserSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password)
}

// Calculate profile completion percentage
UserSchema.methods.calculateProfileCompletion = function() {
  const requiredFields = ['firstName', 'lastName', 'bio', 'profileImage', 'location']
  const roleSpecificFields = this.role === 'artist'
    ? ['artistProfile.artisticStyle', 'artistProfile.mediums', 'artistProfile.experienceLevel']
    : ['buyerProfile.collectingInterests', 'buyerProfile.budgetRange', 'buyerProfile.preferredStyles']

  const allFields = [...requiredFields, ...roleSpecificFields]
  let completedCount = 0
  const completedSections = []
  const missingSections = []

  // Check basic fields
  if (this.firstName && this.lastName) {
    completedCount++
    completedSections.push('basic_info')
  } else {
    missingSections.push('basic_info')
  }

  if (this.bio && this.bio.length > 0) {
    completedCount++
    completedSections.push('bio')
  } else {
    missingSections.push('bio')
  }

  if (this.profileImage) {
    completedCount++
    completedSections.push('profile_image')
  } else {
    missingSections.push('profile_image')
  }

  if (this.location && this.location.city && this.location.country) {
    completedCount++
    completedSections.push('location')
  } else {
    missingSections.push('location')
  }

  // Check role-specific fields
  if (this.role === 'artist' && this.artistProfile) {
    if (this.artistProfile.artisticStyle && this.artistProfile.artisticStyle.length > 0) {
      completedCount++
      completedSections.push('artistic_style')
    } else {
      missingSections.push('artistic_style')
    }

    if (this.artistProfile.mediums && this.artistProfile.mediums.length > 0) {
      completedCount++
      completedSections.push('mediums')
    } else {
      missingSections.push('mediums')
    }

    if (this.artistProfile.experienceLevel) {
      completedCount++
      completedSections.push('experience_level')
    } else {
      missingSections.push('experience_level')
    }
  } else if (this.role === 'buyer' && this.buyerProfile) {
    if (this.buyerProfile.collectingInterests && this.buyerProfile.collectingInterests.length > 0) {
      completedCount++
      completedSections.push('collecting_interests')
    } else {
      missingSections.push('collecting_interests')
    }

    if (this.buyerProfile.budgetRange) {
      completedCount++
      completedSections.push('budget_range')
    } else {
      missingSections.push('budget_range')
    }

    if (this.buyerProfile.preferredStyles && this.buyerProfile.preferredStyles.length > 0) {
      completedCount++
      completedSections.push('preferred_styles')
    } else {
      missingSections.push('preferred_styles')
    }
  }

  const percentage = Math.round((completedCount / allFields.length) * 100)

  this.profileCompletion = {
    percentage,
    completedSections,
    missingSections
  }

  return percentage
}

// Get public profile data
UserSchema.methods.getPublicProfile = function() {
  const publicProfile = this.toObject()
  delete publicProfile.password
  delete publicProfile.email

  // Respect privacy settings
  if (this.privacy.showLocation === 'hidden') {
    delete publicProfile.location
  } else if (this.privacy.showLocation === 'city') {
    if (publicProfile.location) {
      delete publicProfile.location.address
      delete publicProfile.location.zipCode
      delete publicProfile.location.coordinates
    }
  }

  if (!this.privacy.showOnlineStatus) {
    delete publicProfile.isOnline
    delete publicProfile.lastSeen
  }

  if (!this.privacy.showPortfolio && publicProfile.artistProfile) {
    delete publicProfile.artistProfile.portfolio
  }

  return publicProfile
}

// Check if user can message another user
UserSchema.methods.canMessage = function(targetUser: any) {
  if (!targetUser.privacy.allowMessages) return false

  switch (targetUser.privacy.allowMessages) {
    case 'everyone':
      return true
    case 'verified_only':
      return this.verificationStatus === 'verified'
    case 'matches':
      // This would need to check if users have matched - simplified for now
      return true
    default:
      return false
  }
}

// Remove password from JSON output
UserSchema.methods.toJSON = function() {
  const userObject = this.toObject()
  delete userObject.password
  return userObject
}

export default mongoose.model<IUser>('User', UserSchema)