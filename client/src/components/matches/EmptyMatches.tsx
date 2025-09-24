import React from 'react'
import { motion } from 'framer-motion'
import { Heart, MessageCircle, Clock, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

interface EmptyMatchesProps {
  filter: 'all' | 'recent' | 'unread'
}

const EmptyMatches: React.FC<EmptyMatchesProps> = ({ filter }) => {
  const getEmptyState = () => {
    switch (filter) {
      case 'recent':
        return {
          icon: Clock,
          title: "No Recent Matches",
          description: "You haven't had any matches in the last 7 days.",
          actionText: "Start Swiping",
          actionLink: "/discover"
        }
      case 'unread':
        return {
          icon: MessageCircle,
          title: "No Unread Messages",
          description: "All caught up! No new messages from your matches.",
          actionText: "Browse Matches",
          actionLink: "#"
        }
      default:
        return {
          icon: Heart,
          title: "No Matches Yet",
          description: "Start swiping on artwork to find your perfect matches!",
          actionText: "Discover Artwork",
          actionLink: "/discover"
        }
    }
  }

  const emptyState = getEmptyState()
  const Icon = emptyState.icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="text-center py-12 px-4"
    >
      <div className="max-w-md mx-auto">
        {/* Animated Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", bounce: 0.4 }}
          className="mx-auto w-24 h-24 bg-gradient-to-br from-orange-100 to-pink-100 dark:from-orange-900 dark:to-pink-900 rounded-full flex items-center justify-center mb-6"
        >
          <Icon className="w-12 h-12 text-orange-600 dark:text-orange-400" />
        </motion.div>

        {/* Title */}
        <motion.h3
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-xl font-semibold text-gray-900 dark:text-white mb-2"
        >
          {emptyState.title}
        </motion.h3>

        {/* Description */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-gray-600 dark:text-gray-400 mb-8 leading-relaxed"
        >
          {emptyState.description}
        </motion.p>

        {/* Action Button */}
        {emptyState.actionLink !== "#" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Link
              to={emptyState.actionLink}
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-orange-600 to-pink-600 hover:from-orange-700 hover:to-pink-700 text-white font-medium rounded-lg transition-all duration-200 transform hover:scale-105"
            >
              <Sparkles className="w-5 h-5 mr-2" />
              {emptyState.actionText}
            </Link>
          </motion.div>
        )}

        {/* Tips */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-8 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg"
        >
          <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
            Tips to get more matches:
          </h4>
          <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
            <li>• Upload high-quality artwork images</li>
            <li>• Write compelling artwork descriptions</li>
            <li>• Be active and engage with the community</li>
            <li>• Use relevant tags for better discovery</li>
          </ul>
        </motion.div>
      </div>
    </motion.div>
  )
}

export default EmptyMatches