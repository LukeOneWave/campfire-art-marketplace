import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User,
  Save,
  X,
  ArrowLeft,
  Camera,
  MapPin,
  Palette,
  DollarSign,
  Settings,
  Eye,
  AlertCircle,
  CheckCircle2,
  Plus,
  Trash2
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { User as UserType } from '../types'
import ProfileImageUpload from '../components/features/profile/ProfileImageUpload'
import LocationPicker from '../components/features/profile/LocationPicker'
import PreferencesPanel from '../components/features/profile/PreferencesPanel'

const EditProfilePage: React.FC = () => {
  const navigate = useNavigate()
  const { user, updateProfile } = useAuthStore()
  const [activeSection, setActiveSection] = useState<'basic' | 'role' | 'location' | 'preferences'>('basic')
  const [showImageUpload, setShowImageUpload] = useState(false)
  const [showLocationPicker, setShowLocationPicker] = useState(false)
  const [showPreferences, setShowPreferences] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  // Form data state
  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    bio: user?.bio || '',
    profileImage: user?.profileImage || '',

    // Artist specific
    artisticStyle: user?.artistProfile?.artisticStyle || [],
    experienceLevel: user?.artistProfile?.experienceLevel || 'beginner',
    specialties: user?.artistProfile?.specialties || [],
    mediums: user?.artistProfile?.mediums || [],
    availableForCommissions: user?.artistProfile?.availableForCommissions || false,
    commissionPriceRange: user?.artistProfile?.commissionPriceRange || { min: 0, max: 5000 },
    exhibitions: user?.artistProfile?.exhibitions || [],
    achievements: user?.artistProfile?.achievements || [],
    education: user?.artistProfile?.education || [],
    socialMedia: user?.artistProfile?.socialMedia || {},
    studioInfo: user?.artistProfile?.studioInfo || { hasStudio: false, offersStudioVisits: false },

    // Buyer specific
    collectingInterests: user?.buyerProfile?.collectingInterests || [],
    preferredStyles: user?.buyerProfile?.preferredStyles || [],
    preferredMediums: user?.buyerProfile?.preferredMediums || [],
    budgetRange: user?.buyerProfile?.budgetRange || { min: 0, max: 5000 },
    collectionGoals: user?.buyerProfile?.collectionGoals || [],
    spaceInfo: user?.buyerProfile?.spaceInfo || { homeType: '', wallSpace: 'moderate', displayPreferences: [] },
    interestedInCommissions: user?.buyerProfile?.interestedInCommissions || false
  })

  const artStyleOptions = ['Abstract', 'Contemporary', 'Impressionist', 'Realism', 'Pop Art', 'Street Art', 'Minimalist', 'Expressionist', 'Surrealism', 'Digital Art']
  const mediumOptions = ['Oil', 'Acrylic', 'Watercolor', 'Digital', 'Mixed Media', 'Photography', 'Sculpture', 'Print', 'Drawing', 'Collage']
  const specialtyOptions = ['Painting', 'Drawing', 'Sculpture', 'Photography', 'Digital Art', 'Installation', 'Performance', 'Video', 'Printmaking', 'Ceramics']

  useEffect(() => {
    if (saveMessage) {
      const timer = setTimeout(() => setSaveMessage(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [saveMessage])

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleArrayToggle = (field: string, value: string) => {
    const currentArray = formData[field as keyof typeof formData] as string[]
    const newArray = currentArray.includes(value)
      ? currentArray.filter(item => item !== value)
      : [...currentArray, value]
    handleInputChange(field, newArray)
  }

  const handleSave = async () => {
    if (!user) return

    try {
      setIsSaving(true)
      setSaveMessage(null)

      const updateData: any = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        bio: formData.bio,
        profileImage: formData.profileImage
      }

      if (user.role === 'artist') {
        updateData.artistProfile = {
          artisticStyle: formData.artisticStyle,
          experienceLevel: formData.experienceLevel,
          specialties: formData.specialties,
          mediums: formData.mediums,
          availableForCommissions: formData.availableForCommissions,
          commissionPriceRange: formData.commissionPriceRange,
          exhibitions: formData.exhibitions,
          achievements: formData.achievements,
          education: formData.education,
          socialMedia: formData.socialMedia,
          studioInfo: formData.studioInfo
        }
      } else {
        updateData.buyerProfile = {
          collectingInterests: formData.collectingInterests,
          preferredStyles: formData.preferredStyles,
          preferredMediums: formData.preferredMediums,
          budgetRange: formData.budgetRange,
          collectionGoals: formData.collectionGoals,
          spaceInfo: formData.spaceInfo,
          interestedInCommissions: formData.interestedInCommissions
        }
      }

      await updateProfile(updateData)
      setSaveMessage({ type: 'success', text: 'Profile updated successfully!' })
    } catch (error) {
      setSaveMessage({ type: 'error', text: 'Failed to update profile. Please try again.' })
      console.error('Error updating profile:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleImageUpload = (imageUrls: { original: string; small: string; medium: string; large: string }) => {
    handleInputChange('profileImage', imageUrls.medium)
    setShowImageUpload(false)
  }

  const addArrayItem = (field: string, defaultItem: any) => {
    const currentArray = formData[field as keyof typeof formData] as any[]
    handleInputChange(field, [...currentArray, defaultItem])
  }

  const removeArrayItem = (field: string, index: number) => {
    const currentArray = formData[field as keyof typeof formData] as any[]
    handleInputChange(field, currentArray.filter((_, i) => i !== index))
  }

  const updateArrayItem = (field: string, index: number, updates: any) => {
    const currentArray = formData[field as keyof typeof formData] as any[]
    const newArray = currentArray.map((item, i) => i === index ? { ...item, ...updates } : item)
    handleInputChange(field, newArray)
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Please log in to edit your profile</p>
        </div>
      </div>
    )
  }

  const sections = [
    { id: 'basic', label: 'Basic Info', icon: User },
    { id: 'role', label: user.role === 'artist' ? 'Artist Details' : 'Buyer Preferences', icon: user.role === 'artist' ? Palette : DollarSign },
    { id: 'location', label: 'Location', icon: MapPin },
    { id: 'preferences', label: 'Privacy & Preferences', icon: Settings }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/profile')}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Profile</span>
              </button>
              <h1 className="text-xl font-semibold">Edit Profile</h1>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center space-x-2 bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Save Message */}
      <AnimatePresence>
        {saveMessage && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className={`fixed top-20 left-1/2 transform -translate-x-1/2 z-50 px-6 py-3 rounded-lg shadow-lg flex items-center space-x-2 ${
              saveMessage.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
            }`}
          >
            {saveMessage.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            <span>{saveMessage.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <nav className="space-y-2 sticky top-32">
              {sections.map((section) => {
                const IconComponent = section.icon
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id as any)}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                      activeSection === section.id
                        ? 'bg-orange-100 text-orange-600 border border-orange-200'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <IconComponent className="w-5 h-5" />
                    <span className="font-medium">{section.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-xl shadow-sm border p-8">
              {/* Basic Info Section */}
              {activeSection === 'basic' && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <h2 className="text-2xl font-semibold mb-6">Basic Information</h2>

                  {/* Profile Image */}
                  <div className="flex items-start space-x-6">
                    <div className="relative">
                      <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 border-4 border-white shadow-lg">
                        {formData.profileImage ? (
                          <img
                            src={formData.profileImage}
                            alt="Profile"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center">
                            <User className="w-12 h-12 text-white" />
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => setShowImageUpload(true)}
                        className="absolute -bottom-2 -right-2 bg-orange-600 text-white rounded-full p-2 hover:bg-orange-700 transition-colors shadow-lg"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900 mb-1">Profile Photo</h3>
                      <p className="text-sm text-gray-600 mb-3">
                        Upload a profile photo to help others recognize you
                      </p>
                      <button
                        onClick={() => setShowImageUpload(true)}
                        className="text-orange-600 hover:text-orange-700 font-medium text-sm"
                      >
                        Change Photo
                      </button>
                    </div>
                  </div>

                  {/* Name Fields */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        First Name
                      </label>
                      <input
                        type="text"
                        value={formData.firstName}
                        onChange={(e) => handleInputChange('firstName', e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder="Enter your first name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Last Name
                      </label>
                      <input
                        type="text"
                        value={formData.lastName}
                        onChange={(e) => handleInputChange('lastName', e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        placeholder="Enter your last name"
                      />
                    </div>
                  </div>

                  {/* Bio */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bio
                    </label>
                    <textarea
                      value={formData.bio}
                      onChange={(e) => handleInputChange('bio', e.target.value)}
                      rows={4}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="Tell others about yourself..."
                      maxLength={500}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {formData.bio.length}/500 characters
                    </p>
                  </div>
                </motion.div>
              )}

              {/* Role-Specific Section */}
              {activeSection === 'role' && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-8"
                >
                  <h2 className="text-2xl font-semibold mb-6">
                    {user.role === 'artist' ? 'Artist Details' : 'Buyer Preferences'}
                  </h2>

                  {user.role === 'artist' ? (
                    <>
                      {/* Experience Level */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Experience Level
                        </label>
                        <select
                          value={formData.experienceLevel}
                          onChange={(e) => handleInputChange('experienceLevel', e.target.value)}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        >
                          <option value="beginner">Beginner</option>
                          <option value="intermediate">Intermediate</option>
                          <option value="advanced">Advanced</option>
                          <option value="professional">Professional</option>
                        </select>
                      </div>

                      {/* Artistic Styles */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-4">
                          Artistic Styles
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                          {artStyleOptions.map((style) => (
                            <label key={style} className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={formData.artisticStyle.includes(style)}
                                onChange={() => handleArrayToggle('artisticStyle', style)}
                                className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                              />
                              <span className="text-sm text-gray-700">{style}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Mediums */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-4">
                          Mediums
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                          {mediumOptions.map((medium) => (
                            <label key={medium} className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={formData.mediums.includes(medium)}
                                onChange={() => handleArrayToggle('mediums', medium)}
                                className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                              />
                              <span className="text-sm text-gray-700">{medium}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Commission Availability */}
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="font-medium text-gray-900">Commission Work</h3>
                            <p className="text-sm text-gray-600">Accept custom artwork requests</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.availableForCommissions}
                              onChange={(e) => handleInputChange('availableForCommissions', e.target.checked)}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-600"></div>
                          </label>
                        </div>

                        {formData.availableForCommissions && (
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Min Price ($)
                              </label>
                              <input
                                type="number"
                                value={formData.commissionPriceRange.min}
                                onChange={(e) => handleInputChange('commissionPriceRange', {
                                  ...formData.commissionPriceRange,
                                  min: Number(e.target.value)
                                })}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Max Price ($)
                              </label>
                              <input
                                type="number"
                                value={formData.commissionPriceRange.max}
                                onChange={(e) => handleInputChange('commissionPriceRange', {
                                  ...formData.commissionPriceRange,
                                  max: Number(e.target.value)
                                })}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Social Media */}
                      <div>
                        <h3 className="font-medium text-gray-900 mb-4">Social Media Links</h3>
                        <div className="space-y-4">
                          {['website', 'instagram', 'twitter', 'facebook'].map((platform) => (
                            <div key={platform}>
                              <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">
                                {platform}
                              </label>
                              <input
                                type="url"
                                value={formData.socialMedia[platform] || ''}
                                onChange={(e) => handleInputChange('socialMedia', {
                                  ...formData.socialMedia,
                                  [platform]: e.target.value
                                })}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                                placeholder={`Your ${platform} URL`}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Collecting Interests */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-4">
                          Collecting Interests
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                          {artStyleOptions.map((style) => (
                            <label key={style} className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={formData.collectingInterests.includes(style)}
                                onChange={() => handleArrayToggle('collectingInterests', style)}
                                className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                              />
                              <span className="text-sm text-gray-700">{style}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Budget Range */}
                      <div>
                        <h3 className="font-medium text-gray-900 mb-4">Budget Range</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Minimum ($)
                            </label>
                            <input
                              type="number"
                              value={formData.budgetRange.min}
                              onChange={(e) => handleInputChange('budgetRange', {
                                ...formData.budgetRange,
                                min: Number(e.target.value)
                              })}
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Maximum ($)
                            </label>
                            <input
                              type="number"
                              value={formData.budgetRange.max}
                              onChange={(e) => handleInputChange('budgetRange', {
                                ...formData.budgetRange,
                                max: Number(e.target.value)
                              })}
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Commission Interest */}
                      <div>
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-medium text-gray-900">Interested in Commissions</h3>
                            <p className="text-sm text-gray-600">Open to commissioning custom artwork</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.interestedInCommissions}
                              onChange={(e) => handleInputChange('interestedInCommissions', e.target.checked)}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-600"></div>
                          </label>
                        </div>
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              {/* Location Section */}
              {activeSection === 'location' && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <h2 className="text-2xl font-semibold mb-6">Location</h2>
                  <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
                    <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Set Your Location</h3>
                    <p className="text-gray-600 mb-4">
                      Help others find you and discover local art connections
                    </p>
                    <button
                      onClick={() => setShowLocationPicker(true)}
                      className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 transition-colors"
                    >
                      Update Location
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Preferences Section */}
              {activeSection === 'preferences' && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-semibold">Privacy & Preferences</h2>
                    <button
                      onClick={() => setShowPreferences(true)}
                      className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors"
                    >
                      Manage Preferences
                    </button>
                  </div>
                  <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
                    <Settings className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Customize Your Experience</h3>
                    <p className="text-gray-600 mb-4">
                      Set your matching preferences, notifications, and privacy settings
                    </p>
                    <button
                      onClick={() => setShowPreferences(true)}
                      className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 transition-colors"
                    >
                      Open Preferences
                    </button>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showImageUpload && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <ProfileImageUpload
            currentImage={formData.profileImage}
            onUploadComplete={handleImageUpload}
            onCancel={() => setShowImageUpload(false)}
          />
        </div>
      )}

      {showLocationPicker && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <LocationPicker
            currentLocation={user.location}
            onLocationChange={(location) => {
              // Update location in user profile
              console.log('Update location:', location)
              setShowLocationPicker(false)
            }}
            onCancel={() => setShowLocationPicker(false)}
          />
        </div>
      )}

      {showPreferences && user.preferences && user.privacy && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <PreferencesPanel
            preferences={user.preferences}
            privacy={user.privacy}
            userRole={user.role}
            onSave={(preferences, privacy) => {
              // Update preferences and privacy
              console.log('Update preferences:', preferences, privacy)
              setShowPreferences(false)
            }}
            onCancel={() => setShowPreferences(false)}
          />
        </div>
      )}
    </div>
  )
}

export default EditProfilePage