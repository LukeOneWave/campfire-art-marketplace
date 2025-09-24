import React, { useState, useRef } from 'react'
import ReactCrop, { Crop, PixelCrop } from 'react-image-crop'
import { Camera, Upload, RotateCw, Check, X, User } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'

import ImageUpload, { UploadedFile } from '../../ui/ImageUpload'
import { useImageUpload } from '../../../hooks/useImageUpload'

import 'react-image-crop/dist/ReactCrop.css'

interface ProfileImageUploadProps {
  currentImage?: string
  onUploadComplete?: (imageUrls: { original: string; small: string; medium: string; large: string }) => void
  onCancel?: () => void
  className?: string
  showPreview?: boolean
}

const ProfileImageUpload: React.FC<ProfileImageUploadProps> = ({
  currentImage,
  onUploadComplete,
  onCancel,
  className = '',
  showPreview = true
}) => {
  const [step, setStep] = useState<'upload' | 'crop' | 'preview'>('upload')
  const [crop, setCrop] = useState<Crop>({
    unit: '%',
    width: 90,
    height: 90,
    x: 5,
    y: 5
  })
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>()
  const [rotation, setRotation] = useState(0)
  const [previewUrl, setPreviewUrl] = useState<string>('')

  const imgRef = useRef<HTMLImageElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const imageUpload = useImageUpload({
    maxFiles: 1,
    maxSize: 2 * 1024 * 1024, // 2MB for profile images
    variant: 'profile'
  })

  // Handle file selection from ImageUpload
  const handleFilesSelected = (files: UploadedFile[]) => {
    if (files.length > 0) {
      imageUpload.addFiles(files)
      setStep('crop')
    }
  }

  // Generate cropped image
  const getCroppedImg = async (
    image: HTMLImageElement,
    crop: PixelCrop,
    rotation: number = 0
  ): Promise<Blob | null> => {
    const canvas = canvasRef.current
    if (!canvas || !crop.width || !crop.height) return null

    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    const scaleX = image.naturalWidth / image.width
    const scaleY = image.naturalHeight / image.height

    // Set canvas size to match crop
    canvas.width = crop.width
    canvas.height = crop.height

    // Clear canvas
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Save context state
    ctx.save()

    // Translate to center of crop area
    ctx.translate(canvas.width / 2, canvas.height / 2)

    // Apply rotation
    ctx.rotate((rotation * Math.PI) / 180)

    // Draw image
    ctx.drawImage(
      image,
      crop.x * scaleX,
      crop.y * scaleY,
      crop.width * scaleX,
      crop.height * scaleY,
      -crop.width / 2,
      -crop.height / 2,
      crop.width,
      crop.height
    )

    // Restore context state
    ctx.restore()

    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        resolve(blob)
      }, 'image/jpeg', 0.9)
    })
  }

  // Handle crop completion
  const handleCropComplete = async () => {
    if (!imgRef.current || !completedCrop) return

    try {
      const croppedBlob = await getCroppedImg(imgRef.current, completedCrop, rotation)
      if (!croppedBlob) {
        toast.error('Failed to crop image')
        return
      }

      // Create preview URL
      const previewUrl = URL.createObjectURL(croppedBlob)
      setPreviewUrl(previewUrl)

      // Update the uploaded file with cropped version
      if (imageUpload.files[0]) {
        const croppedFile = new File([croppedBlob], imageUpload.files[0].file.name, {
          type: 'image/jpeg',
          lastModified: Date.now()
        })

        // Remove old file and add cropped version
        imageUpload.removeFile(imageUpload.files[0].id)
        const newUploadedFile: UploadedFile = {
          file: croppedFile,
          preview: previewUrl,
          id: Math.random().toString(36).substring(7),
          progress: 0,
          status: 'pending'
        }
        imageUpload.addFiles([newUploadedFile])
      }

      setStep('preview')
    } catch (error) {
      console.error('Error cropping image:', error)
      toast.error('Failed to crop image')
    }
  }

  // Handle upload
  const handleUpload = async () => {
    try {
      const result = await imageUpload.uploadProfileImage()
      if (result && result.images) {
        onUploadComplete?.(result.images)
        toast.success('Profile image updated successfully!')
      }
    } catch (error) {
      console.error('Upload error:', error)
      toast.error('Failed to upload profile image')
    }
  }

  // Handle reset
  const handleReset = () => {
    imageUpload.clearFiles()
    setStep('upload')
    setCrop({
      unit: '%',
      width: 90,
      height: 90,
      x: 5,
      y: 5
    })
    setRotation(0)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl('')
    }
  }

  return (
    <div className={`max-w-md mx-auto bg-white rounded-xl shadow-sm border ${className}`}>
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Camera className="w-6 h-6 text-orange-600" />
            <h3 className="text-lg font-semibold">Profile Picture</h3>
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

        {/* Current Profile Image */}
        {currentImage && step === 'upload' && (
          <div className="mb-6">
            <p className="text-sm text-gray-600 mb-3">Current Profile Picture</p>
            <div className="w-24 h-24 mx-auto">
              <img
                src={currentImage}
                alt="Current profile"
                className="w-full h-full rounded-full object-cover border-2 border-gray-200"
              />
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* Step 1: Upload */}
          {step === 'upload' && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <ImageUpload
                onFilesSelected={handleFilesSelected}
                onFileRemove={() => {}}
                maxFiles={1}
                maxSize={2 * 1024 * 1024}
                variant="profile"
                existingFiles={imageUpload.files}
                disabled={imageUpload.isUploading}
              />
            </motion.div>
          )}

          {/* Step 2: Crop */}
          {step === 'crop' && imageUpload.files[0] && (
            <motion.div
              key="crop"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <div className="text-center mb-4">
                <h4 className="font-medium mb-2">Adjust Your Photo</h4>
                <p className="text-sm text-gray-600">
                  Position and crop your image for the best profile picture
                </p>
              </div>

              <div className="relative">
                <ReactCrop
                  crop={crop}
                  onChange={(c) => setCrop(c)}
                  onComplete={(c) => setCompletedCrop(c)}
                  aspect={1}
                  circularCrop
                  className="max-w-full"
                >
                  <img
                    ref={imgRef}
                    src={imageUpload.files[0].preview}
                    alt="Crop preview"
                    style={{
                      transform: `rotate(${rotation}deg)`,
                      maxWidth: '100%',
                      maxHeight: '300px'
                    }}
                    onLoad={() => {
                      // Set initial crop to center
                      const img = imgRef.current
                      if (img) {
                        const centerCrop: Crop = {
                          unit: '%',
                          width: 80,
                          height: 80,
                          x: 10,
                          y: 10
                        }
                        setCrop(centerCrop)
                      }
                    }}
                  />
                </ReactCrop>

                {/* Hidden canvas for cropping */}
                <canvas
                  ref={canvasRef}
                  style={{ display: 'none' }}
                />
              </div>

              {/* Rotation Control */}
              <div className="flex items-center justify-center space-x-4">
                <button
                  type="button"
                  onClick={() => setRotation((prev) => prev - 90)}
                  className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                >
                  <RotateCw className="w-4 h-4 transform scale-x-[-1]" />
                </button>
                <span className="text-sm text-gray-500">
                  Rotation: {rotation}°
                </span>
                <button
                  type="button"
                  onClick={() => setRotation((prev) => prev + 90)}
                  className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
              </div>

              {/* Actions */}
              <div className="flex justify-between pt-4">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCropComplete}
                  disabled={!completedCrop}
                  className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors"
                >
                  Apply Crop
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Preview & Upload */}
          {step === 'preview' && (
            <motion.div
              key="preview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center space-y-6"
            >
              <div>
                <h4 className="font-medium mb-2">Preview</h4>
                <p className="text-sm text-gray-600 mb-4">
                  How your profile picture will appear
                </p>
              </div>

              {/* Preview Sizes */}
              <div className="space-y-6">
                <div className="flex items-center justify-center space-x-6">
                  {/* Large Preview */}
                  <div className="text-center">
                    <div className="w-20 h-20 mx-auto mb-2 rounded-full overflow-hidden border-2 border-gray-200">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt="Large preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                          <User className="w-8 h-8 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">Large</p>
                  </div>

                  {/* Medium Preview */}
                  <div className="text-center">
                    <div className="w-12 h-12 mx-auto mb-2 rounded-full overflow-hidden border-2 border-gray-200">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt="Medium preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                          <User className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">Medium</p>
                  </div>

                  {/* Small Preview */}
                  <div className="text-center">
                    <div className="w-8 h-8 mx-auto mb-2 rounded-full overflow-hidden border-2 border-gray-200">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt="Small preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                          <User className="w-3 h-3 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">Small</p>
                  </div>
                </div>
              </div>

              {/* Upload Progress */}
              {imageUpload.isUploading && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-center space-x-3">
                    <Upload className="w-5 h-5 text-blue-600 animate-pulse" />
                    <div>
                      <p className="text-blue-800 font-medium">Uploading...</p>
                      <p className="text-blue-600 text-sm">
                        {Math.round(imageUpload.totalProgress)}% complete
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-between pt-4">
                <button
                  type="button"
                  onClick={() => setStep('crop')}
                  disabled={imageUpload.isUploading}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors disabled:opacity-50"
                >
                  Edit Crop
                </button>
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={imageUpload.isUploading || !imageUpload.files[0]}
                  className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors flex items-center space-x-2"
                >
                  <Check className="w-4 h-4" />
                  <span>{imageUpload.isUploading ? 'Uploading...' : 'Save Picture'}</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export default ProfileImageUpload