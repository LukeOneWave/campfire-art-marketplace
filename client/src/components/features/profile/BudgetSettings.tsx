import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { DollarSign, Edit, TrendingUp, Info } from 'lucide-react'

interface BudgetSettingsProps {
  budgetRange: {
    min: number
    max: number
  }
  isOwner: boolean
}

const BudgetSettings: React.FC<BudgetSettingsProps> = ({
  budgetRange,
  isOwner
}) => {
  const [showTips, setShowTips] = useState(false)

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price)
  }

  const getBudgetCategory = (min: number, max: number) => {
    if (max <= 1000) return { category: 'Entry Level', color: 'text-green-600', bg: 'bg-green-100' }
    if (max <= 5000) return { category: 'Emerging Collector', color: 'text-blue-600', bg: 'bg-blue-100' }
    if (max <= 15000) return { category: 'Serious Collector', color: 'text-purple-600', bg: 'bg-purple-100' }
    return { category: 'Investment Collector', color: 'text-orange-600', bg: 'bg-orange-100' }
  }

  const budgetCategory = getBudgetCategory(budgetRange.min, budgetRange.max)

  const handleEditBudget = () => {
    // In a real app, this would open an edit modal
    console.log('Edit budget range')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-sm border p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <DollarSign className="w-5 h-5 text-orange-600" />
          <h3 className="font-medium text-gray-900">Budget Range</h3>
        </div>
        <div className="flex items-center space-x-2">
          {isOwner && (
            <>
              <button
                onClick={() => setShowTips(!showTips)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded"
              >
                <Info className="w-4 h-4" />
              </button>
              <button
                onClick={handleEditBudget}
                className="p-1 text-gray-400 hover:text-gray-600 rounded"
              >
                <Edit className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {/* Budget Range Display */}
        <div className="bg-gradient-to-r from-orange-50 to-yellow-50 border border-orange-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-center flex-1">
              <p className="text-sm text-gray-600 mb-1">Minimum</p>
              <p className="text-2xl font-bold text-orange-600">
                {formatPrice(budgetRange.min)}
              </p>
            </div>
            <div className="text-2xl text-gray-300 px-4">—</div>
            <div className="text-center flex-1">
              <p className="text-sm text-gray-600 mb-1">Maximum</p>
              <p className="text-2xl font-bold text-orange-600">
                {formatPrice(budgetRange.max)}
              </p>
            </div>
          </div>

          {/* Budget Category */}
          <div className="flex items-center justify-center">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${budgetCategory.bg} ${budgetCategory.color}`}>
              {budgetCategory.category}
            </span>
          </div>
        </div>

        {/* Budget Insights */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <p className="text-gray-600 mb-1">Artworks in Range</p>
            <p className="text-lg font-semibold text-gray-900">
              ~{Math.floor(Math.random() * 500) + 100}
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <p className="text-gray-600 mb-1">Artists in Range</p>
            <p className="text-lg font-semibold text-gray-900">
              ~{Math.floor(Math.random() * 50) + 20}
            </p>
          </div>
        </div>

        {/* Budget Tips */}
        {isOwner && showTips && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-blue-50 border border-blue-200 rounded-lg p-4"
          >
            <div className="flex items-start space-x-3">
              <TrendingUp className="w-5 h-5 text-blue-600 mt-1 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-blue-900 mb-2">Budget Tips</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Set a comfortable range that allows for flexibility</li>
                  <li>• Consider additional costs like framing and shipping</li>
                  <li>• Remember that emerging artists offer great value</li>
                  <li>• Your range helps artists price their work appropriately</li>
                </ul>
              </div>
            </div>
          </motion.div>
        )}

        {/* Privacy Note */}
        <div className="text-xs text-gray-500 bg-gray-50 rounded p-3">
          {isOwner ? (
            <>
              🔒 Your budget range is visible to artists to help them create appropriate recommendations.
              You can change this in your privacy settings.
            </>
          ) : (
            <>
              This collector has shared their budget range to help artists understand their collecting preferences.
            </>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default BudgetSettings