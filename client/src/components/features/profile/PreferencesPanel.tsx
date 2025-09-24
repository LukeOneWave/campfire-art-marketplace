import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Settings,
  Heart,
  DollarSign,
  MapPin,
  Bell,
  Eye,
  Shield,
  Users,
  MessageCircle,
  Globe,
  Save,
  X
} from 'lucide-react'

interface Preferences {
  artStyles: string[]
  priceRange: {
    min: number
    max: number
  }
  maxDistance?: number
  showOnlineOnly: boolean
  matchingCriteria: {
    location: boolean
    style: boolean
    priceRange: boolean
  }
  notifications: {
    newMatches: boolean
    messages: boolean
    profileViews: boolean
    email: boolean
    push: boolean
  }
}

interface Privacy {
  profileVisibility: 'public' | 'private' | 'members_only'
  showLocation: 'exact' | 'city' | 'hidden'
  showOnlineStatus: boolean
  allowMessages: 'everyone' | 'matches' | 'verified_only'
  showPortfolio: boolean
  searchable: boolean
}

interface PreferencesPanelProps {
  preferences: Preferences
  privacy: Privacy
  onSave: (preferences: Preferences, privacy: Privacy) => void
  onCancel: () => void
  userRole: 'artist' | 'buyer'
}

const PreferencesPanel: React.FC<PreferencesPanelProps> = ({
  preferences: initialPreferences,
  privacy: initialPrivacy,
  onSave,
  onCancel,
  userRole
}) => {
  const [activeTab, setActiveTab] = useState<'matching' | 'notifications' | 'privacy'>('matching')
  const [preferences, setPreferences] = useState<Preferences>(initialPreferences)
  const [privacy, setPrivacy] = useState<Privacy>(initialPrivacy)
  const [hasChanges, setHasChanges] = useState(false)

  const artStyleOptions = [
    'Abstract',
    'Contemporary',
    'Impressionist',
    'Realism',
    'Pop Art',
    'Street Art',
    'Minimalist',
    'Expressionist',
    'Surrealism',
    'Digital Art'
  ]

  const updatePreferences = (updates: Partial<Preferences>) => {
    setPreferences(prev => ({ ...prev, ...updates }))
    setHasChanges(true)
  }

  const updatePrivacy = (updates: Partial<Privacy>) => {
    setPrivacy(prev => ({ ...prev, ...updates }))
    setHasChanges(true)
  }

  const handleSave = () => {
    onSave(preferences, privacy)
    setHasChanges(false)
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price)
  }

  const tabs = [
    { id: 'matching', label: 'Matching', icon: Heart },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'privacy', label: 'Privacy', icon: Shield }
  ]

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-sm border">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <Settings className="w-6 h-6 text-orange-600" />
          <h2 className="text-xl font-semibold">Preferences & Privacy</h2>
        </div>
        <button
          onClick={onCancel}
          className="p-1 text-gray-400 hover:text-gray-600 rounded"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8 px-6" aria-label="Tabs">
          {tabs.map((tab) => {
            const IconComponent = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                  activeTab === tab.id
                    ? 'border-orange-600 text-orange-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <IconComponent className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="p-6">
        {/* Matching Preferences */}
        {activeTab === 'matching' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {/* Art Styles */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {userRole === 'artist' ? 'Your Artistic Styles' : 'Preferred Art Styles'}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {artStyleOptions.map((style) => (
                  <label key={style} className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.artStyles.includes(style)}
                      onChange={(e) => {
                        const newStyles = e.target.checked
                          ? [...preferences.artStyles, style]
                          : preferences.artStyles.filter(s => s !== style)
                        updatePreferences({ artStyles: newStyles })
                      }}
                      className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                    />
                    <span className="text-sm text-gray-700">{style}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Price Range */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {userRole === 'artist' ? 'Your Price Range' : 'Budget Range'}
              </h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Minimum Price
                    </label>
                    <input
                      type="number"
                      value={preferences.priceRange.min}
                      onChange={(e) => updatePreferences({
                        priceRange: { ...preferences.priceRange, min: Number(e.target.value) }
                      })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Maximum Price
                    </label>
                    <input
                      type="number"
                      value={preferences.priceRange.max}
                      onChange={(e) => updatePreferences({
                        priceRange: { ...preferences.priceRange, max: Number(e.target.value) }
                      })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                </div>
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                  <div className="flex items-center justify-between text-orange-800">
                    <span>Range: {formatPrice(preferences.priceRange.min)}</span>
                    <span>—</span>
                    <span>{formatPrice(preferences.priceRange.max)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Location Settings */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Location Preferences</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Maximum Distance (miles)
                  </label>
                  <select
                    value={preferences.maxDistance || ''}
                    onChange={(e) => updatePreferences({ maxDistance: e.target.value ? Number(e.target.value) : undefined })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">No limit</option>
                    <option value="10">Within 10 miles</option>
                    <option value="25">Within 25 miles</option>
                    <option value="50">Within 50 miles</option>
                    <option value="100">Within 100 miles</option>
                  </select>
                </div>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.showOnlineOnly}
                    onChange={(e) => updatePreferences({ showOnlineOnly: e.target.checked })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <span className="text-sm text-gray-700">Show only online users</span>
                </label>
              </div>
            </div>

            {/* Matching Criteria */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Matching Criteria</h3>
              <div className="space-y-3">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.matchingCriteria.location}
                    onChange={(e) => updatePreferences({
                      matchingCriteria: { ...preferences.matchingCriteria, location: e.target.checked }
                    })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <MapPin className="w-4 h-4 text-gray-600" />
                  <span className="text-sm text-gray-700">Consider location in matches</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.matchingCriteria.style}
                    onChange={(e) => updatePreferences({
                      matchingCriteria: { ...preferences.matchingCriteria, style: e.target.checked }
                    })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <Heart className="w-4 h-4 text-gray-600" />
                  <span className="text-sm text-gray-700">Match based on art style preferences</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.matchingCriteria.priceRange}
                    onChange={(e) => updatePreferences({
                      matchingCriteria: { ...preferences.matchingCriteria, priceRange: e.target.checked }
                    })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <DollarSign className="w-4 h-4 text-gray-600" />
                  <span className="text-sm text-gray-700">Consider price range compatibility</span>
                </label>
              </div>
            </div>
          </motion.div>
        )}

        {/* Notification Preferences */}
        {activeTab === 'notifications' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Push Notifications</h3>
              <div className="space-y-4">
                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center space-x-3">
                    <Heart className="w-5 h-5 text-gray-600" />
                    <div>
                      <p className="font-medium text-gray-900">New Matches</p>
                      <p className="text-sm text-gray-600">When you get matched with someone</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.notifications.newMatches}
                    onChange={(e) => updatePreferences({
                      notifications: { ...preferences.notifications, newMatches: e.target.checked }
                    })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center space-x-3">
                    <MessageCircle className="w-5 h-5 text-gray-600" />
                    <div>
                      <p className="font-medium text-gray-900">Messages</p>
                      <p className="text-sm text-gray-600">When you receive new messages</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.notifications.messages}
                    onChange={(e) => updatePreferences({
                      notifications: { ...preferences.notifications, messages: e.target.checked }
                    })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center space-x-3">
                    <Eye className="w-5 h-5 text-gray-600" />
                    <div>
                      <p className="font-medium text-gray-900">Profile Views</p>
                      <p className="text-sm text-gray-600">When someone views your profile</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.notifications.profileViews}
                    onChange={(e) => updatePreferences({
                      notifications: { ...preferences.notifications, profileViews: e.target.checked }
                    })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                </label>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Email Notifications</h3>
              <div className="space-y-4">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="font-medium text-gray-900">Email Updates</p>
                    <p className="text-sm text-gray-600">Receive important updates via email</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.notifications.email}
                    onChange={(e) => updatePreferences({
                      notifications: { ...preferences.notifications, email: e.target.checked }
                    })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                </label>
              </div>
            </div>
          </motion.div>
        )}

        {/* Privacy Settings */}
        {activeTab === 'privacy' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Profile Visibility</h3>
              <div className="space-y-3">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="profileVisibility"
                    value="public"
                    checked={privacy.profileVisibility === 'public'}
                    onChange={(e) => updatePrivacy({ profileVisibility: e.target.value as any })}
                    className="border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <Globe className="w-4 h-4 text-gray-600" />
                  <div>
                    <p className="font-medium text-gray-900">Public</p>
                    <p className="text-sm text-gray-600">Anyone can view your profile</p>
                  </div>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="profileVisibility"
                    value="members_only"
                    checked={privacy.profileVisibility === 'members_only'}
                    onChange={(e) => updatePrivacy({ profileVisibility: e.target.value as any })}
                    className="border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <Users className="w-4 h-4 text-gray-600" />
                  <div>
                    <p className="font-medium text-gray-900">Members Only</p>
                    <p className="text-sm text-gray-600">Only registered users can view your profile</p>
                  </div>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="profileVisibility"
                    value="private"
                    checked={privacy.profileVisibility === 'private'}
                    onChange={(e) => updatePrivacy({ profileVisibility: e.target.value as any })}
                    className="border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <Shield className="w-4 h-4 text-gray-600" />
                  <div>
                    <p className="font-medium text-gray-900">Private</p>
                    <p className="text-sm text-gray-600">Only you can view your full profile</p>
                  </div>
                </label>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Location Privacy</h3>
              <div className="space-y-3">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="showLocation"
                    value="exact"
                    checked={privacy.showLocation === 'exact'}
                    onChange={(e) => updatePrivacy({ showLocation: e.target.value as any })}
                    className="border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <MapPin className="w-4 h-4 text-gray-600" />
                  <span className="text-sm text-gray-700">Show exact location</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="showLocation"
                    value="city"
                    checked={privacy.showLocation === 'city'}
                    onChange={(e) => updatePrivacy({ showLocation: e.target.value as any })}
                    className="border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <MapPin className="w-4 h-4 text-gray-600" />
                  <span className="text-sm text-gray-700">Show city only</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="showLocation"
                    value="hidden"
                    checked={privacy.showLocation === 'hidden'}
                    onChange={(e) => updatePrivacy({ showLocation: e.target.value as any })}
                    className="border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <Eye className="w-4 h-4 text-gray-600" />
                  <span className="text-sm text-gray-700">Hide location</span>
                </label>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Contact Settings</h3>
              <div className="space-y-3">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="allowMessages"
                    value="everyone"
                    checked={privacy.allowMessages === 'everyone'}
                    onChange={(e) => updatePrivacy({ allowMessages: e.target.value as any })}
                    className="border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <Users className="w-4 h-4 text-gray-600" />
                  <span className="text-sm text-gray-700">Anyone can message me</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="allowMessages"
                    value="matches"
                    checked={privacy.allowMessages === 'matches'}
                    onChange={(e) => updatePrivacy({ allowMessages: e.target.value as any })}
                    className="border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <Heart className="w-4 h-4 text-gray-600" />
                  <span className="text-sm text-gray-700">Only matches can message me</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="radio"
                    name="allowMessages"
                    value="verified_only"
                    checked={privacy.allowMessages === 'verified_only'}
                    onChange={(e) => updatePrivacy({ allowMessages: e.target.value as any })}
                    className="border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <Shield className="w-4 h-4 text-gray-600" />
                  <span className="text-sm text-gray-700">Only verified users can message me</span>
                </label>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Other Privacy Options</h3>
              <div className="space-y-4">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm text-gray-700">Show online status</span>
                  <input
                    type="checkbox"
                    checked={privacy.showOnlineStatus}
                    onChange={(e) => updatePrivacy({ showOnlineStatus: e.target.checked })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm text-gray-700">Show portfolio publicly</span>
                  <input
                    type="checkbox"
                    checked={privacy.showPortfolio}
                    onChange={(e) => updatePrivacy({ showPortfolio: e.target.checked })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm text-gray-700">Appear in search results</span>
                  <input
                    type="checkbox"
                    checked={privacy.searchable}
                    onChange={(e) => updatePrivacy({ searchable: e.target.checked })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                </label>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
        <p className="text-sm text-gray-600">
          {hasChanges ? 'You have unsaved changes' : 'All changes saved'}
        </p>
        <div className="flex items-center space-x-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!hasChanges}
            className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default PreferencesPanel