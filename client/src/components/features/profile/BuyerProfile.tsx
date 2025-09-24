import React from 'react'
import { motion } from 'framer-motion'
import {
  ShoppingCart,
  Heart,
  Home,
  DollarSign,
  Package,
  Target,
  Star,
  TrendingUp,
  Edit,
  Eye
} from 'lucide-react'
import { User } from '../../../types'
import CollectionGoals from './CollectionGoals'
import BudgetSettings from './BudgetSettings'
import SavedArtwork from './SavedArtwork'

interface BuyerProfileProps {
  user: User
  isOwner: boolean
}

const BuyerProfile: React.FC<BuyerProfileProps> = ({ user, isOwner }) => {
  const buyerProfile = user.buyerProfile

  if (!buyerProfile) {
    return (
      <div className="text-center py-12">
        <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Complete Your Buyer Profile</h3>
        <p className="text-gray-600 mb-4">
          Add your collecting preferences to discover artwork that matches your taste
        </p>
        {isOwner && (
          <button className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 transition-colors">
            Complete Profile
          </button>
        )}
      </div>
    )
  }

  const getWallSpaceInfo = (wallSpace: string) => {
    const spaceInfo = {
      limited: { color: 'text-red-600', bg: 'bg-red-100', description: 'Small spaces, prefer smaller pieces' },
      moderate: { color: 'text-yellow-600', bg: 'bg-yellow-100', description: 'Medium spaces, flexible sizing' },
      extensive: { color: 'text-green-600', bg: 'bg-green-100', description: 'Large spaces, can accommodate large works' }
    }
    return spaceInfo[wallSpace as keyof typeof spaceInfo] || spaceInfo.moderate
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price)
  }

  return (
    <div className="space-y-8">
      {/* Buyer Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl shadow-sm border p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">
            {isOwner ? 'Your Collection Stats' : 'Collection Activity'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <ShoppingCart className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {buyerProfile.purchaseHistory?.totalPurchases || 0}
                </p>
                <p className="text-sm text-gray-600 font-medium">Total Purchases</p>
              </div>
            </div>
          </div>

          <div className="bg-green-50 rounded-lg p-4">
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-green-100 rounded-lg">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {buyerProfile.purchaseHistory?.averagePurchasePrice
                    ? formatPrice(buyerProfile.purchaseHistory.averagePurchasePrice)
                    : '$0'
                  }
                </p>
                <p className="text-sm text-gray-600 font-medium">Avg. Purchase</p>
              </div>
            </div>
          </div>

          <div className="bg-purple-50 rounded-lg p-4">
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Heart className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {user.savedArtworks?.length || 0}
                </p>
                <p className="text-sm text-gray-600 font-medium">Saved Artworks</p>
              </div>
            </div>
          </div>

          <div className="bg-orange-50 rounded-lg p-4">
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Star className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {user.analytics?.matchesReceived || 0}
                </p>
                <p className="text-sm text-gray-600 font-medium">Artist Matches</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Collection Goals */}
          <CollectionGoals
            collectionGoals={buyerProfile.collectionGoals}
            isOwner={isOwner}
          />

          {/* Saved Artwork */}
          <SavedArtwork
            savedArtworks={user.savedArtworks}
            isOwner={isOwner}
          />
        </div>

        <div className="space-y-6">
          {/* Collecting Preferences */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-sm border p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Collecting Interests</h2>
              {isOwner && (
                <button className="p-1 text-gray-400 hover:text-gray-600 rounded">
                  <Edit className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="space-y-6">
              {/* Interests */}
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Interests</h3>
                <div className="flex flex-wrap gap-2">
                  {buyerProfile.collectingInterests.map((interest, index) => (
                    <span key={index} className="px-2 py-1 bg-orange-100 text-orange-800 rounded-full text-sm">
                      {interest}
                    </span>
                  ))}
                </div>
              </div>

              {/* Preferred Styles */}
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Preferred Styles</h3>
                <div className="flex flex-wrap gap-2">
                  {buyerProfile.preferredStyles.map((style, index) => (
                    <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                      {style}
                    </span>
                  ))}
                </div>
              </div>

              {/* Preferred Mediums */}
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Preferred Mediums</h3>
                <div className="flex flex-wrap gap-2">
                  {buyerProfile.preferredMediums.map((medium, index) => (
                    <span key={index} className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-sm">
                      {medium}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Budget Settings */}
          <BudgetSettings
            budgetRange={buyerProfile.budgetRange}
            isOwner={isOwner}
          />

          {/* Space Information */}
          {buyerProfile.spaceInfo && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm border p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Home className="w-5 h-5 text-orange-600" />
                  <h3 className="font-medium text-gray-900">Space Information</h3>
                </div>
                {isOwner && (
                  <button className="p-1 text-gray-400 hover:text-gray-600 rounded">
                    <Edit className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="space-y-4">
                {buyerProfile.spaceInfo.homeType && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1">Home Type</h4>
                    <p className="text-gray-700 capitalize">{buyerProfile.spaceInfo.homeType}</p>
                  </div>
                )}

                {buyerProfile.spaceInfo.wallSpace && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Wall Space</h4>
                    <div className="flex items-center space-x-3">
                      {(() => {
                        const spaceInfo = getWallSpaceInfo(buyerProfile.spaceInfo!.wallSpace)
                        return (
                          <>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${spaceInfo.bg} ${spaceInfo.color}`}>
                              {buyerProfile.spaceInfo!.wallSpace}
                            </span>
                            <p className="text-sm text-gray-600">{spaceInfo.description}</p>
                          </>
                        )
                      })()}
                    </div>
                  </div>
                )}

                {buyerProfile.spaceInfo.displayPreferences && buyerProfile.spaceInfo.displayPreferences.length > 0 && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Display Preferences</h4>
                    <div className="flex flex-wrap gap-2">
                      {buyerProfile.spaceInfo.displayPreferences.map((pref, index) => (
                        <span key={index} className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-sm">
                          {pref}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Commission Interests */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-sm border p-6"
          >
            <h3 className="font-medium text-gray-900 mb-4">Commission Interests</h3>
            <div className="flex items-center space-x-3 p-3 rounded-lg border">
              {buyerProfile.interestedInCommissions ? (
                <>
                  <div className="w-3 h-3 bg-green-600 rounded-full"></div>
                  <div>
                    <p className="font-medium text-gray-900">Interested in Commissions</p>
                    <p className="text-sm text-gray-600">Open to commissioning custom artwork</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                  <div>
                    <p className="font-medium text-gray-900">Not Interested in Commissions</p>
                    <p className="text-sm text-gray-600">Prefers to purchase existing artwork</p>
                  </div>
                </>
              )}
            </div>
          </motion.div>

          {/* Shipping Preferences */}
          {buyerProfile.shippingPreferences && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm border p-6"
            >
              <div className="flex items-center space-x-3 mb-4">
                <Package className="w-5 h-5 text-orange-600" />
                <h3 className="font-medium text-gray-900">Shipping Preferences</h3>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Domestic Shipping</span>
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    buyerProfile.shippingPreferences.domesticOnly ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {buyerProfile.shippingPreferences.domesticOnly ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">International Shipping</span>
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    buyerProfile.shippingPreferences.internationalShipping ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {buyerProfile.shippingPreferences.internationalShipping ? 'Yes' : 'No'}
                  </span>
                </div>

                {buyerProfile.shippingPreferences.preferredCarriers && buyerProfile.shippingPreferences.preferredCarriers.length > 0 && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2 text-sm">Preferred Carriers</h4>
                    <div className="flex flex-wrap gap-2">
                      {buyerProfile.shippingPreferences.preferredCarriers.map((carrier, index) => (
                        <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                          {carrier}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}

export default BuyerProfile