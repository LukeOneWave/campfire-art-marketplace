import axios from 'axios'
import { Artwork, SwipeAction, User } from '@/types'

// Create axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5002/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear invalid token and redirect to login
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export interface ArtworkFilters {
  category?: string
  priceMin?: number
  priceMax?: number
  medium?: string
  tags?: string[]
  location?: {
    city?: string
    country?: string
    radius?: number
  }
  artistRole?: 'artist' | 'buyer'
  excludeSwipedBy?: string // User ID to exclude already swiped artworks
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

// Artwork API
export const artworkAPI = {
  // Get artworks for swiping (with filters and pagination)
  getSwipeArtworks: async (
    page: number = 1,
    limit: number = 10,
    filters?: ArtworkFilters
  ): Promise<PaginatedResponse<Artwork>> => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...filters,
    })

    const response = await api.get(`/artworks/swipe?${params}`)
    return response.data
  },

  // Get specific artwork details
  getArtwork: async (artworkId: string): Promise<Artwork> => {
    const response = await api.get(`/artworks/${artworkId}`)
    return response.data
  },

  // Search artworks
  searchArtworks: async (
    query: string,
    page: number = 1,
    filters?: ArtworkFilters
  ): Promise<PaginatedResponse<Artwork>> => {
    const params = new URLSearchParams({
      q: query,
      page: page.toString(),
      ...filters,
    })

    const response = await api.get(`/artworks/search?${params}`)
    return response.data
  },

  // Get trending/featured artworks
  getFeaturedArtworks: async (limit: number = 20): Promise<Artwork[]> => {
    const response = await api.get(`/artworks/featured?limit=${limit}`)
    return response.data
  },

  // Get artworks by artist
  getArtworksByArtist: async (artistId: string): Promise<Artwork[]> => {
    const response = await api.get(`/artworks/artist/${artistId}`)
    return response.data
  }
}

export interface SwipeData {
  artworkId: string
  action: 'like' | 'pass' | 'super_like'
  timestamp?: Date
}

// Swipe API
export const swipeAPI = {
  // Record a swipe action
  recordSwipe: async (swipeData: SwipeData): Promise<SwipeAction> => {
    const response = await api.post('/swipes', {
      ...swipeData,
      timestamp: swipeData.timestamp || new Date()
    })
    return response.data
  },

  // Get user's swipe history
  getSwipeHistory: async (
    page: number = 1,
    limit: number = 50
  ): Promise<PaginatedResponse<SwipeAction & { artwork: Artwork }>> => {
    const response = await api.get(`/swipes/history?page=${page}&limit=${limit}`)
    return response.data
  },

  // Get swipe statistics
  getSwipeStats: async (): Promise<{
    totalSwipes: number
    likes: number
    passes: number
    superLikes: number
    matches: number
  }> => {
    const response = await api.get('/swipes/stats')
    return response.data
  },

  // Undo last swipe (if within time limit)
  undoLastSwipe: async (): Promise<{ success: boolean; message: string }> => {
    const response = await api.delete('/swipes/undo')
    return response.data
  }
}

// User API
export const userAPI = {
  // Get user profile
  getProfile: async (userId?: string): Promise<User> => {
    const endpoint = userId ? `/users/${userId}` : '/users/me'
    const response = await api.get(endpoint)
    return response.data
  },

  // Update user preferences
  updatePreferences: async (preferences: Partial<User['preferences']>): Promise<User> => {
    const response = await api.patch('/users/me/preferences', preferences)
    return response.data
  },

  // Get recommended users/artists
  getRecommended: async (limit: number = 10): Promise<User[]> => {
    const response = await api.get(`/users/recommended?limit=${limit}`)
    return response.data
  }
}

// Matches API
export const matchAPI = {
  // Get user's matches
  getMatches: async (): Promise<any[]> => {
    const response = await api.get('/matches')
    return response.data
  },

  // Respond to a match
  respondToMatch: async (matchId: string, action: 'accept' | 'reject'): Promise<any> => {
    const response = await api.post(`/matches/${matchId}/respond`, { action })
    return response.data
  }
}

export default api