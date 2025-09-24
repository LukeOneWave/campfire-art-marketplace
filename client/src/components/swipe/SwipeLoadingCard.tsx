import React from 'react'
import { motion } from 'framer-motion'

const SwipeLoadingCard: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="absolute inset-0 bg-white rounded-2xl shadow-xl overflow-hidden"
    >
      {/* Loading image placeholder */}
      <div className="w-full h-full bg-gray-200 relative">
        <div className="shimmer absolute inset-0 rounded-2xl"></div>

        {/* Loading content overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/10" />

        {/* Loading placeholder content */}
        <div className="absolute bottom-0 left-0 right-0 p-6 space-y-3">
          {/* Title skeleton */}
          <div className="h-6 bg-white/20 rounded-full shimmer"></div>

          {/* Artist skeleton */}
          <div className="h-4 w-3/4 bg-white/15 rounded-full shimmer"></div>

          {/* Medium skeleton */}
          <div className="h-3 w-1/2 bg-white/10 rounded-full shimmer"></div>

          {/* Price skeleton */}
          <div className="h-5 w-1/4 bg-white/20 rounded-full shimmer"></div>
        </div>

        {/* Top corner skeletons */}
        <div className="absolute top-4 left-4 right-4 flex justify-between">
          <div className="h-6 w-16 bg-white/20 rounded-full shimmer"></div>
          <div className="h-6 w-12 bg-white/20 rounded-full shimmer"></div>
        </div>

        {/* Loading indicator */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-white/90 backdrop-blur-sm rounded-full p-4 shadow-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-3 border-blue-500 border-t-transparent"></div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default SwipeLoadingCard