import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Heart, MessageCircle, X, Clock, Filter, Search, Users, Star } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { api } from '../utils/api'
import { toast } from 'react-hot-toast'
import MatchCard from '../components/matches/MatchCard'
import MatchFilterTabs from '../components/matches/MatchFilterTabs'
import EmptyMatches from '../components/matches/EmptyMatches'
import LoadingSpinner from '../components/ui/LoadingSpinner'

export interface Match {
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
  status: 'pending' | 'active' | 'rejected' | 'expired'
  matchedAt: string
  lastActivity: string
  mutualMatch: boolean
  matchType: 'buyer_interest' | 'mutual_match'
  userRole: 'buyer' | 'artist'
  conversation?: {
    _id: string
    lastMessage?: {
      content: string
      messageType: string
      sentAt: string
      isRead: boolean
    }
  }
  unreadCount?: number
}

type FilterType = 'all' | 'recent' | 'unread'
type StatusFilter = 'all' | 'pending' | 'active' | 'expired'

const MatchesPage: React.FC = () => {
  const { user } = useAuth()
  const [matches, setMatches] = useState<Match[]>([])
  const [filteredMatches, setFilteredMatches] = useState<Match[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterType>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    active: 0,
    mutualMatches: 0
  })
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  useEffect(() => {
    fetchMatches()
    fetchStats()
  }, [filter, statusFilter])

  useEffect(() => {
    filterMatches()
  }, [matches, searchQuery])

  const fetchMatches = async (pageNum: number = 1) => {
    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: '20'
      })

      if (filter !== 'all') {
        params.append('filter', filter)
      }

      if (statusFilter !== 'all') {
        params.append('status', statusFilter)
      }

      const response = await api.get(`/matches?${params}`)

      if (pageNum === 1) {
        setMatches(response.data.data)
      } else {
        setMatches(prev => [...prev, ...response.data.data])
      }

      setHasMore(response.data.pagination.hasMore)
      setPage(pageNum)
      setLoading(false)
    } catch (error: any) {
      console.error('Failed to fetch matches:', error)
      toast.error('Failed to load matches')
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await api.get('/matches/stats/overview')
      setStats(response.data.data)
    } catch (error) {
      console.error('Failed to fetch match stats:', error)
    }
  }

  const filterMatches = () => {
    let filtered = matches

    if (searchQuery) {
      filtered = filtered.filter(match =>
        match.partner.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        match.partner.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        match.artwork.title.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredMatches(filtered)
  }

  const handleAcceptMatch = async (matchId: string) => {
    try {
      await api.patch(`/matches/${matchId}`, { action: 'accept' })

      setMatches(prev => prev.map(match =>
        match._id === matchId
          ? { ...match, status: 'active', mutualMatch: true }
          : match
      ))

      toast.success('Match accepted! You can now chat.')
      fetchStats()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to accept match')
    }
  }

  const handleRejectMatch = async (matchId: string) => {
    try {
      await api.patch(`/matches/${matchId}`, { action: 'reject' })

      setMatches(prev => prev.filter(match => match._id !== matchId))

      toast.success('Match declined')
      fetchStats()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to reject match')
    }
  }

  const handleUnmatch = async (matchId: string, reason?: string) => {
    if (!confirm('Are you sure you want to unmatch? This action cannot be undone.')) {
      return
    }

    try {
      await api.delete(`/matches/${matchId}`, {
        data: { reason: reason || 'unmatch' }
      })

      setMatches(prev => prev.filter(match => match._id !== matchId))

      toast.success('User unmatched')
      fetchStats()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to unmatch')
    }
  }

  const loadMoreMatches = () => {
    if (!loading && hasMore) {
      fetchMatches(page + 1)
    }
  }

  const getPendingMatches = () => matches.filter(m => m.status === 'pending')
  const getActiveMatches = () => matches.filter(m => m.status === 'active')

  if (loading && page === 1) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto py-6 px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Your Matches
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Connect with artists and buyers who love your work
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Total Matches
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.total}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
            <div className="flex items-center">
              <Clock className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Pending
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.pending}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
            <div className="flex items-center">
              <Heart className="h-8 w-8 text-green-600 dark:text-green-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Active
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.active}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm">
            <div className="flex items-center">
              <Star className="h-8 w-8 text-purple-600 dark:text-purple-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Mutual
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.mutualMatches}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search matches..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>

            {/* Filter Tabs */}
            <MatchFilterTabs
              filter={filter}
              onFilterChange={setFilter}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
            />
          </div>
        </div>

        {/* Pending Matches Section */}
        {getPendingMatches().length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <Clock className="h-5 w-5 mr-2 text-yellow-500" />
              Pending Approval ({getPendingMatches().length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AnimatePresence>
                {getPendingMatches().map((match) => (
                  <motion.div
                    key={match._id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                  >
                    <MatchCard
                      match={match}
                      onAccept={handleAcceptMatch}
                      onReject={handleRejectMatch}
                      onUnmatch={handleUnmatch}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Active Matches Section */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
            <Heart className="h-5 w-5 mr-2 text-green-500" />
            Active Matches ({getActiveMatches().length})
          </h2>

          {filteredMatches.filter(m => m.status === 'active').length === 0 ? (
            <EmptyMatches filter={filter} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <AnimatePresence>
                {filteredMatches
                  .filter(match => match.status === 'active')
                  .map((match) => (
                    <motion.div
                      key={match._id}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <MatchCard
                        match={match}
                        onAccept={handleAcceptMatch}
                        onReject={handleRejectMatch}
                        onUnmatch={handleUnmatch}
                      />
                    </motion.div>
                  ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Load More */}
        {hasMore && !loading && (
          <div className="text-center py-6">
            <button
              onClick={loadMoreMatches}
              className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors"
            >
              Load More Matches
            </button>
          </div>
        )}

        {loading && page > 1 && (
          <div className="text-center py-6">
            <LoadingSpinner />
          </div>
        )}
      </div>
    </div>
  )
}

export default MatchesPage