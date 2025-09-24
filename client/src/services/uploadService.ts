import axios from 'axios'
import { UploadedFile } from '../components/ui/ImageUpload'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

export interface UploadResponse {
  message: string
  images: Array<{
    original: string
    thumbnail?: string
    medium?: string
    large?: string
    small?: string
    public_id: string
    metadata?: any
  }>
  artwork?: any
  user?: any
}

export interface SignedUrlResponse {
  signedUrl: {
    signature: string
    timestamp: number
    api_key: string
    upload_url: string
  }
  uploadType: string
  folder: string
  publicId: string
}

class UploadService {
  private getAuthToken(): string | null {
    return localStorage.getItem('token')
  }

  private getAuthHeaders() {
    const token = this.getAuthToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  // Upload artwork images
  async uploadArtworkImages(
    files: UploadedFile[],
    artworkId: string,
    onProgress?: (fileId: string, progress: number) => void
  ): Promise<UploadResponse> {
    const formData = new FormData()

    files.forEach(uploadedFile => {
      formData.append('images', uploadedFile.file)
    })

    try {
      const response = await axios.post(
        `${API_URL}/upload/artwork/${artworkId}`,
        formData,
        {
          headers: {
            ...this.getAuthHeaders(),
            'Content-Type': 'multipart/form-data'
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total && onProgress) {
              const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
              // For multiple files, we'll use the first file's ID as a representative
              if (files.length > 0) {
                onProgress(files[0].id, progress)
              }
            }
          }
        }
      )

      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to upload artwork images')
    }
  }

  // Upload profile image
  async uploadProfileImage(
    file: UploadedFile,
    onProgress?: (progress: number) => void
  ): Promise<UploadResponse> {
    const formData = new FormData()
    formData.append('image', file.file)

    try {
      const response = await axios.post(
        `${API_URL}/upload/profile`,
        formData,
        {
          headers: {
            ...this.getAuthHeaders(),
            'Content-Type': 'multipart/form-data'
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total && onProgress) {
              const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
              onProgress(progress)
            }
          }
        }
      )

      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to upload profile image')
    }
  }

  // Get signed URL for direct upload to Cloudinary
  async getSignedUploadUrl(
    uploadType: 'artwork' | 'profile',
    artworkId?: string
  ): Promise<SignedUrlResponse> {
    try {
      const response = await axios.post(
        `${API_URL}/upload/signed-url`,
        {
          uploadType,
          artworkId
        },
        {
          headers: this.getAuthHeaders()
        }
      )

      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to get signed upload URL')
    }
  }

  // Direct upload to Cloudinary using signed URL
  async directUploadToCloudinary(
    file: File,
    signedUrlData: SignedUrlResponse['signedUrl'],
    onProgress?: (progress: number) => void
  ): Promise<any> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('signature', signedUrlData.signature)
    formData.append('timestamp', signedUrlData.timestamp.toString())
    formData.append('api_key', signedUrlData.api_key)

    try {
      const response = await axios.post(
        signedUrlData.upload_url,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total && onProgress) {
              const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
              onProgress(progress)
            }
          }
        }
      )

      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to upload to Cloudinary')
    }
  }

  // Delete uploaded image
  async deleteImage(
    publicId: string,
    imageType: 'artwork' | 'profile'
  ): Promise<{ message: string }> {
    try {
      const response = await axios.delete(
        `${API_URL}/upload/${encodeURIComponent(publicId)}`,
        {
          headers: this.getAuthHeaders(),
          data: { imageType }
        }
      )

      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to delete image')
    }
  }

  // Get upload statistics
  async getUploadStats(): Promise<{
    totalArtworks: number
    totalArtworkImages: number
    hasProfileImage: boolean
    user: {
      id: string
      username: string
      role: string
    }
  }> {
    try {
      const response = await axios.get(
        `${API_URL}/upload/stats`,
        {
          headers: this.getAuthHeaders()
        }
      )

      return response.data
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to get upload statistics')
    }
  }

  // Client-side image compression before upload
  async compressImage(
    file: File,
    maxWidth: number = 1920,
    maxHeight: number = 1080,
    quality: number = 0.8
  ): Promise<File> {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const img = new Image()

      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img
        if (width > height) {
          if (width > maxWidth) {
            height = (height * maxWidth) / width
            width = maxWidth
          }
        } else {
          if (height > maxHeight) {
            width = (width * maxHeight) / height
            height = maxHeight
          }
        }

        canvas.width = width
        canvas.height = height

        // Draw and compress
        ctx?.drawImage(img, 0, 0, width, height)
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: 'image/jpeg',
                lastModified: Date.now()
              })
              resolve(compressedFile)
            } else {
              resolve(file)
            }
          },
          'image/jpeg',
          quality
        )
      }

      img.src = URL.createObjectURL(file)
    })
  }

  // Validate image file
  validateImageFile(
    file: File,
    maxSize: number = 10 * 1024 * 1024,
    allowedTypes: string[] = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/svg+xml']
  ): { isValid: boolean; error?: string } {
    if (!allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: `File type not supported. Allowed types: ${allowedTypes.map(t => t.split('/')[1]).join(', ')}`
      }
    }

    if (file.size > maxSize) {
      const maxSizeMB = maxSize / (1024 * 1024)
      return {
        isValid: false,
        error: `File size too large. Maximum size: ${maxSizeMB}MB`
      }
    }

    return { isValid: true }
  }

  // Generate thumbnail from image file
  async generateThumbnail(
    file: File,
    size: number = 200
  ): Promise<string> {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const img = new Image()

      img.onload = () => {
        canvas.width = size
        canvas.height = size

        // Draw image centered and cropped
        const minDimension = Math.min(img.width, img.height)
        const x = (img.width - minDimension) / 2
        const y = (img.height - minDimension) / 2

        ctx?.drawImage(
          img,
          x, y, minDimension, minDimension,
          0, 0, size, size
        )

        resolve(canvas.toDataURL('image/jpeg', 0.8))
      }

      img.src = URL.createObjectURL(file)
    })
  }
}

export const uploadService = new UploadService()