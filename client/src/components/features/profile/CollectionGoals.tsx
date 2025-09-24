import React from 'react'
import { motion } from 'framer-motion'
import { Target, Edit, Plus, CheckCircle2, Circle } from 'lucide-react'

interface CollectionGoalsProps {
  collectionGoals: string[]
  isOwner: boolean
}

const CollectionGoals: React.FC<CollectionGoalsProps> = ({
  collectionGoals,
  isOwner
}) => {
  const handleEditGoals = () => {
    // In a real app, this would open an edit modal or navigate to edit page
    console.log('Edit collection goals')
  }

  const handleAddGoal = () => {
    // In a real app, this would open a modal to add a new goal
    console.log('Add new collection goal')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-sm border p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Target className="w-6 h-6 text-orange-600" />
          <h2 className="text-xl font-semibold">Collection Goals</h2>
        </div>
        {isOwner && (
          <div className="flex items-center space-x-2">
            <button
              onClick={handleAddGoal}
              className="flex items-center space-x-2 text-orange-600 hover:text-orange-700 font-medium"
            >
              <Plus className="w-4 h-4" />
              <span>Add Goal</span>
            </button>
            <button
              onClick={handleEditGoals}
              className="p-1 text-gray-400 hover:text-gray-600 rounded"
            >
              <Edit className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {collectionGoals.length === 0 ? (
        <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-lg">
          <Target className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="font-medium text-gray-900 mb-2">
            {isOwner ? 'Set Your Collection Goals' : 'No Collection Goals Set'}
          </h3>
          <p className="text-gray-600 mb-4">
            {isOwner
              ? 'Define what you want to achieve with your art collection'
              : 'This collector hasn\'t shared their collection goals yet'
            }
          </p>
          {isOwner && (
            <button
              onClick={handleAddGoal}
              className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors"
            >
              Add Your First Goal
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {collectionGoals.map((goal, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
            >
              {/* Goal Status Icon - For now, we'll use a simple circle */}
              <div className="mt-1">
                <Circle className="w-5 h-5 text-orange-600" />
              </div>

              {/* Goal Content */}
              <div className="flex-1">
                <p className="text-gray-900 font-medium">{goal}</p>
                {/* Progress indicator could go here in the future */}
              </div>

              {/* Action buttons for owner */}
              {isOwner && (
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="p-1 text-gray-400 hover:text-gray-600 rounded">
                    <Edit className="w-4 h-4" />
                  </button>
                </div>
              )}
            </motion.div>
          ))}

          {/* Goal Categories or Suggestions */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <h3 className="font-medium text-gray-900 mb-3">Popular Collection Goals</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                'Build a diverse contemporary collection',
                'Focus on emerging local artists',
                'Collect works under $5,000',
                'Support women artists',
                'Build a photography collection',
                'Invest in blue-chip artworks'
              ].map((suggestion, index) => (
                <div
                  key={index}
                  className="p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-800"
                >
                  {suggestion}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}

export default CollectionGoals