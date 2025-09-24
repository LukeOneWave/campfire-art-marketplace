import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Heart, Star, Sparkles, MessageCircle, X, Share } from 'lucide-react'
import { Link } from 'react-router-dom'
import Confetti from './Confetti'

interface MatchData {
  _id: string
  partner: {
    _id: string
    firstName: string
    lastName: string
    profileImage?: string
    bio?: string
  }
  artwork: {
    _id: string
    title: string
    images: string[]
    price: number
  }
  userRole: 'buyer' | 'artist'
  mutualMatch: boolean
  conversation?: {
    _id: string
  }
}

interface MatchCelebrationProps {
  match: MatchData | null
  isVisible: boolean
  onClose: () => void
  onSendMessage?: (conversationId: string) => void
}

const MatchCelebration: React.FC<MatchCelebrationProps> = ({
  match,
  isVisible,
  onClose,
  onSendMessage
}) => {
  const [showConfetti, setShowConfetti] = useState(false)
  const [celebrationStep, setCelebrationStep] = useState(0)

  useEffect(() => {
    if (isVisible && match) {
      setShowConfetti(true)
      setCelebrationStep(0)

      // Animation sequence
      const timeout1 = setTimeout(() => setCelebrationStep(1), 500)
      const timeout2 = setTimeout(() => setCelebrationStep(2), 1500)
      const timeout3 = setTimeout(() => setShowConfetti(false), 5000)

      return () => {
        clearTimeout(timeout1)
        clearTimeout(timeout2)
        clearTimeout(timeout3)
      }
    }
  }, [isVisible, match])

  if (!match) return null

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'I found a match on Campfire!',
        text: `Just matched with ${match.partner.firstName} over their amazing artwork "${match.artwork.title}"!`,
        url: window.location.href
      })
    }
  }

  const handleSendMessage = () => {
    if (match.conversation && onSendMessage) {
      onSendMessage(match.conversation._id)
    }
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          {/* Confetti */}
          {showConfetti && <Confetti />}

          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={onClose}
          >
            {/* Modal */}
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: 'spring', duration: 0.5 }}
              className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="relative bg-gradient-to-br from-pink-500 via-purple-500 to-orange-500 p-6 text-white">
                <button
                  onClick={onClose}
                  className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: 'spring', bounce: 0.6 }}
                    className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4"
                  >
                    <Heart className="w-8 h-8 fill-current" />
                  </motion.div>

                  <motion.h2
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="text-2xl font-bold mb-2"
                  >
                    It's a Match! 🎉
                  </motion.h2>

                  <motion.p
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="text-white/90"
                  >
                    {match.mutualMatch
                      ? "You both liked each other!"
                      : match.userRole === 'buyer'
                      ? `You loved "${match.artwork.title}"!`
                      : `${match.partner.firstName} loves your artwork!`
                    }
                  </motion.p>
                </div>
              </div>

              {/* Content */}
              <div className="p-6">
                {/* Match Preview */}
                <motion.div
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="flex items-center space-x-4 mb-6"
                >
                  {/* Partner Avatar */}
                  <div className="relative">
                    <img
                      src={match.partner.profileImage || '/default-avatar.png'}
                      alt={`${match.partner.firstName} ${match.partner.lastName}`}
                      className="w-16 h-16 rounded-full object-cover border-4 border-pink-200 dark:border-pink-600"
                    />
                    {match.mutualMatch && (
                      <div className="absolute -top-1 -right-1 bg-pink-500 rounded-full p-1">
                        <Star className="w-4 h-4 text-white fill-current" />
                      </div>
                    )}
                  </div>

                  {/* Match Icon */}
                  <motion.div
                    animate={{ rotate: [0, 15, -15, 0] }}
                    transition={{ delay: 1, duration: 1, repeat: 3 }}
                    className="flex-shrink-0"
                  >
                    <Heart className="w-6 h-6 text-pink-500 fill-current" />
                  </motion.div>

                  {/* Artwork */}
                  <div className="relative">
                    <img
                      src={match.artwork.images[0]}
                      alt={match.artwork.title}
                      className="w-16 h-16 rounded-lg object-cover border-4 border-orange-200 dark:border-orange-600"
                    />
                    <div className="absolute -top-1 -right-1 bg-orange-500 rounded-full p-1">
                      <Sparkles className="w-4 h-4 text-white fill-current" />
                    </div>
                  </div>
                </motion.div>

                {/* Partner Info */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="text-center mb-6"
                >
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">
                    {match.partner.firstName} {match.partner.lastName}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                    {match.userRole === 'buyer' ? 'Artist' : 'Art Lover'}
                  </p>
                  {match.partner.bio && (
                    <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-2">
                      {match.partner.bio}
                    </p>
                  )}
                </motion.div>

                {/* Artwork Info */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.7 }}
                  className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-6"
                >
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    "{match.artwork.title}"
                  </h4>
                  <div className="flex items-center justify-between">
                    <span className="text-orange-600 dark:text-orange-400 font-semibold">
                      ${match.artwork.price.toLocaleString()}
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      {match.userRole === 'buyer' ? 'You loved this piece' : 'They loved your work'}
                    </span>
                  </div>
                </motion.div>

                {/* Actions */}
                <motion.div
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.8 }}
                  className="space-y-3"
                >
                  {/* Primary Action */}
                  {match.conversation ? (
                    <button
                      onClick={handleSendMessage}
                      className="w-full bg-gradient-to-r from-orange-600 to-pink-600 hover:from-orange-700 hover:to-pink-700 text-white py-3 px-6 rounded-lg font-semibold flex items-center justify-center space-x-2 transition-all duration-200 transform hover:scale-105"
                    >
                      <MessageCircle className="w-5 h-5" />
                      <span>Start Chatting</span>
                    </button>
                  ) : (
                    <div className="text-center">
                      <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                        Waiting for {match.partner.firstName} to accept the match...
                      </p>
                      <div className="w-full bg-gray-100 dark:bg-gray-700 py-3 px-6 rounded-lg text-gray-500 dark:text-gray-400 text-center">
                        Match Pending
                      </div>
                    </div>
                  )}

                  {/* Secondary Actions */}
                  <div className="flex space-x-3">
                    <Link
                      to="/matches"
                      className="flex-1 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 py-2 px-4 rounded-lg font-medium text-center transition-colors"
                    >
                      View All Matches
                    </Link>

                    <button
                      onClick={handleShare}
                      className="flex-1 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
                    >
                      <Share className="w-4 h-4" />
                      <span>Share</span>
                    </button>
                  </div>
                </motion.div>

                {/* Fun Stats */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1 }}
                  className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600 text-center"
                >
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {match.mutualMatch ? (
                      "🎨 The art brought you together! 🎨"
                    ) : (
                      "💫 Great taste in art! 💫"
                    )}
                  </p>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export default MatchCelebration