import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Image as ImageIcon,
  Plus,
  Eye,
  Heart,
  Share2,
  ExternalLink,
  X,
  ChevronLeft,
  ChevronRight,
  Upload
} from 'lucide-react'

interface PortfolioSectionProps {
  portfolioItems: string[]
  isOwner: boolean
  userId: string
}

const PortfolioSection: React.FC<PortfolioSectionProps> = ({
  portfolioItems,
  isOwner,
  userId
}) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)

  const openLightbox = (imageUrl: string, index: number) => {
    setSelectedImage(imageUrl)
    setCurrentIndex(index)
  }

  const closeLightbox = () => {
    setSelectedImage(null)
  }

  const navigateImage = (direction: 'prev' | 'next') => {
    if (direction === 'next' && currentIndex < portfolioItems.length - 1) {
      const newIndex = currentIndex + 1
      setCurrentIndex(newIndex)
      setSelectedImage(portfolioItems[newIndex])
    } else if (direction === 'prev' && currentIndex > 0) {
      const newIndex = currentIndex - 1
      setCurrentIndex(newIndex)
      setSelectedImage(portfolioItems[newIndex])
    }
  }

  const handleUploadClick = () => {
    // In a real app, this would trigger an upload modal or redirect to upload page
    console.log('Upload new artwork')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-sm border p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <ImageIcon className="w-6 h-6 text-orange-600" />
          <h2 className="text-xl font-semibold">Portfolio</h2>
          <span className="text-sm text-gray-500">({portfolioItems.length})</span>
        </div>
        {isOwner && (
          <button
            onClick={handleUploadClick}
            className="flex items-center space-x-2 bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Artwork</span>
          </button>
        )}
      </div>

      {portfolioItems.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
          <ImageIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {isOwner ? 'Add Your First Artwork' : 'No Artwork Yet'}
          </h3>
          <p className="text-gray-600 mb-4">
            {isOwner
              ? 'Start building your portfolio by uploading your artwork'
              : 'This artist hasn\'t uploaded any artwork yet'
            }
          </p>
          {isOwner && (
            <button
              onClick={handleUploadClick}
              className="flex items-center space-x-2 bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 transition-colors mx-auto"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Artwork</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Portfolio Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {portfolioItems.map((imageUrl, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                className="group relative aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer"
                onClick={() => openLightbox(imageUrl, index)}
              >
                <img
                  src={imageUrl}
                  alt={`Portfolio item ${index + 1}`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />

                {/* Overlay */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all duration-300 flex items-center justify-center">
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center space-x-3">
                    <button className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors">
                      <Eye className="w-4 h-4 text-gray-700" />
                    </button>
                    <button className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors">
                      <Heart className="w-4 h-4 text-gray-700" />
                    </button>
                    <button className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors">
                      <Share2 className="w-4 h-4 text-gray-700" />
                    </button>
                  </div>
                </div>

                {/* Image number indicator */}
                <div className="absolute top-3 left-3 bg-black bg-opacity-50 text-white px-2 py-1 rounded-full text-xs">
                  {index + 1}
                </div>
              </motion.div>
            ))}
          </div>

          {/* View All Link */}
          {portfolioItems.length > 6 && (
            <div className="text-center mt-6">
              <button className="flex items-center space-x-2 text-orange-600 hover:text-orange-700 font-medium mx-auto">
                <span>View All Artwork ({portfolioItems.length})</span>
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

              {currentIndex < portfolioItems.length - 1 && (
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
                alt={`Portfolio item ${currentIndex + 1}`}
                className="max-w-full max-h-full object-contain"
                onClick={(e) => e.stopPropagation()}
              />

              {/* Image Counter */}
              <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-white bg-opacity-20 text-white px-4 py-2 rounded-full text-sm">
                {currentIndex + 1} of {portfolioItems.length}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default PortfolioSection