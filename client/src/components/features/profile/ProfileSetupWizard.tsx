import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronRight,
  ChevronLeft,
  User,
  Camera,
  MapPin,
  Palette,
  DollarSign,
  Target,
  Heart,
  CheckCircle2,
  Settings,
  Sparkles,
  ArrowRight
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../../stores/authStore'
import ProfileImageUpload from './ProfileImageUpload'
import LocationPicker from './LocationPicker'

interface WizardStep {
  id: string
  title: string
  description: string
  icon: any
  component: React.ComponentType<any>
}

interface SetupData {
  profileImage?: string
  bio: string
  location?: any

  // Artist fields
  artisticStyle: string[]
  experienceLevel: 'beginner' | 'intermediate' | 'advanced' | 'professional'
  mediums: string[]
  availableForCommissions: boolean
  commissionPriceRange: { min: number; max: number }

  // Buyer fields
  collectingInterests: string[]
  budgetRange: { min: number; max: number }
  interestedInCommissions: boolean

  // Preferences
  preferences: {
    artStyles: string[]
    matchingCriteria: {
      location: boolean
      style: boolean
      priceRange: boolean
    }
  }
}

const ProfileSetupWizard: React.FC = () => {
  const navigate = useNavigate()
  const { user, updateProfile } = useAuthStore()
  const [currentStep, setCurrentStep] = useState(0)
  const [isCompleting, setIsCompleting] = useState(false)
  const [setupData, setSetupData] = useState<SetupData>({
    bio: '',
    artisticStyle: [],
    experienceLevel: 'beginner',
    mediums: [],
    availableForCommissions: false,
    commissionPriceRange: { min: 500, max: 5000 },
    collectingInterests: [],
    budgetRange: { min: 100, max: 2000 },
    interestedInCommissions: false,
    preferences: {
      artStyles: [],
      matchingCriteria: {
        location: true,
        style: true,
        priceRange: true
      }
    }
  })

  const artStyleOptions = ['Abstract', 'Contemporary', 'Impressionist', 'Realism', 'Pop Art', 'Street Art', 'Minimalist', 'Expressionist']
  const mediumOptions = ['Oil', 'Acrylic', 'Watercolor', 'Digital', 'Mixed Media', 'Photography', 'Sculpture', 'Print']

  // Bio Step Component
  const BioStep: React.FC<{ data: SetupData; onChange: (updates: Partial<SetupData>) => void }> = ({ data, onChange }) => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Tell us about yourself</h2>
        <p className="text-gray-600">
          Write a brief bio that showcases your personality and {user?.role === 'artist' ? 'artistic journey' : 'collecting interests'}
        </p>
      </div>
      <div>
        <textarea
          value={data.bio}
          onChange={(e) => onChange({ bio: e.target.value })}
          placeholder={`Write about yourself, your ${user?.role === 'artist' ? 'art style and inspirations' : 'collecting interests and preferences'}...`}
          className="w-full h-32 border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
          maxLength={500}
        />
        <p className="text-sm text-gray-500 mt-2">{data.bio.length}/500 characters</p>
      </div>
    </div>
  )

  // Profile Image Step Component
  const ProfileImageStep: React.FC<{ data: SetupData; onChange: (updates: Partial<SetupData>) => void }> = ({ data, onChange }) => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Add your profile photo</h2>
        <p className="text-gray-600">
          A good profile photo helps others recognize and connect with you
        </p>
      </div>
      <div className="flex justify-center">
        <ProfileImageUpload
          currentImage={data.profileImage}
          onUploadComplete={(imageUrls) => onChange({ profileImage: imageUrls.medium })}
          showPreview={false}
          className="max-w-sm"
        />
      </div>
    </div>
  )

  // Location Step Component
  const LocationStep: React.FC<{ data: SetupData; onChange: (updates: Partial<SetupData>) => void }> = ({ data, onChange }) => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Set your location</h2>
        <p className="text-gray-600">
          Help connect with {user?.role === 'artist' ? 'buyers and galleries' : 'artists and galleries'} in your area
        </p>
      </div>
      <div className="flex justify-center">
        <LocationPicker
          currentLocation={data.location}
          onLocationChange={(location) => onChange({ location })}
          showPrivacyOptions={true}
        />
      </div>
    </div>
  )

  // Artist Style Step Component
  const ArtistStyleStep: React.FC<{ data: SetupData; onChange: (updates: Partial<SetupData>) => void }> = ({ data, onChange }) => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {user?.role === 'artist' ? 'What\'s your artistic style?' : 'What styles do you collect?'}
        </h2>
        <p className="text-gray-600">
          Select all that apply - this helps us find the perfect matches
        </p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {artStyleOptions.map((style) => {
          const isSelected = user?.role === 'artist'
            ? data.artisticStyle.includes(style)
            : data.collectingInterests.includes(style)

          return (
            <button
              key={style}
              onClick={() => {
                if (user?.role === 'artist') {
                  const newStyles = isSelected
                    ? data.artisticStyle.filter(s => s !== style)
                    : [...data.artisticStyle, style]
                  onChange({ artisticStyle: newStyles })
                } else {
                  const newInterests = isSelected
                    ? data.collectingInterests.filter(s => s !== style)
                    : [...data.collectingInterests, style]
                  onChange({ collectingInterests: newInterests })
                }
              }}
              className={`p-4 rounded-lg border-2 transition-all text-center ${
                isSelected
                  ? 'border-orange-600 bg-orange-50 text-orange-900'
                  : 'border-gray-200 hover:border-orange-300 text-gray-700'
              }`}
            >
              <div className="font-medium">{style}</div>
            </button>
          )
        })}
      </div>
    </div>
  )

  // Artist Details Step Component
  const ArtistDetailsStep: React.FC<{ data: SetupData; onChange: (updates: Partial<SetupData>) => void }> = ({ data, onChange }) => (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Tell us about your art practice</h2>
        <p className="text-gray-600">Help buyers understand your experience and capabilities</p>
      </div>

      <div className="space-y-6">
        {/* Experience Level */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">Experience Level</label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: 'beginner', label: 'Beginner', desc: 'Just starting out' },
              { value: 'intermediate', label: 'Intermediate', desc: 'Few years experience' },
              { value: 'advanced', label: 'Advanced', desc: 'Seasoned artist' },
              { value: 'professional', label: 'Professional', desc: 'Full-time artist' }
            ].map((level) => (
              <button
                key={level.value}
                onClick={() => onChange({ experienceLevel: level.value as any })}
                className={`p-3 rounded-lg border-2 text-left transition-all ${
                  data.experienceLevel === level.value
                    ? 'border-orange-600 bg-orange-50 text-orange-900'
                    : 'border-gray-200 hover:border-orange-300'
                }`}
              >
                <div className="font-medium">{level.label}</div>
                <div className="text-sm text-gray-600">{level.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Mediums */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">Mediums you work with</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {mediumOptions.map((medium) => (
              <button
                key={medium}
                onClick={() => {
                  const newMediums = data.mediums.includes(medium)
                    ? data.mediums.filter(m => m !== medium)
                    : [...data.mediums, medium]
                  onChange({ mediums: newMediums })
                }}
                className={`p-3 rounded-lg border-2 text-center transition-all ${
                  data.mediums.includes(medium)
                    ? 'border-orange-600 bg-orange-50 text-orange-900'
                    : 'border-gray-200 hover:border-orange-300'
                }`}
              >
                {medium}
              </button>
            ))}
          </div>
        </div>

        {/* Commission Availability */}
        <div>
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <h3 className="font-medium text-gray-900">Accept Commission Work</h3>
              <p className="text-sm text-gray-600">Create custom artwork for buyers</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={data.availableForCommissions}
                onChange={(e) => onChange({ availableForCommissions: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-600"></div>
            </label>
          </div>

          {data.availableForCommissions && (
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Min Price ($)</label>
                <input
                  type="number"
                  value={data.commissionPriceRange.min}
                  onChange={(e) => onChange({
                    commissionPriceRange: { ...data.commissionPriceRange, min: Number(e.target.value) }
                  })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Max Price ($)</label>
                <input
                  type="number"
                  value={data.commissionPriceRange.max}
                  onChange={(e) => onChange({
                    commissionPriceRange: { ...data.commissionPriceRange, max: Number(e.target.value) }
                  })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )

  // Buyer Preferences Step Component
  const BuyerPreferencesStep: React.FC<{ data: SetupData; onChange: (updates: Partial<SetupData>) => void }> = ({ data, onChange }) => (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Set your collecting preferences</h2>
        <p className="text-gray-600">Help us recommend artwork that matches your taste and budget</p>
      </div>

      <div className="space-y-6">
        {/* Budget Range */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-4">Budget Range</label>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-600 mb-2">Minimum ($)</label>
              <input
                type="number"
                value={data.budgetRange.min}
                onChange={(e) => onChange({
                  budgetRange: { ...data.budgetRange, min: Number(e.target.value) }
                })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-2">Maximum ($)</label>
              <input
                type="number"
                value={data.budgetRange.max}
                onChange={(e) => onChange({
                  budgetRange: { ...data.budgetRange, max: Number(e.target.value) }
                })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
          <p className="text-sm text-gray-500 mt-2">
            Range: ${data.budgetRange.min.toLocaleString()} - ${data.budgetRange.max.toLocaleString()}
          </p>
        </div>

        {/* Commission Interest */}
        <div>
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <h3 className="font-medium text-gray-900">Interested in Commissions</h3>
              <p className="text-sm text-gray-600">Commission artists to create custom work</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={data.interestedInCommissions}
                onChange={(e) => onChange({ interestedInCommissions: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-600"></div>
            </label>
          </div>
        </div>
      </div>
    </div>
  )

  // Matching Preferences Step Component
  const MatchingPreferencesStep: React.FC<{ data: SetupData; onChange: (updates: Partial<SetupData>) => void }> = ({ data, onChange }) => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">How should we match you?</h2>
        <p className="text-gray-600">Choose what factors are most important for finding great connections</p>
      </div>

      <div className="space-y-4">
        {[
          { key: 'location', label: 'Location', desc: 'Match with people nearby', icon: MapPin },
          { key: 'style', label: 'Art Style', desc: 'Match based on artistic preferences', icon: Palette },
          { key: 'priceRange', label: 'Price Range', desc: 'Consider budget compatibility', icon: DollarSign }
        ].map((criteria) => {
          const IconComponent = criteria.icon
          return (
            <div key={criteria.key} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div className="flex items-center space-x-3">
                <IconComponent className="w-5 h-5 text-gray-600" />
                <div>
                  <h3 className="font-medium text-gray-900">{criteria.label}</h3>
                  <p className="text-sm text-gray-600">{criteria.desc}</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.preferences.matchingCriteria[criteria.key as keyof typeof data.preferences.matchingCriteria]}
                  onChange={(e) => onChange({
                    preferences: {
                      ...data.preferences,
                      matchingCriteria: {
                        ...data.preferences.matchingCriteria,
                        [criteria.key]: e.target.checked
                      }
                    }
                  })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-600"></div>
              </label>
            </div>
          )
        })}
      </div>
    </div>
  )

  // Completion Step Component
  const CompletionStep: React.FC = () => (
    <div className="text-center space-y-6">
      <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-10 h-10 text-green-600" />
      </div>
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">You're all set!</h2>
        <p className="text-gray-600">
          Your profile is ready to start connecting with amazing {user?.role === 'artist' ? 'collectors and buyers' : 'artists and galleries'}
        </p>
      </div>
      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
        <h3 className="font-medium text-orange-900 mb-2">What's next?</h3>
        <ul className="text-sm text-orange-800 space-y-1">
          <li>• Start discovering {user?.role === 'artist' ? 'collectors' : 'artwork'}</li>
          <li>• Upload your first {user?.role === 'artist' ? 'artwork' : 'saved pieces'}</li>
          <li>• Complete your profile to increase visibility</li>
        </ul>
      </div>
    </div>
  )

  // Define wizard steps
  const steps: WizardStep[] = [
    { id: 'bio', title: 'About You', description: 'Tell your story', icon: User, component: BioStep },
    { id: 'image', title: 'Profile Photo', description: 'Add your photo', icon: Camera, component: ProfileImageStep },
    { id: 'location', title: 'Location', description: 'Where are you?', icon: MapPin, component: LocationStep },
    { id: 'style', title: user?.role === 'artist' ? 'Your Style' : 'Your Taste', description: 'What defines you?', icon: Palette, component: ArtistStyleStep },
    ...(user?.role === 'artist'
      ? [{ id: 'artist-details', title: 'Art Practice', description: 'Your experience', icon: Settings, component: ArtistDetailsStep }]
      : [{ id: 'buyer-prefs', title: 'Preferences', description: 'What you collect', icon: Target, component: BuyerPreferencesStep }]
    ),
    { id: 'matching', title: 'Matching', description: 'How to connect', icon: Heart, component: MatchingPreferencesStep },
    { id: 'complete', title: 'Complete', description: 'All done!', icon: Sparkles, component: CompletionStep }
  ]

  const updateSetupData = (updates: Partial<SetupData>) => {
    setSetupData(prev => ({ ...prev, ...updates }))
  }

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleComplete = async () => {
    if (!user) return

    try {
      setIsCompleting(true)

      // Prepare update data based on user role
      const updateData: any = {
        bio: setupData.bio,
        profileImage: setupData.profileImage,
        location: setupData.location,
        preferences: {
          artStyles: user.role === 'artist' ? setupData.artisticStyle : setupData.collectingInterests,
          priceRange: user.role === 'artist' ? setupData.commissionPriceRange : setupData.budgetRange,
          ...setupData.preferences
        }
      }

      if (user.role === 'artist') {
        updateData.artistProfile = {
          artisticStyle: setupData.artisticStyle,
          experienceLevel: setupData.experienceLevel,
          mediums: setupData.mediums,
          availableForCommissions: setupData.availableForCommissions,
          commissionPriceRange: setupData.commissionPriceRange
        }
      } else {
        updateData.buyerProfile = {
          collectingInterests: setupData.collectingInterests,
          budgetRange: setupData.budgetRange,
          interestedInCommissions: setupData.interestedInCommissions
        }
      }

      await updateProfile(updateData)

      // Navigate to main app
      navigate('/profile')
    } catch (error) {
      console.error('Error completing setup:', error)
    } finally {
      setIsCompleting(false)
    }
  }

  const isLastStep = currentStep === steps.length - 1
  const CurrentComponent = steps[currentStep].component

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-yellow-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-gray-600">
              Step {currentStep + 1} of {steps.length}
            </span>
            <span className="text-sm text-gray-500">
              {Math.round(((currentStep + 1) / steps.length) * 100)}% Complete
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <motion.div
              className="bg-orange-600 h-2 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* Step Indicators */}
        <div className="flex items-center justify-center space-x-4 mb-8">
          {steps.map((step, index) => {
            const IconComponent = step.icon
            const isActive = index === currentStep
            const isCompleted = index < currentStep

            return (
              <div key={step.id} className="flex items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                  isActive
                    ? 'border-orange-600 bg-orange-600 text-white'
                    : isCompleted
                    ? 'border-green-600 bg-green-600 text-white'
                    : 'border-gray-300 text-gray-400'
                }`}>
                  {isCompleted ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <IconComponent className="w-5 h-5" />
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div className={`w-8 h-px ml-2 transition-all ${
                    isCompleted ? 'bg-green-600' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            )
          })}
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <CurrentComponent data={setupData} onChange={updateSetupData} />
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200">
            <button
              onClick={handleBack}
              disabled={currentStep === 0}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            {isLastStep ? (
              <button
                onClick={handleComplete}
                disabled={isCompleting}
                className="flex items-center space-x-2 bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                <span>{isCompleting ? 'Setting up...' : 'Complete Setup'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="flex items-center space-x-2 bg-orange-600 text-white px-6 py-3 rounded-lg hover:bg-orange-700 transition-colors"
              >
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProfileSetupWizard