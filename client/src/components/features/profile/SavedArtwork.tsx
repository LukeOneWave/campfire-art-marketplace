import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Heart,
  Eye,
  Share2,
  ExternalLink,
  Filter,
  Grid,
  List,
  Search,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'

interface SavedArtworkProps {
  savedArtworks: string[]
  isOwner: boolean
}

const SavedArtwork: React.FC<SavedArtworkProps> = ({
  savedArtworks,
  isOwner
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [filterOpen, setFilterOpen] = useState(false)

  // Mock data for demonstration - in real app, this would come from API
  const mockSavedArtworks = savedArtworks.slice(0, 6).map((artwork, index) => ({
    id: `artwork-${index}`,
    imageUrl: `https://picsum.photos/400/400?random=${index}`,
    title: `Artwork ${index + 1}`,
    artist: `Artist ${index + 1}`,
    price: Math.floor(Math.random() * 5000) + 500,
    medium: ['Oil on Canvas', 'Digital Art', 'Watercolor', 'Acrylic'][Math.floor(Math.random() * 4)],
    size: `${Math.floor(Math.random() * 50) + 20}" × ${Math.floor(Math.random() * 50) + 20}"`,
    savedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
  }))

  const openLightbox = (imageUrl: string, index: number) => {
    setSelectedImage(imageUrl)
    setCurrentIndex(index)
  }

  const closeLightbox = () => {
    setSelectedImage(null)
  }

  const navigateImage = (direction: 'prev' | 'next') => {
    if (direction === 'next' && currentIndex < mockSavedArtworks.length - 1) {
      const newIndex = currentIndex + 1
      setCurrentIndex(newIndex)
      setSelectedImage(mockSavedArtworks[newIndex].imageUrl)
    } else if (direction === 'prev' && currentIndex > 0) {
      const newIndex = currentIndex - 1
      setCurrentIndex(newIndex)
      setSelectedImage(mockSavedArtworks[newIndex].imageUrl)
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price)
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-sm border p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <Heart className="w-6 h-6 text-orange-600" />
          <h2 className="text-xl font-semibold">
            {isOwner ? 'Your Saved Artwork' : 'Liked Artwork'}
          </h2>
          <span className="text-sm text-gray-500">({mockSavedArtworks.length})</span>
        </div>

        <div className="flex items-center space-x-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search saved..."
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
          </div>

          {/* Filters */}
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className={`p-2 rounded-lg transition-colors ${
              filterOpen ? 'bg-orange-100 text-orange-600' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Filter className="w-4 h-4" />
          </button>

          {/* View Mode Toggle */}
          <div className="flex items-center bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1 rounded ${
                viewMode === 'grid' ? 'bg-white text-orange-600 shadow-sm' : 'text-gray-600'
              }`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1 rounded ${
                viewMode === 'list' ? 'bg-white text-orange-600 shadow-sm' : 'text-gray-600'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      <AnimatePresence>
        {filterOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6 p-4 bg-gray-50 rounded-lg border"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Medium</label>
                <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  <option>All Mediums</option>
                  <option>Oil on Canvas</option>
                  <option>Digital Art</option>
                  <option>Watercolor</option>
                  <option>Acrylic</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Price Range</label>
                <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  <option>All Prices</option>
                  <option>Under $1,000</option>
                  <option>$1,000 - $5,000</option>
                  <option>Over $5,000</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date Saved</label>
                <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                  <option>All Time</option>
                  <option>Last Week</option>
                  <option>Last Month</option>
                  <option>Last Year</option>
                </select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {mockSavedArtworks.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
          <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {isOwner ? 'No Saved Artwork Yet' : 'No Liked Artwork'}
          </h3>
          <p className="text-gray-600 mb-4">
            {isOwner
              ? 'Start saving artwork that catches your eye to build your wishlist'
              : 'This collector hasn\'t saved any artwork yet'
            }
          </p>
          {isOwner && (
            <button className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 transition-colors">
              Discover Artwork
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Grid View */}
          {viewMode === 'grid' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {mockSavedArtworks.map((artwork, index) => (
                <motion.div
                  key={artwork.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="group relative bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
                >
                  <div
                    className="aspect-square bg-gray-100 cursor-pointer"
                    onClick={() => openLightbox(artwork.imageUrl, index)}
                  >
                    <img
                      src={artwork.imageUrl}
                      alt={artwork.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />

                    {/* Overlay */}
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all duration-300 flex items-center justify-center">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center space-x-3">
                        <button className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors">
                          <Eye className="w-4 h-4 text-gray-700" />
                        </button>
                        <button className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors">
                          <Share2 className="w-4 h-4 text-gray-700" />
                        </button>
                        <button className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors">
                          <Heart className="w-4 h-4 text-red-600 fill-current" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-4">
                    <h3 className="font-medium text-gray-900 mb-1">{artwork.title}</h3>
                    <p className="text-sm text-gray-600 mb-2">by {artwork.artist}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-orange-600 font-semibold">
                        {formatPrice(artwork.price)}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatDate(artwork.savedAt)}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* List View */}
          {viewMode === 'list' && (
            <div className="space-y-4">
              {mockSavedArtworks.map((artwork, index) => (
                <motion.div
                  key={artwork.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div
                    className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden cursor-pointer flex-shrink-0"
                    onClick={() => openLightbox(artwork.imageUrl, index)}
                  >
                    <img
                      src={artwork.imageUrl}
                      alt={artwork.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{artwork.title}</h3>
                    <p className="text-sm text-gray-600">by {artwork.artist}</p>
                    <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                      <span>{artwork.medium}</span>
                      <span>{artwork.size}</span>
                      <span>Saved {formatDate(artwork.savedAt)}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-orange-600 font-semibold">
                      {formatPrice(artwork.price)}
                    </p>
                    <div className="flex items-center space-x-2 mt-2">
                      <button className="p-1 text-gray-400 hover:text-gray-600 rounded">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button className="p-1 text-gray-400 hover:text-gray-600 rounded">
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button className="p-1 text-red-600 rounded">
                        <Heart className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* View All Button */}
          {mockSavedArtworks.length >= 6 && (
            <div className="text-center mt-6">
              <button className="flex items-center space-x-2 text-orange-600 hover:text-orange-700 font-medium mx-auto">
                <span>View All Saved Artwork</span>
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Lightbox */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50"
            onClick={closeLightbox}
          >
            <div className="relative max-w-4xl max-h-4xl w-full h-full p-4 flex items-center justify-center">
              {/* Close Button */}
              <button
                onClick={closeLightbox}
                className="absolute top-6 right-6 p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full text-white z-10"
              >
                <X className="w-6 h-6" />
              </button>

              {/* Navigation Buttons */}
              {currentIndex > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    navigateImage('prev')
                  }}
                  className="absolute left-6 top-1/2 transform -translate-y-1/2 p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full text-white z-10"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              {currentIndex < mockSavedArtworks.length - 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    navigateImage('next')
                  }}
                  className="absolute right-6 top-1/2 transform -translate-y-1/2 p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full text-white z-10"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}

              {/* Image */}
              <motion.img
                key={selectedImage}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                src={selectedImage}
                alt={`Saved artwork ${currentIndex + 1}`}
                className="max-w-full max-h-full object-contain"
                onClick={(e) => e.stopPropagation()}
              />

              {/* Image Info */}
              <div className="absolute bottom-6 left-6 bg-white bg-opacity-90 text-gray-900 px-4 py-2 rounded-lg">
                <h3 className="font-medium">{mockSavedArtworks[currentIndex]?.title}</h3>
                <p className="text-sm text-gray-600">
                  by {mockSavedArtworks[currentIndex]?.artist}
                </p>
              </div>

              {/* Image Counter */}
              <div className="absolute bottom-6 right-6 bg-white bg-opacity-20 text-white px-4 py-2 rounded-full text-sm">
                {currentIndex + 1} of {mockSavedArtworks.length}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default SavedArtwork