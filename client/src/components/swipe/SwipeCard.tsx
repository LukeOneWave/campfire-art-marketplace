import { forwardRef, useState } from 'react'
import { motion, PanInfo, useTransform, useMotionValue } from 'framer-motion'
import { Heart, X, Star, MapPin, Palette } from 'lucide-react'
import { Artwork, User } from '@/types'

interface SwipeCardProps {
  artwork: Artwork
  onSwipe: (direction: 'left' | 'right' | 'up') => void
  onDoubleClick?: () => void
  isTop?: boolean
  style?: React.CSSProperties
}

const SwipeCard = forwardRef<HTMLDivElement, SwipeCardProps>(
  ({ artwork, onSwipe, onDoubleClick, isTop = true, style }, ref) => {
    const [isDragging, setIsDragging] = useState(false)
    const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | 'up' | null>(null)

    // Motion values for smooth animations
    const x = useMotionValue(0)
    const y = useMotionValue(0)
    const rotate = useTransform(x, [-300, 0, 300], [-20, 0, 20])
    const opacity = useTransform([x, y], ([xVal, yVal]: [number, number]) => {
      const distance = Math.sqrt(xVal * xVal + yVal * yVal)
      return Math.max(0.3, 1 - distance / 300)
    })

    // Transform artwork data to ensure artist is populated
    const artist = typeof artwork.artist === 'object' ? artwork.artist : null
    const artistName = artist ? `${artist.firstName} ${artist.lastName}` : 'Unknown Artist'
    const artistLocation = artist?.location ? `${artist.location.city}, ${artist.location.country}` : ''

    const handleDragStart = () => {
      setIsDragging(true)
    }

    const handleDrag = (event: any, info: PanInfo) => {
      const threshold = 100
      const verticalThreshold = 120

      // Determine swipe direction based on drag offset
      if (Math.abs(info.offset.y) > verticalThreshold && info.offset.y < 0) {
        setSwipeDirection('up')
      } else if (Math.abs(info.offset.x) > threshold) {
        setSwipeDirection(info.offset.x > 0 ? 'right' : 'left')
      } else {
        setSwipeDirection(null)
      }
    }

    const handleDragEnd = (event: any, info: PanInfo) => {
      setIsDragging(false)
      const swipeThreshold = 150
      const verticalThreshold = 120
      const velocityThreshold = 500

      // Check for swipe up (Super Like)
      if (info.offset.y < -verticalThreshold || info.velocity.y < -velocityThreshold) {
        onSwipe('up')
      }
      // Check for horizontal swipes
      else if (Math.abs(info.offset.x) > swipeThreshold || Math.abs(info.velocity.x) > velocityThreshold) {
        onSwipe(info.offset.x > 0 ? 'right' : 'left')
      } else {
        // Reset position if swipe wasn't strong enough
        setSwipeDirection(null)
      }
    }

    const getSwipeIndicatorColor = () => {
      switch (swipeDirection) {
        case 'right': return 'border-green-500 text-green-500'
        case 'left': return 'border-red-500 text-red-500'
        case 'up': return 'border-blue-500 text-blue-500'
        default: return ''
      }
    }

    const getSwipeIndicatorText = () => {
      switch (swipeDirection) {
        case 'right': return 'LIKE'
        case 'left': return 'PASS'
        case 'up': return 'SUPER LIKE'
        default: return ''
      }
    }

    const getSwipeIndicatorClass = () => {
      switch (swipeDirection) {
        case 'right': return 'like-indicator'
        case 'left': return 'pass-indicator'
        case 'up': return 'super-like-indicator'
        default: return ''
      }
    }

    const getSwipeIndicatorIcon = () => {
      switch (swipeDirection) {
        case 'right': return <Heart className="w-8 h-8" />
        case 'left': return <X className="w-8 h-8" />
        case 'up': return <Star className="w-8 h-8" />
        default: return null
      }
    }

    return (
      <motion.div
        ref={ref}
        className={`absolute inset-0 bg-white rounded-2xl shadow-xl overflow-hidden cursor-grab active:cursor-grabbing ${!isTop ? 'pointer-events-none' : ''}`}
        style={{
          ...style,
          x,
          y,
          rotate,
          opacity: isTop ? opacity : 1,
          scale: isTop ? 1 : 0.95,
          zIndex: isTop ? 20 : 10,
        }}
        drag={isTop}
        dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
        dragElastic={0.2}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        onDoubleClick={onDoubleClick}
        whileDrag={{ scale: 1.05 }}
        animate={{
          scale: isTop ? 1 : 0.95,
          y: isTop ? 0 : 10,
        }}
        transition={{
          type: "spring",
          stiffness: 300,
          damping: 30,
        }}
      >
        {/* Main artwork image */}
        <div className="relative w-full h-full">
          <img
            src={artwork.images[0]}
            alt={artwork.title}
            className="w-full h-full object-cover"
            draggable={false}
            loading="lazy"
          />

          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />

          {/* Top info bar */}
          <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start">
            <div className="bg-black/50 backdrop-blur-sm rounded-full px-3 py-1">
              <span className="text-white text-sm font-medium">{artwork.category}</span>
            </div>
            <div className="bg-black/50 backdrop-blur-sm rounded-full px-3 py-1">
              <span className="text-white text-sm font-bold">${artwork.price.toLocaleString()}</span>
            </div>
          </div>

          {/* Artwork details overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
            <div className="mb-2">
              <h2 className="text-2xl font-bold mb-1">{artwork.title}</h2>
              <p className="text-lg opacity-90 mb-1">by {artistName}</p>
              {artistLocation && (
                <div className="flex items-center text-sm opacity-80 mb-2">
                  <MapPin className="w-4 h-4 mr-1" />
                  {artistLocation}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center text-sm opacity-80">
                <Palette className="w-4 h-4 mr-1" />
                {artwork.medium}
                {artwork.yearCreated && <span className="ml-2">• {artwork.yearCreated}</span>}
              </div>
              <div className="text-sm opacity-80">
                {artwork.views} views • {artwork.likes?.length || 0} likes
              </div>
            </div>
          </div>

          {/* Swipe direction indicator */}
          {swipeDirection && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm`}
            >
              <div className={`${getSwipeIndicatorClass()} flex items-center space-x-3`}>
                {getSwipeIndicatorIcon()}
                <span className="text-2xl font-bold">{getSwipeIndicatorText()}</span>
              </div>
            </motion.div>
          )}

          {/* Drag state overlay */}
          {isDragging && !swipeDirection && (
            <div className="absolute inset-0 bg-black/10" />
          )}
        </div>
      </motion.div>
    )
  }
)

SwipeCard.displayName = 'SwipeCard'

export default SwipeCard