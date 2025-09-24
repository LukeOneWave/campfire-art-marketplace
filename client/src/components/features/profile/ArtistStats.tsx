import React from 'react'
import { motion } from 'framer-motion'
import { Eye, Heart, MessageCircle, Star, TrendingUp, Calendar } from 'lucide-react'
import { User } from '../../../types'

interface ArtistStatsProps {
  user: User
  isOwner: boolean
}

const ArtistStats: React.FC<ArtistStatsProps> = ({ user, isOwner }) => {
  const analytics = user.analytics

  if (!analytics) {
    return null
  }

  const stats = [
    {
      label: 'Profile Views',
      value: analytics.profileViews,
      icon: Eye,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      change: '+12.5%'
    },
    {
      label: 'Artwork Views',
      value: analytics.artworkViews,
      icon: Heart,
      color: 'text-red-600',
      bgColor: 'bg-red-100',
      change: '+8.3%'
    },
    {
      label: 'Total Matches',
      value: analytics.matchesReceived,
      icon: Star,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
      change: '+15.7%'
    },
    {
      label: 'Messages',
      value: analytics.messagesReceived,
      icon: MessageCircle,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      change: '+5.2%'
    },
    {
      label: 'Followers',
      value: analytics.followerCount,
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      change: '+22.1%'
    }
  ]

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M'
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K'
    }
    return num.toString()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-sm border p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">
          {isOwner ? 'Your Statistics' : 'Artist Statistics'}
        </h2>
        {isOwner && (
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Calendar className="w-4 h-4" />
            <span>Last 30 days</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="relative"
          >
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center space-x-3 mb-3">
                <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <div className="flex-1">
                  <p className="text-2xl font-bold text-gray-900">
                    {formatNumber(stat.value)}
                  </p>
                  {isOwner && (
                    <div className="flex items-center space-x-1">
                      <TrendingUp className="w-3 h-3 text-green-600" />
                      <span className="text-xs text-green-600 font-medium">
                        {stat.change}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <p className="text-sm text-gray-600 font-medium">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {isOwner && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-6 p-4 bg-gradient-to-r from-orange-50 to-yellow-50 border border-orange-200 rounded-lg"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-orange-900">Boost Your Visibility</h3>
              <p className="text-sm text-orange-700">
                Complete your profile and add more artwork to increase your reach
              </p>
            </div>
            <button className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors">
              View Tips
            </button>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}

export default ArtistStats