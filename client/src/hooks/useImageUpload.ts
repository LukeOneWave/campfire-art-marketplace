import { useState, useCallback } from 'react'
import { UploadedFile } from '../components/ui/ImageUpload'
import { uploadService, UploadResponse } from '../services/uploadService'
import toast from 'react-hot-toast'

interface UseImageUploadOptions {
  maxFiles?: number
  maxSize?: number
  autoCompress?: boolean
  variant?: 'artwork' | 'profile'
}

interface UploadState {
  files: UploadedFile[]
  isUploading: boolean
  uploadProgress: Record<string, number>
  errors: Record<string, string>
}

export const useImageUpload = (options: UseImageUploadOptions = {}) => {
  const {
    maxFiles = 5,
    maxSize = 10 * 1024 * 1024,
    autoCompress = true,
    variant = 'artwork'
  } = options

  const [state, setState] = useState<UploadState>({
    files: [],
    isUploading: false,
    uploadProgress: {},
    errors: {}
  })

  // Add files to the upload queue
  const addFiles = useCallback((newFiles: UploadedFile[]) => {
    setState(prev => ({
      ...prev,
      files: [...prev.files, ...newFiles],
      errors: {}
    }))
  }, [])

  // Remove file from the upload queue
  const removeFile = useCallback((fileId: string) => {
    setState(prev => {
      const file = prev.files.find(f => f.id === fileId)
      if (file) {
        URL.revokeObjectURL(file.preview)
      }

      return {
        ...prev,
        files: prev.files.filter(f => f.id !== fileId),
        uploadProgress: Object.fromEntries(
          Object.entries(prev.uploadProgress).filter(([id]) => id !== fileId)
        ),
        errors: Object.fromEntries(
          Object.entries(prev.errors).filter(([id]) => id !== fileId)
        )
      }
    })
  }, [])

  // Update file status
  const updateFileStatus = useCallback((fileId: string, updates: Partial<UploadedFile>) => {
    setState(prev => ({
      ...prev,
      files: prev.files.map(file =>
        file.id === fileId ? { ...file, ...updates } : file
      )
    }))
  }, [])

  // Update upload progress
  const updateProgress = useCallback((fileId: string, progress: number) => {
    setState(prev => ({
      ...prev,
      uploadProgress: {
        ...prev.uploadProgress,
        [fileId]: progress
      }
    }))

    // Also update the file's progress
    updateFileStatus(fileId, { progress })
  }, [updateFileStatus])

  // Set upload error
  const setError = useCallback((fileId: string, error: string) => {
    setState(prev => ({
      ...prev,
      errors: {
        ...prev.errors,
        [fileId]: error
      }
    }))

    updateFileStatus(fileId, { status: 'error', error })
  }, [updateFileStatus])

  // Upload artwork images
  const uploadArtworkImages = useCallback(async (artworkId: string): Promise<UploadResponse | null> => {
    if (state.files.length === 0) {
      toast.error('No files to upload')
      return null
    }

    setState(prev => ({ ...prev, isUploading: true }))

    try {
      // Mark all files as uploading
      state.files.forEach(file => {
        updateFileStatus(file.id, { status: 'uploading' })
      })

      // Compress files if needed
      const filesToUpload = await Promise.all(
        state.files.map(async (uploadedFile) => {
          if (autoCompress && uploadedFile.file.type.startsWith('image/') && uploadedFile.file.type !== 'image/svg+xml') {
            try {
              const compressedFile = await uploadService.compressImage(uploadedFile.file)
              return { ...uploadedFile, file: compressedFile }
            } catch (error) {
              console.warn('Compression failed, using original file:', error)
              return uploadedFile
            }
          }
          return uploadedFile
        })
      )

      const response = await uploadService.uploadArtworkImages(
        filesToUpload,
        artworkId,
        (fileId, progress) => updateProgress(fileId, progress)
      )

      // Mark all files as completed
      state.files.forEach(file => {
        updateFileStatus(file.id, { status: 'completed', progress: 100 })
      })

      setState(prev => ({ ...prev, isUploading: false }))
      toast.success('Artwork images uploaded successfully!')

      return response
    } catch (error: any) {
      setState(prev => ({ ...prev, isUploading: false }))

      // Mark all files as error
      state.files.forEach(file => {
        setError(file.id, error.message)
      })

      toast.error(error.message || 'Failed to upload images')
      return null
    }
  }, [state.files, autoCompress, updateFileStatus, updateProgress, setError])

  // Upload profile image
  const uploadProfileImage = useCallback(async (): Promise<UploadResponse | null> => {
    if (state.files.length === 0) {
      toast.error('No file to upload')
      return null
    }

    const file = state.files[0]
    setState(prev => ({ ...prev, isUploading: true }))

    try {
      updateFileStatus(file.id, { status: 'uploading' })

      // Compress file if needed
      let fileToUpload = file
      if (autoCompress && file.file.type.startsWith('image/') && file.file.type !== 'image/svg+xml') {
        try {
          const compressedFile = await uploadService.compressImage(file.file, 800, 800, 0.9)
          fileToUpload = { ...file, file: compressedFile }
        } catch (error) {
          console.warn('Compression failed, using original file:', error)
        }
      }

      const response = await uploadService.uploadProfileImage(
        fileToUpload,
        (progress) => updateProgress(file.id, progress)
      )

      updateFileStatus(file.id, { status: 'completed', progress: 100 })
      setState(prev => ({ ...prev, isUploading: false }))
      toast.success('Profile image uploaded successfully!')

      return response
    } catch (error: any) {
      setState(prev => ({ ...prev, isUploading: false }))
      setError(file.id, error.message)
      toast.error(error.message || 'Failed to upload profile image')
      return null
    }
  }, [state.files, autoCompress, updateFileStatus, updateProgress, setError])

  // Clear all files
  const clearFiles = useCallback(() => {
    state.files.forEach(file => {
      URL.revokeObjectURL(file.preview)
    })
    setState({
      files: [],
      isUploading: false,
      uploadProgress: {},
      errors: {}
    })
  }, [state.files])

  // Validate files before adding
  const validateFiles = useCallback((files: File[]): { valid: File[]; invalid: Array<{ file: File; error: string }> } => {
    const valid: File[] = []
    const invalid: Array<{ file: File; error: string }> = []

    files.forEach(file => {
      const validation = uploadService.validateImageFile(file, maxSize)
      if (validation.isValid) {
        valid.push(file)
      } else {
        invalid.push({ file, error: validation.error || 'Invalid file' })
      }
    })

    return { valid, invalid }
  }, [maxSize])

  // Get upload statistics
  const hasCompleted = state.files.every(file => file.status === 'completed')
  const hasErrors = state.files.some(file => file.status === 'error')
  const canUploadMore = state.files.length < maxFiles
  const totalProgress = state.files.length > 0
    ? state.files.reduce((sum, file) => sum + file.progress, 0) / state.files.length
    : 0

  return {
    // State
    files: state.files,
    isUploading: state.isUploading,
    uploadProgress: state.uploadProgress,
    errors: state.errors,

    // Actions
    addFiles,
    removeFile,
    uploadArtworkImages,
    uploadProfileImage,
    clearFiles,
    validateFiles,

    // Computed
    hasCompleted,
    hasErrors,
    canUploadMore,
    totalProgress,
    fileCount: state.files.length,

    // Configuration
    maxFiles,
    maxSize,
    variant
  }
}