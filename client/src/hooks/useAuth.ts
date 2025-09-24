import { useEffect, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'

interface UseAuthOptions {
  redirectTo?: string
  requireAuth?: boolean
  requireRole?: 'artist' | 'buyer'
  requireVerification?: boolean
}

export const useAuth = (options: UseAuthOptions = {}) => {
  const {
    redirectTo = '/dashboard',
    requireAuth = false,
    requireRole,
    requireVerification = false
  } = options

  const navigate = useNavigate()
  const location = useLocation()

  const {
    user,
    token,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    logout,
    getCurrentUser,
    forgotPassword,
    resetPassword,
    clearError
  } = useAuthStore()

  // Initialize auth state on mount
  useEffect(() => {
    const initializeAuth = async () => {
      if (token && !user && !isLoading) {
        try {
          await getCurrentUser()
        } catch (error) {
          console.error('Failed to initialize auth:', error)
        }
      }
    }

    initializeAuth()
  }, [token, user, isLoading, getCurrentUser])

  // Handle authentication requirements
  useEffect(() => {
    if (!requireAuth) return

    // Redirect to login if not authenticated
    if (!isAuthenticated || !user) {
      const from = location.pathname
      navigate('/login', {
        state: { from },
        replace: true
      })
      return
    }

    // Check role requirements
    if (requireRole && user.role !== requireRole) {
      console.warn(`Access denied: Required role "${requireRole}", user role is "${user.role}"`)
      // You might want to redirect to an access denied page
      return
    }

    // Check verification requirements
    if (requireVerification && user.verificationStatus !== 'verified') {
      console.warn(`Access denied: Account verification required, status is "${user.verificationStatus}"`)
      // You might want to redirect to a verification page
      return
    }
  }, [
    requireAuth,
    requireRole,
    requireVerification,
    isAuthenticated,
    user,
    navigate,
    location.pathname
  ])

  // Enhanced login with redirect handling
  const loginWithRedirect = useCallback(async (email: string, password: string) => {
    const result = await login({ email, password })

    if (result.success) {
      // Redirect to intended page or default
      const from = location.state?.from || redirectTo
      navigate(from, { replace: true })
    }

    return result
  }, [login, navigate, location.state, redirectTo])

  // Enhanced register with redirect handling
  const registerWithRedirect = useCallback(async (data: Parameters<typeof register>[0]) => {
    const result = await register(data)

    if (result.success) {
      // Redirect to intended page or default
      const from = location.state?.from || redirectTo
      navigate(from, { replace: true })
    }

    return result
  }, [register, navigate, location.state, redirectTo])

  // Enhanced logout with redirect
  const logoutWithRedirect = useCallback(async (redirectPath = '/login') => {
    await logout()
    navigate(redirectPath, { replace: true })
  }, [logout, navigate])

  // Check if user has specific role
  const hasRole = useCallback((role: 'artist' | 'buyer'): boolean => {
    return user?.role === role
  }, [user?.role])

  // Check if user is verified
  const isVerified = useCallback((): boolean => {
    return user?.verificationStatus === 'verified'
  }, [user?.verificationStatus])

  // Check if user can access resource based on role
  const canAccess = useCallback((requiredRole?: 'artist' | 'buyer'): boolean => {
    if (!isAuthenticated || !user) return false
    if (!requiredRole) return true
    return user.role === requiredRole
  }, [isAuthenticated, user])

  // Get user display name
  const getDisplayName = useCallback((): string => {
    if (!user) return 'Guest'
    return `${user.firstName} ${user.lastName}`.trim() || user.username
  }, [user])

  // Get user avatar URL or initials
  const getAvatarInfo = useCallback((): {
    url?: string
    initials: string
    bgColor: string
  } => {
    if (!user) {
      return {
        initials: 'G',
        bgColor: 'bg-gray-500'
      }
    }

    const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || user.username[0]?.toUpperCase() || 'U'

    // Generate consistent color based on username
    const colors = [
      'bg-red-500',
      'bg-orange-500',
      'bg-yellow-500',
      'bg-green-500',
      'bg-blue-500',
      'bg-indigo-500',
      'bg-purple-500',
      'bg-pink-500'
    ]

    const colorIndex = user.username.charCodeAt(0) % colors.length

    return {
      url: user.profileImage,
      initials,
      bgColor: colors[colorIndex]
    }
  }, [user])

  return {
    // Auth state
    user,
    token,
    isAuthenticated,
    isLoading,
    error,

    // Auth actions
    login: loginWithRedirect,
    register: registerWithRedirect,
    logout: logoutWithRedirect,
    forgotPassword,
    resetPassword,
    getCurrentUser,
    clearError,

    // Utility functions
    hasRole,
    isVerified,
    canAccess,
    getDisplayName,
    getAvatarInfo,

    // Auth checks
    isArtist: user?.role === 'artist',
    isBuyer: user?.role === 'buyer',
    isPending: user?.verificationStatus === 'pending',
    isRejected: user?.verificationStatus === 'rejected',
  }
}

// Hook for protected routes
export const useProtectedRoute = (options: UseAuthOptions = {}) => {
  return useAuth({
    requireAuth: true,
    ...options
  })
}

// Hook specifically for artists
export const useArtistAuth = (options: Omit<UseAuthOptions, 'requireRole'> = {}) => {
  return useAuth({
    requireAuth: true,
    requireRole: 'artist',
    ...options
  })
}

// Hook specifically for buyers
export const useBuyerAuth = (options: Omit<UseAuthOptions, 'requireRole'> = {}) => {
  return useAuth({
    requireAuth: true,
    requireRole: 'buyer',
    ...options
  })
}

export default useAuth