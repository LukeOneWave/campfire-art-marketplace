import React, { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader2, AlertCircle } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'

interface ProtectedRouteProps {
  requiredRole?: 'artist' | 'buyer' | 'artist,buyer'
  requireVerification?: boolean
  fallbackPath?: string
  children?: React.ReactNode
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  requiredRole,
  requireVerification = false,
  fallbackPath = '/login',
  children
}) => {
  const location = useLocation()
  const {
    isAuthenticated,
    user,
    token,
    isLoading,
    getCurrentUser
  } = useAuthStore()

  const [isInitializing, setIsInitializing] = useState(false)

  // Check if user data is available when token exists but user is null
  useEffect(() => {
    const initializeAuth = async () => {
      if (token && !user && !isLoading) {
        setIsInitializing(true)
        try {
          await getCurrentUser()
        } catch (error) {
          console.error('Failed to initialize auth:', error)
        } finally {
          setIsInitializing(false)
        }
      }
    }

    initializeAuth()
  }, [token, user, isLoading, getCurrentUser])

  // Show loading spinner during initialization
  if (isLoading || isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-12 w-12 text-orange-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Loading...</p>
        </div>
      </div>
    )
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to={fallbackPath}
        state={{ from: location.pathname }}
        replace
      />
    )
  }

  // Check role requirements
  if (requiredRole && requiredRole !== 'artist,buyer') {
    const allowedRoles = requiredRole.split(',') as Array<'artist' | 'buyer'>
    if (!allowedRoles.includes(user.role)) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center max-w-md mx-auto p-8">
            <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
            <p className="text-gray-600 mb-6">
              This page is only accessible to {requiredRole === 'artist' ? 'artists' : 'buyers'}.
              Your account role is: <span className="font-semibold">{user.role}</span>
            </p>
            <button
              onClick={() => window.history.back()}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
            >
              Go Back
            </button>
          </div>
        </div>
      )
    }
  }

  // Check verification requirements
  if (requireVerification && user.verificationStatus !== 'verified') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-6">
            <AlertCircle className="h-12 w-12 text-yellow-600 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Verification Required</h2>
            <p className="text-gray-600 mb-4">
              Your account verification is currently:
              <span className={`font-semibold ml-1 ${
                user.verificationStatus === 'pending'
                  ? 'text-yellow-600'
                  : 'text-red-600'
              }`}>
                {user.verificationStatus}
              </span>
            </p>
            {user.verificationStatus === 'pending' && (
              <p className="text-sm text-gray-500 mb-6">
                Please check your email and click the verification link to access this page.
              </p>
            )}
            {user.verificationStatus === 'rejected' && (
              <p className="text-sm text-gray-500 mb-6">
                Your account verification was rejected. Please contact support for assistance.
              </p>
            )}
            <button
              onClick={() => window.history.back()}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Render children or outlet
  return children ? <>{children}</> : <Outlet />
}

export default ProtectedRoute