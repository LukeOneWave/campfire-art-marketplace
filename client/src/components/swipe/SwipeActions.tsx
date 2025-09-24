import React from 'react'
import { motion } from 'framer-motion'
import { X, Heart, Star, Info, RotateCcw, Zap } from 'lucide-react'

interface SwipeActionsProps {
  onPass: () => void
  onLike: () => void
  onSuperLike: () => void
  onInfo?: () => void
  onRewind?: () => void
  onBoost?: () => void
  disabled?: boolean
  loading?: boolean
}

const SwipeActions: React.FC<SwipeActionsProps> = ({
  onPass,
  onLike,
  onSuperLike,
  onInfo,
  onRewind,
  onBoost,
  disabled = false,
  loading = false
}) => {
  const buttonVariants = {
    rest: { scale: 1 },
    hover: { scale: 1.1 },
    tap: { scale: 0.95 }
  }

  const ActionButton: React.FC<{
    onClick: () => void
    icon: React.ReactNode
    className: string
    size?: 'sm' | 'md' | 'lg'
    disabled?: boolean
  }> = ({ onClick, icon, className, size = 'md', disabled: buttonDisabled = false }) => {
    const isDisabled = disabled || loading || buttonDisabled

    const sizeClasses = {
      sm: 'w-10 h-10',
      md: 'w-12 h-12',
      lg: 'w-16 h-16'
    }

    return (
      <motion.button
        variants={buttonVariants}
        initial="rest"
        whileHover={isDisabled ? "rest" : "hover"}
        whileTap={isDisabled ? "rest" : "tap"}
        onClick={onClick}
        disabled={isDisabled}
        className={`
          ${sizeClasses[size]}
          ${className}
          rounded-full
          flex items-center justify-center
          transition-all duration-200
          shadow-lg
          border-2 border-white/20
          backdrop-blur-sm
          ${isDisabled
            ? 'opacity-50 cursor-not-allowed'
            : 'hover:shadow-xl active:shadow-md'
          }
        `}
      >
        {loading ? (
          <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
        ) : (
          icon
        )}
      </motion.button>
    )
  }

  return (
    <div className="flex justify-center items-center space-x-4 px-6 py-4">
      {/* Optional Rewind Button */}
      {onRewind && (
        <ActionButton
          onClick={onRewind}
          icon={<RotateCcw className="w-5 h-5" />}
          className="bg-gray-500/80 hover:bg-gray-600/90 text-white"
          size="sm"
        />
      )}

      {/* Pass Button */}
      <ActionButton
        onClick={onPass}
        icon={<X className="w-6 h-6" />}
        className="bg-red-500/90 hover:bg-red-600 text-white action-button-pass"
        size="lg"
      />

      {/* Super Like Button */}
      <ActionButton
        onClick={onSuperLike}
        icon={<Star className="w-6 h-6" />}
        className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white action-button-super"
        size="md"
      />

      {/* Info Button (Optional) */}
      {onInfo && (
        <ActionButton
          onClick={onInfo}
          icon={<Info className="w-5 h-5" />}
          className="bg-gray-700/80 hover:bg-gray-800 text-white"
          size="sm"
        />
      )}

      {/* Like Button */}
      <ActionButton
        onClick={onLike}
        icon={<Heart className="w-6 h-6" />}
        className="bg-green-500/90 hover:bg-green-600 text-white action-button-like"
        size="lg"
      />

      {/* Optional Boost Button */}
      {onBoost && (
        <ActionButton
          onClick={onBoost}
          icon={<Zap className="w-5 h-5" />}
          className="bg-yellow-500/80 hover:bg-yellow-600 text-white"
          size="sm"
        />
      )}
    </div>
  )
}

export default SwipeActions