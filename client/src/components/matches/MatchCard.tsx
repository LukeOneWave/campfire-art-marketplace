import React from 'react'
import { motion } from 'framer-motion'
import { Heart, MessageCircle, X, Clock, Star, MapPin, Calendar, DollarSign } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Match } from '../../pages/MatchesPage'
import { formatDistanceToNow } from 'date-fns'

interface MatchCardProps {
  match: Match
  onAccept: (matchId: string) => Promise<void>
  onReject: (matchId: string) => Promise<void>
  onUnmatch: (matchId: string, reason?: string) => Promise<void>
}

const MatchCard: React.FC<MatchCardProps> = ({ match, onAccept, onReject, onUnmatch }) => {
  const handleAccept = async () => {
    await onAccept(match._id)
  }

  const handleReject = async () => {
    await onReject(match._id)
  }

  const handleUnmatch = async () => {
    await onUnmatch(match._id)
  }

  const getStatusBadge = () => {
    switch (match.status) {
      case 'pending':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </span>
        )
      case 'active':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
            <Heart className="w-3 h-3 mr-1" />
            Active
          </span>
        )
      default:
        return null
    }
  }

  const getRoleBadge = () => {
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        match.userRole === 'buyer'
          ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
          : 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
      }`}>
        {match.userRole === 'buyer' ? 'You liked' : 'They liked your art'}
      </span>
    )
  }

  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <img
                src={match.partner.profileImage || '/default-avatar.png'}
                alt={`${match.partner.firstName} ${match.partner.lastName}`}
                className="w-12 h-12 rounded-full object-cover"
              />
              {match.mutualMatch && (
                <div className="absolute -top-1 -right-1 bg-pink-500 rounded-full p-1">
                  <Star className="w-3 h-3 text-white fill-current" />
                </div>
              )}
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {match.partner.firstName} {match.partner.lastName}
              </h3>
              <div className="flex items-center space-x-2 mt-1">
                {getStatusBadge()}
                {getRoleBadge()}
              </div>
            </div>
          </div>

          {match.unreadCount && match.unreadCount > 0 && (
            <div className="bg-red-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">
              {match.unreadCount}
            </div>
          )}
        </div>
      </div>

      {/* Artwork */}
      <div className="relative">
        <img
          src={match.artwork.images[0]}
          alt={match.artwork.title}
          className="w-full h-48 object-cover"
        />
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
          <h4 className="text-white font-semibold text-lg">{match.artwork.title}</h4>
          <div className="flex items-center text-white/90 text-sm mt-1">
            <DollarSign className="w-4 h-4 mr-1" />
            ${match.artwork.price.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Match Info */}
      <div className="p-4">
        <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 mb-3">
          <span className="flex items-center">
            <Calendar className="w-4 h-4 mr-1" />
            Matched {formatDistanceToNow(new Date(match.matchedAt))} ago
          </span>
          {match.lastActivity && (
            <span>
              Active {formatDistanceToNow(new Date(match.lastActivity))} ago
            </span>
          )}
        </div>

        {match.partner.bio && (
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-4 line-clamp-2">
            {match.partner.bio}
          </p>
        )}

        {/* Last Message Preview */}
        {match.conversation?.lastMessage && (
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 mb-4">
            <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2">
              {match.conversation.lastMessage.content}
            </p>
            <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {formatDistanceToNow(new Date(match.conversation.lastMessage.sentAt))} ago
            </span>
          </div>
        )}

        {/* Actions */}
        <div className="flex space-x-2">
          {match.status === 'pending' && match.userRole === 'artist' ? (
            // Artist can accept/reject pending matches
            <>
              <button
                onClick={handleAccept}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center"
              >
                <Heart className="w-4 h-4 mr-2" />
                Accept
              </button>
              <button
                onClick={handleReject}
                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center"
              >
                <X className="w-4 h-4 mr-2" />
                Decline
              </button>
            </>
          ) : match.status === 'active' ? (
            // Active matches - can message or unmatch
            <>
              <Link
                to={`/messages/${match.conversation?._id}`}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center"
              >
                <MessageCircle className="w-4 h-4 mr-2" />
                Message
              </Link>
              <button
                onClick={handleUnmatch}
                className="bg-gray-600 hover:bg-gray-700 text-white py-2 px-3 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </>
          ) : (
            // Pending matches from buyer's side - just show status
            <div className="w-full text-center py-2 text-gray-500 dark:text-gray-400">
              Waiting for {match.partner.firstName} to respond...
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default MatchCard