import React from 'react'
import { motion } from 'framer-motion'

interface TypingIndicatorProps {
  users: string[]
}

const TypingIndicator: React.FC<TypingIndicatorProps> = ({ users }) => {
  const getTypingText = () => {
    if (users.length === 0) return ''
    if (users.length === 1) return `${users[0]} is typing...`
    if (users.length === 2) return `${users[0]} and ${users[1]} are typing...`
    return `${users[0]} and ${users.length - 1} others are typing...`
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex items-end space-x-2"
    >
      <div className="w-8 h-8 flex-shrink-0" />

      <div className="flex items-center space-x-2 bg-gray-100 dark:bg-gray-700 px-4 py-2 rounded-2xl">
        <div className="flex space-x-1">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full"
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.5, 1, 0.5]
              }}
              transition={{
                duration: 1.4,
                repeat: Infinity,
                delay: i * 0.2
              }}
            />
          ))}
        </div>

        <span className="text-sm text-gray-500 dark:text-gray-400 ml-2">
          {getTypingText()}
        </span>
      </div>
    </motion.div>
  )
}

export default TypingIndicator