import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { MoreHorizontal, Reply, Trash2, Copy, Heart } from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'

interface Message {
  _id: string
  sender: {
    _id: string
    firstName: string
    lastName: string
    profileImage?: string
  }
  content: string
  messageType: 'text' | 'image' | 'artwork_link'
  sentAt: string
  isRead: boolean
  replyTo?: {
    _id: string
    content: string
    sender: {
      firstName: string
      lastName: string
    }
  }
}

interface MessageBubbleProps {
  message: Message
  isOwn: boolean
  showAvatar: boolean
  onDelete: (messageId: string) => void
  onReply: (messageId: string) => void
}

const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isOwn,
  showAvatar,
  onDelete,
  onReply
}) => {
  const [showActions, setShowActions] = useState(false)
  const [showTimestamp, setShowTimestamp] = useState(false)

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(message.content)
    setShowActions(false)
  }

  const handleReply = () => {
    onReply(message._id)
    setShowActions(false)
  }

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this message?')) {
      onDelete(message._id)
    }
    setShowActions(false)
  }

  const renderMessageContent = () => {
    switch (message.messageType) {
      case 'image':
        return (
          <div className="max-w-sm">
            <img
              src={message.content}
              alt="Shared image"
              className="rounded-lg max-w-full h-auto cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => {
                // Open image in modal/lightbox
                console.log('Open image:', message.content)
              }}
            />
          </div>
        )
      case 'artwork_link':
        return (
          <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-3 bg-gray-50 dark:bg-gray-700">
            <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
              {message.content}
            </p>
            <span className="text-xs text-orange-600 dark:text-orange-400 font-medium">
              View Artwork →
            </span>
          </div>
        )
      default:
        return (
          <p className="whitespace-pre-wrap break-words">
            {message.content}
          </p>
        )
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'} group`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className={`flex items-end space-x-2 max-w-xs lg:max-w-md ${isOwn ? 'flex-row-reverse space-x-reverse' : ''}`}>
        {/* Avatar */}
        {!isOwn && (
          <div className="w-8 h-8 flex-shrink-0">
            {showAvatar && (
              <img
                src={message.sender.profileImage || '/default-avatar.png'}
                alt={`${message.sender.firstName} ${message.sender.lastName}`}
                className="w-8 h-8 rounded-full object-cover"
              />
            )}
          </div>
        )}

        {/* Message Content */}
        <div className={`relative ${isOwn ? 'order-1' : ''}`}>
          {/* Reply Preview */}
          {message.replyTo && (
            <div className={`mb-2 p-2 bg-gray-100 dark:bg-gray-700 rounded-lg border-l-2 ${
              isOwn ? 'border-orange-500' : 'border-blue-500'
            }`}>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">
                Replying to {message.replyTo.sender.firstName}
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 truncate">
                {message.replyTo.content}
              </p>
            </div>
          )}

          {/* Message Bubble */}
          <div
            className={`relative px-4 py-2 rounded-2xl cursor-pointer transition-colors ${
              isOwn
                ? 'bg-orange-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
            } ${showTimestamp ? 'mb-6' : ''}`}
            onClick={() => setShowTimestamp(!showTimestamp)}
          >
            {renderMessageContent()}

            {/* Message Status */}
            {isOwn && (
              <div className="flex items-center justify-end mt-1 space-x-1">
                <div className={`w-4 h-4 rounded-full flex items-center justify-center ${
                  message.isRead ? 'text-blue-300' : 'text-gray-300'
                }`}>
                  <div className="w-2 h-2 rounded-full bg-current" />
                  {message.isRead && <div className="w-2 h-2 rounded-full bg-current ml-0.5" />}
                </div>
              </div>
            )}
          </div>

          {/* Timestamp */}
          {showTimestamp && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className={`absolute top-full mt-1 px-2 py-1 text-xs text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 rounded shadow-sm border border-gray-200 dark:border-gray-600 ${
                isOwn ? 'right-0' : 'left-0'
              }`}
            >
              {format(new Date(message.sentAt), 'MMM d, h:mm a')}
            </motion.div>
          )}
        </div>

        {/* Actions */}
        {showActions && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className={`flex items-center space-x-1 ${isOwn ? 'order-2' : ''}`}
          >
            <button
              onClick={handleReply}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full transition-colors"
              title="Reply"
            >
              <Reply className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            </button>

            <button
              onClick={handleCopyMessage}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full transition-colors"
              title="Copy"
            >
              <Copy className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            </button>

            {message.messageType === 'text' && (
              <button
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full transition-colors"
                title="React"
              >
                <Heart className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              </button>
            )}

            {isOwn && (
              <button
                onClick={handleDelete}
                className="p-1 hover:bg-red-100 dark:hover:bg-red-900/20 rounded-full transition-colors"
                title="Delete"
              >
                <Trash2 className="w-4 h-4 text-red-500 dark:text-red-400" />
              </button>
            )}

            <button className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full transition-colors">
              <MoreHorizontal className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            </button>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}

export default MessageBubble