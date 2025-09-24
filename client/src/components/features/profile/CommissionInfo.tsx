import React from 'react'
import { motion } from 'framer-motion'
import { DollarSign, CheckCircle, XCircle, Edit, MessageCircle } from 'lucide-react'

interface CommissionInfoProps {
  availableForCommissions: boolean
  commissionPriceRange?: {
    min: number
    max: number
  }
  isOwner: boolean
}

const CommissionInfo: React.FC<CommissionInfoProps> = ({
  availableForCommissions,
  commissionPriceRange,
  isOwner
}) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price)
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
          <h3 className="font-medium text-gray-900">Commission Work</h3>
        </div>
        {isOwner && (
          <button className="p-1 text-gray-400 hover:text-gray-600 rounded">
            <Edit className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="space-y-4">
        {/* Availability Status */}
        <div className="flex items-center space-x-3 p-3 rounded-lg border">
          {availableForCommissions ? (
            <>
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-medium text-green-900">Available for Commissions</p>
                <p className="text-sm text-green-700">
                  This artist is currently accepting commission requests
                </p>
              </div>
            </>
          ) : (
            <>
              <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-medium text-red-900">Not Available for Commissions</p>
                <p className="text-sm text-red-700">
                  This artist is not currently accepting commission requests
                </p>
              </div>
            </>
          )}
        </div>

        {/* Price Range */}
        {availableForCommissions && commissionPriceRange && (
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">Pricing Range</h4>
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-1">Starting from</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {formatPrice(commissionPriceRange.min)}
                  </p>
                </div>
                <div className="text-2xl text-gray-300">—</div>
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-1">Up to</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {formatPrice(commissionPriceRange.max)}
                  </p>
                </div>
              </div>
              <p className="text-xs text-gray-500 text-center mt-3">
                Final pricing depends on size, complexity, and materials
              </p>
            </div>
          </div>
        )}

        {/* Commission Process */}
        {availableForCommissions && (
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">Commission Process</h4>
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">
                  1
                </div>
                <div>
                  <p className="font-medium text-gray-900">Initial Consultation</p>
                  <p className="text-sm text-gray-600">
                    Discuss your vision, requirements, and budget
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">
                  2
                </div>
                <div>
                  <p className="font-medium text-gray-900">Quote & Agreement</p>
                  <p className="text-sm text-gray-600">
                    Receive detailed quote and timeline for your project
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">
                  3
                </div>
                <div>
                  <p className="font-medium text-gray-900">Creation & Updates</p>
                  <p className="text-sm text-gray-600">
                    Regular progress updates throughout the creation process
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0">
                  4
                </div>
                <div>
                  <p className="font-medium text-gray-900">Delivery</p>
                  <p className="text-sm text-gray-600">
                    Final artwork delivered with care and packaging
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Contact Button */}
        {availableForCommissions && !isOwner && (
          <button className="w-full flex items-center justify-center space-x-2 bg-orange-600 text-white py-3 px-4 rounded-lg hover:bg-orange-700 transition-colors">
            <MessageCircle className="w-4 h-4" />
            <span>Request Commission</span>
          </button>
        )}

        {/* Edit Button for Owner */}
        {isOwner && (
          <div className="pt-4 border-t border-gray-200">
            <button className="w-full text-orange-600 hover:text-orange-700 font-medium py-2">
              Update Commission Information
            </button>
          </div>
        )}
      </div>
    </motion.div>
  )
}

export default CommissionInfo