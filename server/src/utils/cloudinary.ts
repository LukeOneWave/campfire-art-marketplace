import { v2 as cloudinary } from 'cloudinary'
import fs from 'fs'

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
})

export interface UploadOptions {
  folder?: string
  transformation?: any[]
  public_id?: string
  overwrite?: boolean
  resource_type?: 'image' | 'video' | 'raw' | 'auto'
  format?: string
  quality?: string | number
}

export interface CloudinaryResult {
  public_id: string
  version: number
  signature: string
  width: number
  height: number
  format: string
  resource_type: string
  created_at: string
  tags: string[]
  bytes: number
  type: string
  etag: string
  placeholder: boolean
  url: string
  secure_url: string
  access_mode: string
  original_filename?: string
  eager?: any[]
}

// Upload single image to Cloudinary
export const uploadImage = async (
  filePath: string,
  options: UploadOptions = {}
): Promise<CloudinaryResult> => {
  try {
    const defaultOptions: UploadOptions = {
      resource_type: 'image',
      quality: 'auto:good',
      format: 'auto',
      overwrite: false,
      ...options
    }

    const result = await cloudinary.uploader.upload(filePath, defaultOptions)

    // Clean up local file after upload
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }

    return result
  } catch (error) {
    // Clean up local file even on error
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
    throw error
  }
}

// Upload multiple images to Cloudinary
export const uploadMultipleImages = async (
  filePaths: string[],
  options: UploadOptions = {}
): Promise<CloudinaryResult[]> => {
  const uploadPromises = filePaths.map(filePath => uploadImage(filePath, options))
  return Promise.all(uploadPromises)
}

// Upload artwork images with optimizations
export const uploadArtworkImages = async (
  processedFiles: any[],
  artworkId: string,
  userId: string
): Promise<{
  images: Array<{
    original: string
    thumbnail: string
    medium: string
    large: string
    public_id: string
    metadata: any
  }>
}> => {
  const uploadedImages = []

  for (let i = 0; i < processedFiles.length; i++) {
    const file = processedFiles[i]
    const basePublicId = `campfire/artworks/${userId}/${artworkId}_${i + 1}`

    if (!file.processed) {
      // Handle SVG files directly
      const result = await uploadImage(file.path, {
        folder: 'campfire/artworks',
        public_id: basePublicId,
        resource_type: 'image'
      })

      uploadedImages.push({
        original: result.secure_url,
        thumbnail: result.secure_url,
        medium: result.secure_url,
        large: result.secure_url,
        public_id: result.public_id,
        metadata: file.metadata || {}
      })
    } else {
      // Upload different sizes
      const [originalResult, thumbnailResult, mediumResult, largeResult] = await Promise.all([
        uploadImage(file.sizes.original, {
          folder: 'campfire/artworks',
          public_id: `${basePublicId}_original`,
          quality: 'auto:good'
        }),
        uploadImage(file.sizes.thumbnail, {
          folder: 'campfire/artworks',
          public_id: `${basePublicId}_thumbnail`,
          quality: 'auto:low'
        }),
        uploadImage(file.sizes.medium, {
          folder: 'campfire/artworks',
          public_id: `${basePublicId}_medium`,
          quality: 'auto:good'
        }),
        uploadImage(file.sizes.large, {
          folder: 'campfire/artworks',
          public_id: `${basePublicId}_large`,
          quality: 'auto:good'
        })
      ])

      uploadedImages.push({
        original: originalResult.secure_url,
        thumbnail: thumbnailResult.secure_url,
        medium: mediumResult.secure_url,
        large: largeResult.secure_url,
        public_id: originalResult.public_id.replace('_original', ''),
        metadata: file.metadata
      })
    }
  }

  return { images: uploadedImages }
}

// Upload profile image with avatar optimizations
export const uploadProfileImage = async (
  processedFile: any,
  userId: string
): Promise<{
  images: {
    original: string
    small: string
    medium: string
    large: string
    public_id: string
  }
}> => {
  const basePublicId = `campfire/profiles/${userId}_avatar`

  if (!processedFile.processed) {
    // Handle SVG avatars
    const result = await uploadImage(processedFile.path, {
      folder: 'campfire/profiles',
      public_id: basePublicId,
      resource_type: 'image',
      transformation: [
        { width: 400, height: 400, crop: 'fill', gravity: 'face' },
        { quality: 'auto:good' }
      ]
    })

    return {
      images: {
        original: result.secure_url,
        small: result.secure_url,
        medium: result.secure_url,
        large: result.secure_url,
        public_id: result.public_id
      }
    }
  }

  // Upload different avatar sizes
  const [smallResult, mediumResult, largeResult] = await Promise.all([
    uploadImage(processedFile.sizes.small, {
      folder: 'campfire/profiles',
      public_id: `${basePublicId}_small`,
      quality: 'auto:low'
    }),
    uploadImage(processedFile.sizes.medium, {
      folder: 'campfire/profiles',
      public_id: `${basePublicId}_medium`,
      quality: 'auto:good'
    }),
    uploadImage(processedFile.sizes.large, {
      folder: 'campfire/profiles',
      public_id: `${basePublicId}_large`,
      quality: 'auto:good'
    })
  ])

  return {
    images: {
      original: largeResult.secure_url,
      small: smallResult.secure_url,
      medium: mediumResult.secure_url,
      large: largeResult.secure_url,
      public_id: basePublicId
    }
  }
}

// Delete image from Cloudinary
export const deleteImage = async (publicId: string): Promise<any> => {
  try {
    const result = await cloudinary.uploader.destroy(publicId)
    return result
  } catch (error) {
    throw error
  }
}

// Delete multiple images from Cloudinary
export const deleteMultipleImages = async (publicIds: string[]): Promise<any> => {
  try {
    const result = await cloudinary.api.delete_resources(publicIds)
    return result
  } catch (error) {
    throw error
  }
}

// Delete artwork images (all sizes)
export const deleteArtworkImages = async (basePublicId: string): Promise<any> => {
  const publicIds = [
    basePublicId,
    `${basePublicId}_original`,
    `${basePublicId}_thumbnail`,
    `${basePublicId}_medium`,
    `${basePublicId}_large`
  ]

  return deleteMultipleImages(publicIds)
}

// Delete profile images (all sizes)
export const deleteProfileImages = async (basePublicId: string): Promise<any> => {
  const publicIds = [
    basePublicId,
    `${basePublicId}_small`,
    `${basePublicId}_medium`,
    `${basePublicId}_large`
  ]

  return deleteMultipleImages(publicIds)
}

// Generate signed upload URL for direct uploads
export const generateSignedUploadUrl = (options: {
  folder: string
  public_id?: string
  transformation?: any[]
}): { signature: string; timestamp: number; api_key: string; upload_url: string } => {
  const timestamp = Math.round(new Date().getTime() / 1000)

  const params = {
    timestamp,
    folder: options.folder,
    ...(options.public_id && { public_id: options.public_id }),
    ...(options.transformation && { transformation: options.transformation })
  }

  const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!)

  return {
    signature,
    timestamp,
    api_key: process.env.CLOUDINARY_API_KEY!,
    upload_url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`
  }
}

// Get optimized image URL with transformations
export const getOptimizedImageUrl = (
  publicId: string,
  transformations: any[] = []
): string => {
  return cloudinary.url(publicId, {
    transformation: [
      { quality: 'auto:good', format: 'auto' },
      ...transformations
    ],
    secure: true
  })
}

// Generate responsive image URLs
export const getResponsiveImageUrls = (publicId: string): {
  small: string
  medium: string
  large: string
  original: string
} => {
  return {
    small: getOptimizedImageUrl(publicId, [{ width: 400, height: 300, crop: 'fill' }]),
    medium: getOptimizedImageUrl(publicId, [{ width: 800, height: 600, crop: 'fill' }]),
    large: getOptimizedImageUrl(publicId, [{ width: 1200, height: 900, crop: 'fill' }]),
    original: getOptimizedImageUrl(publicId)
  }
}

// Check if Cloudinary is properly configured
export const isCloudinaryConfigured = (): boolean => {
  return !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  )
}

export default cloudinary