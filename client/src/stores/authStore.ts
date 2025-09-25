import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import axios, { AxiosError } from 'axios'

// Types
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
    city: string
    country: string
    coordinates: [number, number]
  }
  portfolio?: string[]
  preferences?: {
    artStyles: string[]
    priceRange: {
      min: number
      max: number
    }
  }
  verificationStatus: 'pending' | 'verified' | 'rejected'
  isOnline: boolean
  lastSeen: string
  createdAt: string
  updatedAt: string
}

export interface AuthError {
  message: string
  errors?: Array<{
    field: string
    message: string
  }>
  code?: string
}

export interface RegisterData {
  username: string
  email: string
  password: string
  firstName: string
  lastName: string
  bio?: string
  role: 'artist' | 'buyer'
  location?: {
    city: string
    country: string
  }
  preferences?: {
    artStyles: string[]
    priceRange: {
      min: number
      max: number
    }
  }
}

export interface LoginData {
  email: string
  password: string
}

interface AuthState {
  // State
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: AuthError | null

  // Actions
  register: (data: RegisterData) => Promise<{ success: boolean; error?: AuthError }>
  login: (data: LoginData) => Promise<{ success: boolean; error?: AuthError }>
  logout: () => Promise<void>
  getCurrentUser: () => Promise<{ success: boolean; error?: AuthError }>
  forgotPassword: (email: string) => Promise<{ success: boolean; error?: AuthError }>
  resetPassword: (token: string, password: string) => Promise<{ success: boolean; error?: AuthError }>
  clearError: () => void
  setLoading: (loading: boolean) => void
  updateUser: (userData: Partial<User>) => void
}

// API base URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5002/api'

// Create axios instance for auth requests
const authAPI = axios.create({
  baseURL: `${API_BASE_URL}/auth`,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Helper function to handle API errors
const handleAPIError = (error: AxiosError): AuthError => {
  if (error.response?.data) {
    const data = error.response.data as any
    return {
      message: data.message || 'An error occurred',
      errors: data.errors || [],
      code: data.code
    }
  }

  if (error.request) {
    return {
      message: 'Network error. Please check your connection.',
      code: 'NETWORK_ERROR'
    }
  }

  return {
    message: error.message || 'An unexpected error occurred',
    code: 'UNKNOWN_ERROR'
  }
}

// Create the auth store
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Register action
      register: async (data: RegisterData) => {
        set({ isLoading: true, error: null })

        try {
          const response = await authAPI.post('/register', data)
          const { user, token } = response.data.data

          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })

          // Set token for future requests
          authAPI.defaults.headers.common['Authorization'] = `Bearer ${token}`

          return { success: true }
        } catch (error) {
          const authError = handleAPIError(error as AxiosError)
          set({
            isLoading: false,
            error: authError,
            user: null,
            token: null,
            isAuthenticated: false
          })
          return { success: false, error: authError }
        }
      },

      // Login action
      login: async (data: LoginData) => {
        set({ isLoading: true, error: null })

        try {
          const response = await authAPI.post('/login', data)
          const { user, token } = response.data.data

          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })

          // Set token for future requests
          authAPI.defaults.headers.common['Authorization'] = `Bearer ${token}`

          return { success: true }
        } catch (error) {
          const authError = handleAPIError(error as AxiosError)
          set({
            isLoading: false,
            error: authError,
            user: null,
            token: null,
            isAuthenticated: false
          })
          return { success: false, error: authError }
        }
      },

      // Logout action
      logout: async () => {
        const { token } = get()

        set({ isLoading: true })

        try {
          // Call logout endpoint if token exists
          if (token) {
            await authAPI.post('/logout', {}, {
              headers: { Authorization: `Bearer ${token}` }
            })
          }
        } catch (error) {
          console.warn('Logout API call failed:', error)
          // Continue with logout even if API call fails
        }

        // Clear auth state
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: null
        })

        // Remove token from axios defaults
        delete authAPI.defaults.headers.common['Authorization']
      },

      // Get current user action
      getCurrentUser: async () => {
        const { token } = get()

        if (!token) {
          return { success: false, error: { message: 'No token available' } }
        }

        set({ isLoading: true, error: null })

        try {
          const response = await authAPI.get('/me', {
            headers: { Authorization: `Bearer ${token}` }
          })

          const user = response.data.data.user

          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })

          return { success: true }
        } catch (error) {
          const authError = handleAPIError(error as AxiosError)

          // If token is invalid, clear auth state
          if (authError.code === 'TokenExpiredError' || authError.message.includes('Invalid token')) {
            set({
              user: null,
              token: null,
              isAuthenticated: false,
              isLoading: false,
              error: null
            })
            delete authAPI.defaults.headers.common['Authorization']
          } else {
            set({ isLoading: false, error: authError })
          }

          return { success: false, error: authError }
        }
      },

      // Forgot password action
      forgotPassword: async (email: string) => {
        set({ isLoading: true, error: null })

        try {
          await authAPI.post('/forgot-password', { email })

          set({ isLoading: false, error: null })
          return { success: true }
        } catch (error) {
          const authError = handleAPIError(error as AxiosError)
          set({ isLoading: false, error: authError })
          return { success: false, error: authError }
        }
      },

      // Reset password action
      resetPassword: async (token: string, password: string) => {
        set({ isLoading: true, error: null })

        try {
          await authAPI.post('/reset-password', { token, password })

          set({ isLoading: false, error: null })
          return { success: true }
        } catch (error) {
          const authError = handleAPIError(error as AxiosError)
          set({ isLoading: false, error: authError })
          return { success: false, error: authError }
        }
      },

      // Utility actions
      clearError: () => set({ error: null }),

      setLoading: (loading: boolean) => set({ isLoading: loading }),

      updateUser: (userData: Partial<User>) => {
        const { user } = get()
        if (user) {
          set({ user: { ...user, ...userData } })
        }
      }
    }),
    {
      name: 'campfire-auth', // localStorage key
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated
      }), // Only persist these fields
    }
  )
)

// Initialize token on app load
const initializeAuth = () => {
  const { token } = useAuthStore.getState()
  if (token) {
    authAPI.defaults.headers.common['Authorization'] = `Bearer ${token}`
  }
}

// Call initialization
initializeAuth()

// Export API instance for use in other parts of the app
export { authAPI }