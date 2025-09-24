import { useState, useEffect, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import SwipeCard from './SwipeCard'
import SwipeLoadingCard from './SwipeLoadingCard'
import { Artwork } from '@/types'

interface SwipeStackProps {
  artworks: Artwork[]
  onSwipe: (artwork: Artwork, direction: 'left' | 'right' | 'up') => void
  onDoubleClick?: (artwork: Artwork) => void
  onLoadMore?: () => void
  isLoading?: boolean
  hasMore?: boolean
}

const SwipeStack: React.FC<SwipeStackProps> = ({
  artworks,
  onSwipe,
  onDoubleClick,
  onLoadMore,
  isLoading = false,
  hasMore = true
}) => {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [swipedCards, setSwipedCards] = useState<Set<string>>(new Set())

  // Preload next few cards for smooth experience
  const visibleCards = 3
  const cardsToShow = artworks.slice(currentIndex, currentIndex + visibleCards)

  // Auto-load more artworks when running low
  useEffect(() => {
    if (
      !isLoading &&
      hasMore &&
      onLoadMore &&
      artworks.length - currentIndex < 5
    ) {
      onLoadMore()
    }
  }, [currentIndex, artworks.length, isLoading, hasMore, onLoadMore])

  const handleSwipe = useCallback((direction: 'left' | 'right' | 'up') => {
    if (cardsToShow.length === 0) return

    const currentArtwork = cardsToShow[0]

    // Add to swiped cards set
    setSwipedCards(prev => new Set([...prev, currentArtwork._id]))

    // Call the parent swipe handler
    onSwipe(currentArtwork, direction)

    // Move to next card after animation
    setTimeout(() => {
      setCurrentIndex(prev => prev + 1)
    }, 300)
  }, [cardsToShow, onSwipe])

  const handleDoubleClick = useCallback(() => {
    if (cardsToShow.length === 0) return
    onDoubleClick?.(cardsToShow[0])
  }, [cardsToShow, onDoubleClick])

  // Reset stack when new artworks are loaded
  useEffect(() => {
    if (artworks.length > 0 && currentIndex >= artworks.length) {
      setCurrentIndex(0)
      setSwipedCards(new Set())
    }
  }, [artworks.length, currentIndex])

  if (artworks.length === 0 && !isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="text-6xl mb-4 float-animation">🎨</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">No more artworks</h2>
          <p className="text-gray-600 mb-4">Check back later for new discoveries!</p>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors"
          >
            Refresh
          </motion.button>
        </motion.div>
      </div>
    )
  }

  if (artworks.length === 0 && isLoading) {
    return (
      <div className="relative w-full h-full">
        <SwipeLoadingCard />
      </div>
    )
  }

  return (
    <div className="relative w-full h-full">
      {/* Card stack */}
      <div className="relative w-full h-full">
        <AnimatePresence mode="popLayout">
          {cardsToShow.map((artwork, index) => {
            const isTop = index === 0
            const zIndex = cardsToShow.length - index

            // Skip if card has been swiped
            if (swipedCards.has(artwork._id)) return null

            return (
              <SwipeCard
                key={artwork._id}
                artwork={artwork}
                onSwipe={isTop ? handleSwipe : () => {}}
                onDoubleClick={isTop ? handleDoubleClick : undefined}
                isTop={isTop}
                style={{
                  zIndex,
                  transform: `scale(${1 - index * 0.05}) translateY(${index * 8}px)`,
                  opacity: 1 - index * 0.2,
                }}
              />
            )
          })}
        </AnimatePresence>
      </div>

      {/* Loading indicator for bottom of stack */}
      {isLoading && cardsToShow.length > 0 && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-30">
          <div className="bg-white/80 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg">
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
              <span className="text-sm font-medium text-gray-700">Loading more...</span>
            </div>
          </div>
        </div>
      )}

      {/* Progress indicator */}
      {artworks.length > 0 && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-30">
          <div className="bg-white/80 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-sm font-medium text-gray-700">
                {Math.min(currentIndex + 1, artworks.length)} of {artworks.length}
                {hasMore && '+'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SwipeStack