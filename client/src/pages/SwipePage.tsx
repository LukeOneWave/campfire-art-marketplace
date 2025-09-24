import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'react-hot-toast'
import { Settings, Filter, TrendingUp } from 'lucide-react'
import SwipeStack from '@/components/swipe/SwipeStack'
import SwipeActions from '@/components/swipe/SwipeActions'
import { artworkAPI, swipeAPI, ArtworkFilters } from '@/services/api'
import { Artwork } from '@/types'
import { useAuthStore } from '@/hooks/useAuthStore'

interface SwipeStats {
  todaySwipes: number
  totalMatches: number
  superLikesLeft: number
}

const SwipePage = () => {
  const { user } = useAuthStore()
  const [artworks, setArtworks] = useState<Artwork[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [filters, setFilters] = useState<ArtworkFilters>({})
  const [stats, setStats] = useState<SwipeStats>({
    todaySwipes: 0,
    totalMatches: 0,
    superLikesLeft: 5
  })
  const [isSwipeProcessing, setIsSwipeProcessing] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [undoAvailable, setUndoAvailable] = useState(false)

  // Load initial artworks
  const loadArtworks = useCallback(async (page: number = 1, reset: boolean = false) => {
    if (isLoading && !reset) return

    try {
      setIsLoading(true)

      const response = await artworkAPI.getSwipeArtworks(
        page,
        20,
        {
          ...filters,
          excludeSwipedBy: user?._id
        }
      )

      if (reset) {
        setArtworks(response.data)
        setCurrentPage(2)
      } else {
        setArtworks(prev => [...prev, ...response.data])
        setCurrentPage(page + 1)
      }

      setHasMore(response.hasMore)
    } catch (error: any) {
      console.error('Failed to load artworks:', error)
      toast.error('Failed to load artworks. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [filters, user?._id, isLoading])

  // Load swipe statistics
  const loadStats = useCallback(async () => {
    try {
      const swipeStats = await swipeAPI.getSwipeStats()
      setStats({
        todaySwipes: swipeStats.totalSwipes,
        totalMatches: swipeStats.matches,
        superLikesLeft: Math.max(0, 5 - (swipeStats.superLikes || 0))
      })
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }, [])

  // Initial load
  useEffect(() => {
    loadArtworks(1, true)
    loadStats()
  }, [filters])

  // Handle swipe action
  const handleSwipe = async (artwork: Artwork, direction: 'left' | 'right' | 'up') => {
    if (isSwipeProcessing) return

    try {
      setIsSwipeProcessing(true)

      // Map swipe directions to actions
      const actionMap = {
        left: 'pass',
        right: 'like',
        up: 'super_like'
      } as const

      const action = actionMap[direction]

      // Check if user has super likes left
      if (action === 'super_like' && stats.superLikesLeft <= 0) {
        toast.error('No Super Likes remaining today!')
        return
      }

      // Record the swipe
      await swipeAPI.recordSwipe({
        artworkId: artwork._id,
        action: action as 'like' | 'pass' | 'super_like'
      })

      // Update stats
      setStats(prev => ({
        ...prev,
        todaySwipes: prev.todaySwipes + 1,
        superLikesLeft: action === 'super_like' ? prev.superLikesLeft - 1 : prev.superLikesLeft
      }))

      // Show success messages
      const messages = {
        pass: 'Passed',
        like: 'Liked! 💚',
        super_like: 'Super Liked! ⭐'
      }

      toast.success(messages[action])
      setUndoAvailable(true)

      // Reset undo availability after 5 seconds
      setTimeout(() => setUndoAvailable(false), 5000)

    } catch (error: any) {
      console.error('Failed to record swipe:', error)
      toast.error('Failed to record swipe. Please try again.')
    } finally {
      setIsSwipeProcessing(false)
    }
  }

  // Handle artist profile view
  const handleViewProfile = (artwork: Artwork) => {
    if (typeof artwork.artist === 'object' && artwork.artist._id) {
      // Navigate to artist profile - would implement routing here
      console.log('View artist profile:', artwork.artist._id)
      toast.success(`Viewing ${artwork.artist.firstName}'s profile`)
    }
  }

  // Handle undo last swipe
  const handleUndo = async () => {
    if (!undoAvailable) return

    try {
      await swipeAPI.undoLastSwipe()

      // Reload artworks to show the undone card
      await loadArtworks(1, true)
      await loadStats()

      setUndoAvailable(false)
      toast.success('Swipe undone!')
    } catch (error: any) {
      console.error('Failed to undo swipe:', error)
      toast.error(error.response?.data?.message || 'Failed to undo swipe')
    }
  }

  // Load more artworks when running low
  const handleLoadMore = () => {
    if (hasMore && !isLoading) {
      loadArtworks(currentPage)
    }
  }

  // Handle filter changes
  const handleFiltersChange = (newFilters: ArtworkFilters) => {
    setFilters(newFilters)
    setShowFilters(false)
  }

  if (artworks.length === 0 && isLoading) {
    return (
      <div className="max-w-md mx-auto h-[calc(100vh-8rem)] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-lg text-gray-600">Finding amazing artworks for you...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto h-[calc(100vh-8rem)] flex flex-col bg-gray-50">
      {/* Header with stats and controls */}
      <div className="flex justify-between items-center p-4 bg-white shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="text-center">
            <div className="text-lg font-bold text-gray-800">{stats.todaySwipes}</div>
            <div className="text-xs text-gray-500">Today</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-blue-600">{stats.superLikesLeft}</div>
            <div className="text-xs text-gray-500">Super Likes</div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            <Filter className="w-5 h-5 text-gray-600" />
          </button>

          <button className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors">
            <TrendingUp className="w-5 h-5 text-gray-600" />
          </button>

          <button className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors">
            <Settings className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Filter panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-white border-b p-4 overflow-hidden"
          >
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-700">Category</label>
                <select
                  value={filters.category || ''}
                  onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value || undefined }))}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                >
                  <option value="">All Categories</option>
                  <option value="painting">Painting</option>
                  <option value="sculpture">Sculpture</option>
                  <option value="photography">Photography</option>
                  <option value="digital">Digital Art</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-gray-700">Min Price</label>
                  <input
                    type="number"
                    value={filters.priceMin || ''}
                    onChange={(e) => setFilters(prev => ({ ...prev, priceMin: Number(e.target.value) || undefined }))}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    placeholder="$0"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">Max Price</label>
                  <input
                    type="number"
                    value={filters.priceMax || ''}
                    onChange={(e) => setFilters(prev => ({ ...prev, priceMax: Number(e.target.value) || undefined }))}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    placeholder="$∞"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main swipe area */}
      <div className="flex-1 p-4 relative">
        <SwipeStack
          artworks={artworks}
          onSwipe={handleSwipe}
          onDoubleClick={handleViewProfile}
          onLoadMore={handleLoadMore}
          isLoading={isLoading}
          hasMore={hasMore}
        />
      </div>

      {/* Action buttons */}
      <div className="bg-white border-t">
        <SwipeActions
          onPass={() => {
            if (artworks.length > 0) {
              handleSwipe(artworks[0], 'left')
            }
          }}
          onLike={() => {
            if (artworks.length > 0) {
              handleSwipe(artworks[0], 'right')
            }
          }}
          onSuperLike={() => {
            if (artworks.length > 0) {
              handleSwipe(artworks[0], 'up')
            }
          }}
          onRewind={undoAvailable ? handleUndo : undefined}
          disabled={artworks.length === 0}
          loading={isSwipeProcessing}
        />
      </div>
    </div>
  )
}

export default SwipePage