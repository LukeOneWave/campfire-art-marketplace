import React, { useState, useCallback, useRef } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, Image as ImageIcon, AlertCircle, Check } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'

export interface UploadedFile {
  file: File
  preview: string
  id: string
  progress: number
  status: 'pending' | 'uploading' | 'completed' | 'error'
  error?: string
}

interface ImageUploadProps {
  onFilesSelected: (files: UploadedFile[]) => void
  onFileRemove: (id: string) => void
  maxFiles?: number
  maxSize?: number
  acceptedTypes?: string[]
  className?: string
  variant?: 'artwork' | 'profile'
  existingFiles?: UploadedFile[]
  disabled?: boolean
}

const ImageUpload: React.FC<ImageUploadProps> = ({
  onFilesSelected,
  onFileRemove,
  maxFiles = 5,
  maxSize = 10 * 1024 * 1024, // 10MB
  acceptedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/svg+xml'],
  className = '',
  variant = 'artwork',
  existingFiles = [],
  disabled = false
}) => {
  const [isDragActive, setIsDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const validateFile = useCallback((file: File): string | null => {
    if (!acceptedTypes.includes(file.type)) {
      return `File type not supported. Allowed types: ${acceptedTypes.map(t => t.split('/')[1]).join(', ')}`
    }
    if (file.size > maxSize) {
      const maxSizeMB = maxSize / (1024 * 1024)
      return `File size too large. Maximum size: ${maxSizeMB}MB`
    }
    return null
  }, [acceptedTypes, maxSize])

  const createUploadedFile = useCallback((file: File): UploadedFile => {
    return {
      file,
      preview: URL.createObjectURL(file),
      id: Math.random().toString(36).substring(7),
      progress: 0,
      status: 'pending'
    }
  }, [])

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (disabled) return

    const currentFileCount = existingFiles.length
    const availableSlots = maxFiles - currentFileCount

    if (acceptedFiles.length > availableSlots) {
      toast.error(`Can only upload ${availableSlots} more file${availableSlots !== 1 ? 's' : ''}`)
      return
    }

    const validFiles: UploadedFile[] = []
    const errors: string[] = []

    acceptedFiles.forEach(file => {
      const error = validateFile(file)
      if (error) {
        errors.push(`${file.name}: ${error}`)
      } else {
        validFiles.push(createUploadedFile(file))
      }
    })

    if (errors.length > 0) {
      toast.error(`Upload errors:\n${errors.join('\n')}`)
    }

    if (validFiles.length > 0) {
      onFilesSelected(validFiles)
    }
  }, [disabled, existingFiles.length, maxFiles, validateFile, createUploadedFile, onFilesSelected])

  const { getRootProps, getInputProps, isDragActive: dropzoneActive } = useDropzone({
    onDrop,
    accept: acceptedTypes.reduce((acc, type) => {
      acc[type] = []
      return acc
    }, {} as Record<string, string[]>),
    maxFiles: maxFiles - existingFiles.length,
    maxSize,
    disabled,
    onDragEnter: () => setIsDragActive(true),
    onDragLeave: () => setIsDragActive(false),
    onDropAccepted: () => setIsDragActive(false),
    onDropRejected: () => setIsDragActive(false)
  })

  const handleRemoveFile = useCallback((id: string) => {
    const file = existingFiles.find(f => f.id === id)
    if (file) {
      URL.revokeObjectURL(file.preview)
    }
    onFileRemove(id)
  }, [existingFiles, onFileRemove])

  const handleManualSelect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const isProfileUpload = variant === 'profile'
  const canUploadMore = existingFiles.length < maxFiles

  return (
    <div className={`w-full ${className}`}>
      {/* Drop Zone */}
      <AnimatePresence>
        {canUploadMore && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            {...getRootProps()}
            className={`
              relative border-2 border-dashed rounded-lg p-6 transition-all duration-200
              ${isDragActive || dropzoneActive
                ? 'border-orange-400 bg-orange-50'
                : 'border-gray-300 bg-gray-50 hover:border-gray-400 hover:bg-gray-100'
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              ${isProfileUpload ? 'aspect-square max-w-xs mx-auto' : ''}
            `}
          >
            <input {...getInputProps()} ref={fileInputRef} />
            <div className="text-center">
              {isDragActive || dropzoneActive ? (
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  className="text-orange-500"
                >
                  <Upload className="w-12 h-12 mx-auto mb-4" />
                  <p className="text-lg font-medium">Drop files here</p>
                </motion.div>
              ) : (
                <div className="text-gray-600">
                  <ImageIcon className="w-12 h-12 mx-auto mb-4" />
                  <p className="text-lg font-medium mb-2">
                    {isProfileUpload ? 'Upload Profile Image' : 'Upload Images'}
                  </p>
                  <p className="text-sm">
                    Drag and drop files here, or{' '}
                    <button
                      type="button"
                      onClick={handleManualSelect}
                      className="text-orange-500 underline hover:text-orange-600"
                    >
                      browse
                    </button>
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    {acceptedTypes.map(t => t.split('/')[1].toUpperCase()).join(', ')} up to {Math.round(maxSize / (1024 * 1024))}MB
                    {!isProfileUpload && ` • Max ${maxFiles} files`}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* File Preview Grid */}
      {existingFiles.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`
            mt-6 grid gap-4
            ${isProfileUpload
              ? 'grid-cols-1 max-w-xs mx-auto'
              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
            }
          `}
        >
          {existingFiles.map((uploadedFile) => (
            <motion.div
              key={uploadedFile.id}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="relative group bg-white rounded-lg shadow-sm border overflow-hidden"
            >
              {/* Image Preview */}
              <div className={`relative ${isProfileUpload ? 'aspect-square' : 'aspect-video'} bg-gray-100`}>
                <img
                  src={uploadedFile.preview}
                  alt="Upload preview"
                  className={`w-full h-full object-cover ${
                    isProfileUpload ? 'rounded-full' : ''
                  }`}
                />

                {/* Progress Overlay */}
                {uploadedFile.status === 'uploading' && (
                  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <div className="text-center">
                      <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                      <p className="text-white text-sm">{uploadedFile.progress}%</p>
                    </div>
                  </div>
                )}

                {/* Status Indicators */}
                <div className="absolute top-2 right-2">
                  {uploadedFile.status === 'completed' && (
                    <div className="bg-green-500 text-white p-1 rounded-full">
                      <Check className="w-4 h-4" />
                    </div>
                  )}
                  {uploadedFile.status === 'error' && (
                    <div className="bg-red-500 text-white p-1 rounded-full">
                      <AlertCircle className="w-4 h-4" />
                    </div>
                  )}
                </div>

                {/* Remove Button */}
                <button
                  onClick={() => handleRemoveFile(uploadedFile.id)}
                  disabled={disabled}
                  className="absolute top-2 left-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* File Info */}
              <div className="p-3">
                <p className="text-sm font-medium truncate">{uploadedFile.file.name}</p>
                <p className="text-xs text-gray-500">
                  {(uploadedFile.file.size / (1024 * 1024)).toFixed(1)} MB
                </p>
                {uploadedFile.error && (
                  <p className="text-xs text-red-500 mt-1">{uploadedFile.error}</p>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Upload Summary */}
      {existingFiles.length > 0 && (
        <div className="mt-4 text-center text-sm text-gray-500">
          {existingFiles.length} of {maxFiles} files
          {existingFiles.length === maxFiles && ' (Maximum reached)'}
        </div>
      )}
    </div>
  )
}

export default ImageUpload