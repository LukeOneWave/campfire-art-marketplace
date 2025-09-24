import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin,
  Search,
  Globe,
  Eye,
  EyeOff,
  Check,
  X,
  Loader
} from 'lucide-react'

interface Location {
  address?: string
  city: string
  state?: string
  country: string
  zipCode?: string
  coordinates: [number, number]
  isPublic: boolean
}

interface LocationPickerProps {
  currentLocation?: Location
  onLocationChange: (location: Location) => void
  onCancel?: () => void
  showPrivacyOptions?: boolean
}

const LocationPicker: React.FC<LocationPickerProps> = ({
  currentLocation,
  onLocationChange,
  onCancel,
  showPrivacyOptions = true
}) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [suggestions, setSuggestions] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(currentLocation || null)
  const [privacyLevel, setPrivacyLevel] = useState<'exact' | 'city' | 'hidden'>(
    currentLocation ? 'city' : 'city'
  )
  const [showSuggestions, setShowSuggestions] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const suggestionsRef = useRef<HTMLDivElement>(null)

  // Mock location search - in real app, this would use a geocoding service
  const searchLocations = async (query: string) => {
    if (query.length < 2) {
      setSuggestions([])
      return
    }

    setIsSearching(true)

    // Simulate API delay
    setTimeout(() => {
      const mockSuggestions = [
        {
          id: 1,
          display_name: 'New York, NY, United States',
          address: {
            city: 'New York',
            state: 'NY',
            country: 'United States',
            postcode: '10001'
          },
          lat: 40.7128,
          lon: -74.0060
        },
        {
          id: 2,
          display_name: 'Los Angeles, CA, United States',
          address: {
            city: 'Los Angeles',
            state: 'CA',
            country: 'United States',
            postcode: '90210'
          },
          lat: 34.0522,
          lon: -118.2437
        },
        {
          id: 3,
          display_name: 'London, England, United Kingdom',
          address: {
            city: 'London',
            state: 'England',
            country: 'United Kingdom',
            postcode: 'SW1A 1AA'
          },
          lat: 51.5074,
          lon: -0.1278
        },
        {
          id: 4,
          display_name: 'Paris, Île-de-France, France',
          address: {
            city: 'Paris',
            state: 'Île-de-France',
            country: 'France',
            postcode: '75001'
          },
          lat: 48.8566,
          lon: 2.3522
        }
      ].filter(location =>
        location.display_name.toLowerCase().includes(query.toLowerCase())
      )

      setSuggestions(mockSuggestions)
      setShowSuggestions(true)
      setIsSearching(false)
    }, 300)
  }

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      searchLocations(searchQuery)
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [searchQuery])

  const handleLocationSelect = (suggestion: any) => {
    const location: Location = {
      city: suggestion.address.city,
      state: suggestion.address.state,
      country: suggestion.address.country,
      zipCode: suggestion.address.postcode,
      coordinates: [suggestion.lon, suggestion.lat],
      isPublic: privacyLevel !== 'hidden'
    }

    setSelectedLocation(location)
    setSearchQuery(suggestion.display_name)
    setShowSuggestions(false)
  }

  const handleSave = () => {
    if (selectedLocation) {
      const updatedLocation = {
        ...selectedLocation,
        isPublic: privacyLevel !== 'hidden'
      }
      onLocationChange(updatedLocation)
    }
  }

  const getPrivacyIcon = (level: string) => {
    switch (level) {
      case 'exact': return Globe
      case 'city': return MapPin
      case 'hidden': return EyeOff
      default: return MapPin
    }
  }

  const getPrivacyDescription = (level: string) => {
    switch (level) {
      case 'exact':
        return 'Show your exact location to help with local connections'
      case 'city':
        return 'Show only your city and country for privacy'
      case 'hidden':
        return 'Keep your location completely private'
      default:
        return ''
    }
  }

  return (
    <div className="max-w-md mx-auto bg-white rounded-xl shadow-sm border">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <MapPin className="w-6 h-6 text-orange-600" />
            <h3 className="text-lg font-semibold">Set Your Location</h3>
          </div>
          {onCancel && (
            <button
              onClick={onCancel}
              className="p-1 text-gray-400 hover:text-gray-600 rounded"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Current Location Display */}
        {currentLocation && (
          <div className="mb-6 p-3 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Current Location</p>
            <p className="font-medium text-gray-900">
              {currentLocation.city}, {currentLocation.country}
            </p>
          </div>
        )}

        {/* Search Input */}
        <div className="relative mb-6">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for a city or location..."
              className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
            {isSearching && (
              <Loader className="w-4 h-4 text-orange-600 absolute right-3 top-1/2 transform -translate-y-1/2 animate-spin" />
            )}
          </div>

          {/* Search Suggestions */}
          <AnimatePresence>
            {showSuggestions && suggestions.length > 0 && (
              <motion.div
                ref={suggestionsRef}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-60 overflow-y-auto"
              >
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion.id}
                    onClick={() => handleLocationSelect(suggestion)}
                    className="w-full px-4 py-3 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none border-b border-gray-100 last:border-b-0"
                  >
                    <div className="flex items-start space-x-3">
                      <MapPin className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-gray-900">
                          {suggestion.address.city}
                          {suggestion.address.state && `, ${suggestion.address.state}`}
                        </p>
                        <p className="text-sm text-gray-600">{suggestion.address.country}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Privacy Options */}
        {showPrivacyOptions && (
          <div className="mb-6">
            <h4 className="font-medium text-gray-900 mb-3">Privacy Settings</h4>
            <div className="space-y-3">
              {[
                { level: 'city', label: 'City Only' },
                { level: 'exact', label: 'Exact Location' },
                { level: 'hidden', label: 'Keep Private' }
              ].map(({ level, label }) => {
                const IconComponent = getPrivacyIcon(level)
                return (
                  <label key={level} className="flex items-start space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="privacy"
                      value={level}
                      checked={privacyLevel === level}
                      onChange={(e) => setPrivacyLevel(e.target.value as any)}
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <IconComponent className="w-4 h-4 text-gray-600" />
                        <span className="font-medium text-gray-900">{label}</span>
                      </div>
                      <p className="text-sm text-gray-600">
                        {getPrivacyDescription(level)}
                      </p>
                    </div>
                  </label>
                )
              })}
            </div>
          </div>
        )}

        {/* Preview */}
        {selectedLocation && (
          <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-lg">
            <h4 className="font-medium text-orange-900 mb-2">Preview</h4>
            <div className="flex items-center space-x-2 text-sm">
              <MapPin className="w-4 h-4 text-orange-600" />
              <span className="text-orange-800">
                {privacyLevel === 'hidden'
                  ? 'Location hidden'
                  : privacyLevel === 'city'
                  ? `${selectedLocation.city}, ${selectedLocation.country}`
                  : `${selectedLocation.city}, ${selectedLocation.state}, ${selectedLocation.country}`
                }
              </span>
            </div>
            <p className="text-xs text-orange-700 mt-2">
              This is how your location will appear to others
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-between pt-4">
          {onCancel && (
            <button
              onClick={onCancel}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Cancel
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={!selectedLocation}
            className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2 ml-auto"
          >
            <Check className="w-4 h-4" />
            <span>Save Location</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default LocationPicker