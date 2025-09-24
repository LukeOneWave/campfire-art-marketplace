export interface User {
  _id: string
  username: string
  email: string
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
  createdAt: Date
  updatedAt: Date
}

export interface Artwork {
  _id: string
  artist: string | User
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
  likes: string[]
  views: number
  createdAt: Date
  updatedAt: Date
}

export interface Match {
  _id: string
  buyer: string | User
  artwork: string | Artwork
  artist: string | User
  status: 'pending' | 'accepted' | 'rejected' | 'expired'
  matchedAt: Date
  expiresAt: Date
  conversation?: string
}

export interface Message {
  _id: string
  conversation: string
  sender: string | User
  content: string
  messageType: 'text' | 'image' | 'artwork_link'
  isRead: boolean
  sentAt: Date
}

export interface Conversation {
  _id: string
  participants: (string | User)[]
  artwork: string | Artwork
  lastMessage?: Message
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface SwipeAction {
  _id: string
  user: string
  artwork: string
  action: 'like' | 'pass' | 'super_like'
  timestamp: Date
}

export interface AuthResponse {
  token: string
  user: User
}

export interface ApiError {
  message: string
  status: number
  errors?: Record<string, string[]>
}