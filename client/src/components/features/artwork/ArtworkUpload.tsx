import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { motion, AnimatePresence } from 'framer-motion'
import { Save, X, Upload, Image as ImageIcon, DollarSign, Tag, Palette, Calendar } from 'lucide-react'
import toast from 'react-hot-toast'

import ImageUpload, { UploadedFile } from '../../ui/ImageUpload'
import { useImageUpload } from '../../../hooks/useImageUpload'

interface ArtworkFormData {
  title: string
  description: string
  category: string
  tags: string
  price: number
  medium: string
  dimensions?: {
    width: number
    height: number
    depth?: number
    unit: 'cm' | 'in'
  }
  yearCreated?: number
  isAvailable: boolean
}

interface ArtworkUploadProps {
  artworkId?: string
  initialData?: Partial<ArtworkFormData>
  existingImages?: string[]
  onSave?: (data: ArtworkFormData, images: UploadedFile[]) => void
  onCancel?: () => void
  isEditing?: boolean
  className?: string
}

const categories = [
  'painting',
  'sculpture',
  'photography',
  'digital',
  'mixed_media',
  'drawing',
  'printmaking',
  'textile',
  'ceramics',
  'jewelry',
  'other'
]

const ArtworkUpload: React.FC<ArtworkUploadProps> = ({
  artworkId,
  initialData,
  existingImages = [],
  onSave,
  onCancel,
  isEditing = false,
  className = ''
}) => {
  const [currentStep, setCurrentStep] = useState<'images' | 'details'>('images')
  const [showDimensions, setShowDimensions] = useState(!!initialData?.dimensions)

  // Image upload hook
  const imageUpload = useImageUpload({
    maxFiles: 5,
    maxSize: 10 * 1024 * 1024,
    variant: 'artwork'
  })

  // Form handling
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid }
  } = useForm<ArtworkFormData>({
    defaultValues: {
      title: '',
      description: '',
      category: 'painting',
      tags: '',
      price: 0,
      medium: '',
      yearCreated: new Date().getFullYear(),
      isAvailable: true,
      ...initialData
    },
    mode: 'onChange'
  })

  const watchedCategory = watch('category')
  const watchedTags = watch('tags')

  // Handle form submission
  const onSubmit = async (data: ArtworkFormData) => {
    if (imageUpload.files.length === 0 && existingImages.length === 0) {
      toast.error('Please add at least one image')
      setCurrentStep('images')
      return
    }

    // Process tags
    const processedData = {
      ...data,
      tags: data.tags.split(',').map(tag => tag.trim()).filter(Boolean).join(',')
    }

    if (artworkId && imageUpload.files.length > 0) {
      // Upload new images if we have an artwork ID
      const uploadResult = await imageUpload.uploadArtworkImages(artworkId)
      if (!uploadResult) {
        return
      }
    }

    onSave?.(processedData, imageUpload.files)
  }

  // Handle tag input
  const handleTagInput = (value: string) => {
    // Auto-format tags as user types
    const formatted = value
      .split(',')
      .map(tag => tag.trim().toLowerCase())
      .join(', ')
    setValue('tags', formatted)
  }

  // Get suggested tags based on category
  const getSuggestedTags = (category: string): string[] => {
    const tagSuggestions: Record<string, string[]> = {
      painting: ['oil', 'acrylic', 'watercolor', 'abstract', 'realistic', 'landscape', 'portrait'],
      sculpture: ['bronze', 'marble', 'clay', 'wood', 'metal', 'modern', 'figurative'],
      photography: ['portrait', 'landscape', 'street', 'nature', 'black-white', 'color', 'digital'],
      digital: ['illustration', 'concept-art', '3d', '2d', 'fantasy', 'sci-fi', 'character-design'],
      drawing: ['pencil', 'charcoal', 'ink', 'pastel', 'sketch', 'realistic', 'abstract']
    }
    return tagSuggestions[category] || []
  }

  const steps = [
    {
      id: 'images' as const,
      title: 'Upload Images',
      icon: ImageIcon,
      description: 'Add photos of your artwork'
    },
    {
      id: 'details' as const,
      title: 'Artwork Details',
      icon: Tag,
      description: 'Provide information about your piece'
    }
  ]

  return (
    <div className={`max-w-4xl mx-auto bg-white rounded-xl shadow-sm border ${className}`}>
      {/* Header */}
      <div className="p-6 border-b">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900">
            {isEditing ? 'Edit Artwork' : 'Add New Artwork'}
          </h2>
          {onCancel && (
            <button
              onClick={onCancel}
              className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Step Indicator */}
        <div className="flex items-center space-x-4">
          {steps.map((step, index) => {
            const Icon = step.icon
            const isActive = step.id === currentStep
            const isCompleted = step.id === 'images'
              ? imageUpload.files.length > 0 || existingImages.length > 0
              : false

            return (
              <div key={step.id} className="flex items-center">
                <button
                  onClick={() => setCurrentStep(step.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-orange-100 text-orange-700 border border-orange-200'
                      : isCompleted
                      ? 'bg-green-100 text-green-700 border border-green-200'
                      : 'bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm font-medium">{step.title}</span>
                </button>
                {index < steps.length - 1 && (
                  <div className="w-8 h-0.5 bg-gray-200 mx-2" />
                )}
              </div>
            )
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="p-6">
        <AnimatePresence mode="wait">
          {currentStep === 'images' && (
            <motion.div
              key="images"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div>
                <h3 className="text-lg font-semibold mb-2">Upload Artwork Images</h3>
                <p className="text-gray-600 mb-4">
                  Add up to 5 high-quality images of your artwork. The first image will be used as the main thumbnail.
                </p>
              </div>

              <ImageUpload
                onFilesSelected={imageUpload.addFiles}
                onFileRemove={imageUpload.removeFile}
                maxFiles={5}
                maxSize={10 * 1024 * 1024}
                variant="artwork"
                existingFiles={imageUpload.files}
                disabled={imageUpload.isUploading}
              />

              {imageUpload.isUploading && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center space-x-3">
                    <Upload className="w-5 h-5 text-blue-600 animate-pulse" />
                    <div>
                      <p className="text-blue-800 font-medium">Uploading images...</p>
                      <p className="text-blue-600 text-sm">
                        {Math.round(imageUpload.totalProgress)}% complete
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setCurrentStep('details')}
                  disabled={imageUpload.files.length === 0 && existingImages.length === 0}
                  className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Continue to Details
                </button>
              </div>
            </motion.div>
          )}

          {currentStep === 'details' && (
            <motion.div
              key="details"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div>
                <h3 className="text-lg font-semibold mb-2">Artwork Details</h3>
                <p className="text-gray-600 mb-4">
                  Provide detailed information about your artwork to help buyers understand and find your piece.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Column */}
                <div className="space-y-4">
                  {/* Title */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Title *
                    </label>
                    <input
                      type="text"
                      {...register('title', { required: 'Title is required' })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="Enter artwork title"
                    />
                    {errors.title && (
                      <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>
                    )}
                  </div>

                  {/* Category */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Category *
                    </label>
                    <select
                      {...register('category', { required: 'Category is required' })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                    >
                      {categories.map(category => (
                        <option key={category} value={category}>
                          {category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Medium */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Medium *
                    </label>
                    <input
                      type="text"
                      {...register('medium', { required: 'Medium is required' })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="e.g., Oil on canvas, Digital illustration"
                    />
                    {errors.medium && (
                      <p className="text-red-500 text-sm mt-1">{errors.medium.message}</p>
                    )}
                  </div>

                  {/* Price */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Price ($) *
                    </label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        {...register('price', {
                          required: 'Price is required',
                          min: { value: 0, message: 'Price cannot be negative' }
                        })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                        placeholder="0.00"
                      />
                    </div>
                    {errors.price && (
                      <p className="text-red-500 text-sm mt-1">{errors.price.message}</p>
                    )}
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-4">
                  {/* Description */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description *
                    </label>
                    <textarea
                      rows={4}
                      {...register('description', { required: 'Description is required' })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 resize-none"
                      placeholder="Describe your artwork, inspiration, technique..."
                    />
                    {errors.description && (
                      <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>
                    )}
                  </div>

                  {/* Tags */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tags
                    </label>
                    <input
                      type="text"
                      {...register('tags')}
                      onChange={(e) => handleTagInput(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                      placeholder="abstract, colorful, nature..."
                    />
                    <div className="flex flex-wrap gap-1 mt-2">
                      {getSuggestedTags(watchedCategory).map(tag => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            const currentTags = watchedTags ? watchedTags.split(',').map(t => t.trim()) : []
                            if (!currentTags.includes(tag)) {
                              const newTags = [...currentTags, tag].filter(Boolean).join(', ')
                              setValue('tags', newTags)
                            }
                          }}
                          className="px-2 py-1 text-xs bg-orange-100 text-orange-700 rounded hover:bg-orange-200 transition-colors"
                        >
                          +{tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Year Created */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Year Created
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                      <input
                        type="number"
                        min="1000"
                        max={new Date().getFullYear()}
                        {...register('yearCreated')}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                        placeholder={new Date().getFullYear().toString()}
                      />
                    </div>
                  </div>

                  {/* Dimensions Toggle */}
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={showDimensions}
                        onChange={(e) => setShowDimensions(e.target.checked)}
                        className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">Add dimensions</span>
                    </label>
                  </div>

                  {/* Dimensions */}
                  <AnimatePresence>
                    {showDimensions && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-3"
                      >
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Width</label>
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              {...register('dimensions.width')}
                              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-orange-500"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Height</label>
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              {...register('dimensions.height')}
                              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-orange-500"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Depth</label>
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              {...register('dimensions.depth')}
                              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-orange-500"
                            />
                          </div>
                        </div>
                        <div>
                          <select
                            {...register('dimensions.unit')}
                            className="px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-orange-500"
                          >
                            <option value="cm">Centimeters</option>
                            <option value="in">Inches</option>
                          </select>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Availability */}
                  <div>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        {...register('isAvailable')}
                        className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">Available for purchase</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-6 border-t">
                <button
                  type="button"
                  onClick={() => setCurrentStep('images')}
                  className="text-gray-600 hover:text-gray-800 transition-colors"
                >
                  ← Back to Images
                </button>

                <div className="flex space-x-3">
                  {onCancel && (
                    <button
                      type="button"
                      onClick={onCancel}
                      className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={!isValid || imageUpload.isUploading}
                    className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isEditing ? 'Update Artwork' : 'Save Artwork'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </form>
    </div>
  )
}

export default ArtworkUpload