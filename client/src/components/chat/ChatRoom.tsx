import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, MoreVertical, Phone, Video, Info } from 'lucide-react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { api } from '../../utils/api'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'
import TypingIndicator from './TypingIndicator'
import LoadingSpinner from '../ui/LoadingSpinner'
import { toast } from 'react-hot-toast'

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

interface Conversation {
  _id: string
  participants: Array<{
    _id: string
    firstName: string
    lastName: string
    profileImage?: string
  }>
  artwork: {
    _id: string
    title: string
    images: string[]
  }
  isActive: boolean
}

const ChatRoom: React.FC = () => {
  const { conversationId } = useParams<{ conversationId: string }>()
  const { user } = useAuth()
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [partner, setPartner] = useState<any>(null)
  const [typingUsers, setTypingUsers] = useState<string[]>([])
  const [page, setPage] = useState(1)
  const [hasMoreMessages, setHasMoreMessages] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (conversationId) {
      fetchConversation()
      fetchMessages()
    }
  }, [conversationId])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const fetchConversation = async () => {
    try {
      // For now, we'll get conversation info from messages endpoint
      // In a real app, you might have a separate conversations endpoint
      setLoading(false)
    } catch (error: any) {
      console.error('Failed to fetch conversation:', error)
      toast.error('Failed to load conversation')
      setLoading(false)
    }
  }

  const fetchMessages = async (pageNum: number = 1) => {
    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: '50'
      })

      const response = await api.get(`/messages/${conversationId}?${params}`)
      const newMessages = response.data.data

      if (pageNum === 1) {
        setMessages(newMessages)
        // Set partner from first message if not set
        if (newMessages.length > 0 && !partner) {
          const firstMessage = newMessages[0]
          const messagePartner = firstMessage.sender._id === user?._id
            ? newMessages.find(m => m.sender._id !== user?._id)?.sender
            : firstMessage.sender
          setPartner(messagePartner)
        }
      } else {
        setMessages(prev => [...newMessages, ...prev])
      }

      setHasMoreMessages(response.data.pagination.hasMore)
      setPage(pageNum)
      setLoading(false)
    } catch (error: any) {
      console.error('Failed to fetch messages:', error)
      toast.error('Failed to load messages')
      setLoading(false)
    }
  }

  const sendMessage = async (content: string, messageType: 'text' | 'image' = 'text', replyTo?: string) => {
    if (!content.trim()) return

    setSending(true)
    try {
      const response = await api.post(`/messages/${conversationId}`, {
        content,
        messageType,
        replyTo
      })

      const newMessage = response.data.data
      setMessages(prev => [...prev, newMessage])

    } catch (error: any) {
      console.error('Failed to send message:', error)
      toast.error('Failed to send message')
    } finally {
      setSending(false)
    }
  }

  const handleDeleteMessage = async (messageId: string) => {
    try {
      await api.delete(`/messages/${messageId}`)
      setMessages(prev => prev.filter(m => m._id !== messageId))
      toast.success('Message deleted')
    } catch (error: any) {
      toast.error('Failed to delete message')
    }
  }

  const loadMoreMessages = async () => {
    if (hasMoreMessages && !loading) {
      await fetchMessages(page + 1)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop } = e.currentTarget
    if (scrollTop === 0 && hasMoreMessages && !loading) {
      loadMoreMessages()
    }
  }

  if (loading && page === 1) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-gray-900 h-screen">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Link
            to="/matches"
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors lg:hidden"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </Link>

          {partner && (
            <>
              <img
                src={partner.profileImage || '/default-avatar.png'}
                alt={`${partner.firstName} ${partner.lastName}`}
                className="w-10 h-10 rounded-full object-cover"
              />
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  {partner.firstName} {partner.lastName}
                </h2>
                <p className="text-sm text-green-500">Online</p>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
            <Phone className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
          <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
            <Video className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
          <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
            <Info className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
          <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors">
            <MoreVertical className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
        style={{ scrollBehavior: 'smooth' }}
      >
        {loading && page > 1 && (
          <div className="flex justify-center py-4">
            <LoadingSpinner />
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((message, index) => {
            const showAvatar = index === messages.length - 1 ||
              messages[index + 1]?.sender._id !== message.sender._id

            return (
              <MessageBubble
                key={message._id}
                message={message}
                isOwn={message.sender._id === user?._id}
                showAvatar={showAvatar}
                onDelete={handleDeleteMessage}
                onReply={(messageId) => {
                  // Handle reply logic here
                  console.log('Reply to:', messageId)
                }}
              />
            )
          })}
        </AnimatePresence>

        {/* Typing Indicator */}
        {typingUsers.length > 0 && (
          <TypingIndicator users={typingUsers} />
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <MessageInput
        onSendMessage={sendMessage}
        disabled={sending}
        placeholder={`Message ${partner?.firstName || 'your match'}...`}
      />
    </div>
  )
}

export default ChatRoom