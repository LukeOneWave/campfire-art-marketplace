import express from 'express'
import rateLimit from 'express-rate-limit'
import { body, validationResult } from 'express-validator'
import { protect } from '../middleware/auth'
import {
  artworkUpload,
  profileUpload,
  processImage,
  uploadErrorHandler,
  cleanupTempFiles
} from '../middleware/upload'
import {
  uploadArtworkImages,
  uploadProfileImage,
  generateSignedUploadUrl,
  deleteArtworkImages,
  deleteProfileImages,
  isCloudinaryConfigured
} from '../utils/cloudinary'
import User from '../models/User'
import Artwork from '../models/Artwork'

const router = express.Router()

// Rate limiting for uploads
const uploadRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 uploads per 15 minutes
  message: {
    error: 'Too many upload attempts, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
})

const signedUrlRateLimit = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 20, // 20 signed URL requests per 5 minutes
  message: {
    error: 'Too many signed URL requests, please try again later.'
  }
})

// Check if Cloudinary is configured
router.use((req, res, next) => {
  if (!isCloudinaryConfigured()) {
    return res.status(500).json({
      error: 'Image upload service is not properly configured'
    })
  }
  next()
})

// Upload artwork images
router.post('/artwork/:artworkId',
  protect,
  uploadRateLimit,
  artworkUpload.array('images', 5),
  processImage,
  [
    body('artworkId').isMongoId().withMessage('Invalid artwork ID')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        // Clean up uploaded files
        if (req.processedFiles) {
          cleanupTempFiles(req.processedFiles)
        }
        return res.status(400).json({ errors: errors.array() })
      }

      if (!req.processedFiles || req.processedFiles.length === 0) {
        return res.status(400).json({
          error: 'No images uploaded'
        })
      }

      const { artworkId } = req.params
      const userId = req.user.id

      // Verify artwork ownership
      const artwork = await Artwork.findOne({ _id: artworkId, artist: userId })
      if (!artwork) {
        cleanupTempFiles(req.processedFiles)
        return res.status(404).json({
          error: 'Artwork not found or you do not have permission to modify it'
        })
      }

      // Upload images to Cloudinary
      const uploadResult = await uploadArtworkImages(
        req.processedFiles,
        artworkId,
        userId
      )

      // Update artwork with new image URLs
      const imageUrls = uploadResult.images.map(img => img.original)
      artwork.images = [...artwork.images, ...imageUrls]
      await artwork.save()

      res.status(200).json({
        message: 'Artwork images uploaded successfully',
        images: uploadResult.images,
        artwork: artwork
      })
    } catch (error: any) {
      if (req.processedFiles) {
        cleanupTempFiles(req.processedFiles)
      }
      console.error('Artwork upload error:', error)
      res.status(500).json({
        error: 'Failed to upload artwork images',
        details: error.message
      })
    }
  }
)

// Upload profile image
router.post('/profile',
  protect,
  uploadRateLimit,
  profileUpload.single('image'),
  processImage,
  async (req, res) => {
    try {
      if (!req.processedFiles || req.processedFiles.length === 0) {
        return res.status(400).json({
          error: 'No image uploaded'
        })
      }

      const userId = req.user.id
      const processedFile = req.processedFiles[0]

      // Get current user
      const user = await User.findById(userId)
      if (!user) {
        cleanupTempFiles(req.processedFiles)
        return res.status(404).json({
          error: 'User not found'
        })
      }

      // Delete old profile image if exists
      if (user.profileImage) {
        try {
          const publicId = `campfire/profiles/${userId}_avatar`
          await deleteProfileImages(publicId)
        } catch (error) {
          console.error('Error deleting old profile image:', error)
          // Continue with upload even if deletion fails
        }
      }

      // Upload new profile image
      const uploadResult = await uploadProfileImage(processedFile, userId)

      // Update user profile
      user.profileImage = uploadResult.images.original
      await user.save()

      res.status(200).json({
        message: 'Profile image uploaded successfully',
        images: uploadResult.images,
        user: user.toJSON()
      })
    } catch (error: any) {
      if (req.processedFiles) {
        cleanupTempFiles(req.processedFiles)
      }
      console.error('Profile upload error:', error)
      res.status(500).json({
        error: 'Failed to upload profile image',
        details: error.message
      })
    }
  }
)

// Generate signed URL for direct uploads
router.post('/signed-url',
  protect,
  signedUrlRateLimit,
  [
    body('uploadType').isIn(['artwork', 'profile']).withMessage('Invalid upload type'),
    body('artworkId').optional().isMongoId().withMessage('Invalid artwork ID')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }

      const { uploadType, artworkId } = req.body
      const userId = req.user.id

      let folder: string
      let publicId: string | undefined

      if (uploadType === 'profile') {
        folder = 'campfire/profiles'
        publicId = `${userId}_avatar`
      } else {
        if (!artworkId) {
          return res.status(400).json({
            error: 'Artwork ID is required for artwork uploads'
          })
        }

        // Verify artwork ownership
        const artwork = await Artwork.findOne({ _id: artworkId, artist: userId })
        if (!artwork) {
          return res.status(404).json({
            error: 'Artwork not found or you do not have permission to modify it'
          })
        }

        folder = 'campfire/artworks'
        publicId = `${userId}/${artworkId}_${Date.now()}`
      }

      const signedUrl = generateSignedUploadUrl({
        folder,
        public_id: publicId,
        transformation: uploadType === 'profile'
          ? [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }]
          : [{ quality: 'auto:good' }]
      })

      res.status(200).json({
        signedUrl,
        uploadType,
        folder,
        publicId
      })
    } catch (error: any) {
      console.error('Signed URL generation error:', error)
      res.status(500).json({
        error: 'Failed to generate signed upload URL',
        details: error.message
      })
    }
  }
)

// Delete uploaded image
router.delete('/:publicId',
  protect,
  [
    body('imageType').isIn(['artwork', 'profile']).withMessage('Invalid image type')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }

      const { publicId } = req.params
      const { imageType } = req.body
      const userId = req.user.id

      // Verify ownership based on public ID pattern
      if (!publicId.includes(userId)) {
        return res.status(403).json({
          error: 'You do not have permission to delete this image'
        })
      }

      if (imageType === 'profile') {
        await deleteProfileImages(publicId)

        // Update user profile
        const user = await User.findById(userId)
        if (user) {
          user.profileImage = undefined
          await user.save()
        }
      } else {
        // Extract artwork ID from public ID for artwork images
        const artworkIdMatch = publicId.match(/\/([^/]+)_\d+/)
        if (!artworkIdMatch) {
          return res.status(400).json({
            error: 'Invalid artwork image public ID'
          })
        }

        const artworkId = artworkIdMatch[1]
        const artwork = await Artwork.findOne({ _id: artworkId, artist: userId })

        if (!artwork) {
          return res.status(404).json({
            error: 'Artwork not found or you do not have permission to modify it'
          })
        }

        await deleteArtworkImages(publicId)

        // Remove image URL from artwork
        artwork.images = artwork.images.filter(url => !url.includes(publicId))
        await artwork.save()
      }

      res.status(200).json({
        message: 'Image deleted successfully'
      })
    } catch (error: any) {
      console.error('Image deletion error:', error)
      res.status(500).json({
        error: 'Failed to delete image',
        details: error.message
      })
    }
  }
)

// Get upload statistics (for admin/debugging)
router.get('/stats',
  protect,
  async (req, res) => {
    try {
      const userId = req.user.id

      const userArtworks = await Artwork.find({ artist: userId })
      const totalArtworkImages = userArtworks.reduce(
        (total, artwork) => total + artwork.images.length,
        0
      )

      const user = await User.findById(userId)
      const hasProfileImage = !!user?.profileImage

      res.status(200).json({
        totalArtworks: userArtworks.length,
        totalArtworkImages,
        hasProfileImage,
        user: {
          id: userId,
          username: user?.username,
          role: user?.role
        }
      })
    } catch (error: any) {
      console.error('Upload stats error:', error)
      res.status(500).json({
        error: 'Failed to get upload statistics',
        details: error.message
      })
    }
  }
)

// Error handling middleware
router.use(uploadErrorHandler)

export default router