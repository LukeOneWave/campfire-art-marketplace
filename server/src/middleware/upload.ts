import multer from 'multer'
import path from 'path'
import fs from 'fs'
import sharp from 'sharp'

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../../uploads')
const tempDir = path.join(uploadDir, 'temp')

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true })
}

// File type validation
const allowedImageTypes = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/svg+xml': 'svg'
}

// File filter function
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (allowedImageTypes[file.mimetype as keyof typeof allowedImageTypes]) {
    cb(null, true)
  } else {
    cb(new Error('Only image files (JPEG, PNG, WebP, SVG) are allowed'))
  }
}

// Storage configuration for temporary files
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, tempDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    const extension = allowedImageTypes[file.mimetype as keyof typeof allowedImageTypes]
    cb(null, `${file.fieldname}-${uniqueSuffix}.${extension}`)
  }
})

// Base multer configuration
const baseUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB default
  }
})

// Profile image upload configuration (2MB limit)
export const profileUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB for profile images
    files: 1
  }
})

// Artwork upload configuration (10MB limit, multiple files)
export const artworkUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB per file
    files: 5 // Maximum 5 images per artwork
  }
})

// Image processing middleware
export const processImage = async (req: any, res: any, next: any) => {
  if (!req.file && !req.files) {
    return next()
  }

  try {
    const files = req.files || [req.file]
    const processedFiles = []

    for (const file of files) {
      if (!file) continue

      // Skip SVG files from processing
      if (file.mimetype === 'image/svg+xml') {
        processedFiles.push({
          ...file,
          processed: false,
          sizes: {
            original: file.path
          }
        })
        continue
      }

      const image = sharp(file.path)
      const metadata = await image.metadata()

      // Generate different sizes for artwork
      const sizes: any = {}

      if (req.route?.path?.includes('artwork')) {
        // Generate multiple sizes for artwork
        sizes.thumbnail = await generateImageSize(image, file, 300, 300, 'thumbnail')
        sizes.medium = await generateImageSize(image, file, 800, 600, 'medium')
        sizes.large = await generateImageSize(image, file, 1200, 900, 'large')
        sizes.original = file.path
      } else {
        // Generate avatar sizes for profile images
        sizes.small = await generateImageSize(image, file, 100, 100, 'small', true)
        sizes.medium = await generateImageSize(image, file, 200, 200, 'medium', true)
        sizes.large = await generateImageSize(image, file, 400, 400, 'large', true)
        sizes.original = file.path
      }

      processedFiles.push({
        ...file,
        processed: true,
        metadata: {
          width: metadata.width,
          height: metadata.height,
          format: metadata.format,
          size: metadata.size
        },
        sizes
      })
    }

    req.processedFiles = processedFiles
    next()
  } catch (error) {
    next(error)
  }
}

// Helper function to generate different image sizes
async function generateImageSize(
  image: sharp.Sharp,
  originalFile: Express.Multer.File,
  width: number,
  height: number,
  suffix: string,
  isSquare: boolean = false
): Promise<string> {
  const extension = path.extname(originalFile.filename)
  const baseName = path.basename(originalFile.filename, extension)
  const outputPath = path.join(tempDir, `${baseName}-${suffix}.webp`)

  let processedImage = image.clone()

  if (isSquare) {
    // For avatars, create square crops
    processedImage = processedImage
      .resize(width, height, {
        fit: 'cover',
        position: 'center'
      })
  } else {
    // For artwork, maintain aspect ratio
    processedImage = processedImage
      .resize(width, height, {
        fit: 'inside',
        withoutEnlargement: true
      })
  }

  await processedImage
    .webp({ quality: 85 })
    .toFile(outputPath)

  return outputPath
}

// Clean up temporary files
export const cleanupTempFiles = (files: any[]) => {
  files.forEach(file => {
    if (file.sizes) {
      Object.values(file.sizes).forEach((filePath: any) => {
        if (typeof filePath === 'string' && fs.existsSync(filePath)) {
          fs.unlinkSync(filePath)
        }
      })
    }
    if (file.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path)
    }
  })
}

// Error handling middleware for upload errors
export const uploadErrorHandler = (error: any, req: any, res: any, next: any) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'File too large. Maximum size allowed is 10MB for artwork and 2MB for profile images.'
      })
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        error: 'Too many files. Maximum 5 files allowed per artwork upload.'
      })
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        error: 'Unexpected file field. Please check your upload form.'
      })
    }
  }

  if (error.message?.includes('Only image files')) {
    return res.status(400).json({
      error: error.message
    })
  }

  next(error)
}

export default baseUpload