import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

interface AuthLayoutProps {
  children: React.ReactNode
  title?: string
  subtitle?: string
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  children,
  title = "Welcome to Campfire",
  subtitle = "Where art meets connection"
}) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      {/* Background Pattern */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-32 w-80 h-80 rounded-full bg-orange-200 opacity-20 blur-3xl"></div>
        <div className="absolute -bottom-40 -left-32 w-80 h-80 rounded-full bg-red-200 opacity-20 blur-3xl"></div>
      </div>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="sm:mx-auto sm:w-full sm:max-w-md relative z-10"
      >
        <Link to="/" className="flex justify-center">
          <div className="flex items-center space-x-3">
            {/* Logo */}
            <div className="relative">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg">
                <svg
                  className="w-7 h-7 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 1.105-.895 2-2 2s-2-.895-2-2-0.895-2 2-2 2 .895 2 2z"
                  />
                </svg>
              </div>
            </div>
            {/* Brand Name */}
            <div className="text-left">
              <h1 className="text-2xl font-bold text-gray-900">Campfire</h1>
              <p className="text-sm text-gray-500">Art Marketplace</p>
            </div>
          </div>
        </Link>

        <div className="text-center mt-6">
          <h2 className="text-lg font-medium text-gray-900">{title}</h2>
          <p className="mt-1 text-sm text-gray-600">{subtitle}</p>
        </div>
      </motion.div>

      {/* Main Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="mt-8 sm:mx-auto sm:w-full relative z-10"
      >
        {children}
      </motion.div>

      {/* Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="mt-8 text-center text-sm text-gray-500 relative z-10"
      >
        <p>
          © 2024 Campfire. Made with{' '}
          <span className="text-red-500">❤</span>{' '}
          for artists and art lovers.
        </p>
        <div className="mt-2 space-x-4">
          <Link
            to="/privacy"
            className="hover:text-gray-700 transition-colors"
          >
            Privacy Policy
          </Link>
          <Link
            to="/terms"
            className="hover:text-gray-700 transition-colors"
          >
            Terms of Service
          </Link>
          <Link
            to="/support"
            className="hover:text-gray-700 transition-colors"
          >
            Support
          </Link>
        </div>
      </motion.div>
    </div>
  )
}

export default AuthLayout