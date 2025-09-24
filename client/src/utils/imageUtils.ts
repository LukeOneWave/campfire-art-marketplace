// Image utility functions for optimization, validation, and processing

export interface ImageCompressionOptions {
  maxWidth?: number
  maxHeight?: number
  quality?: number
  format?: 'jpeg' | 'png' | 'webp'
  maintainAspectRatio?: boolean
}

export interface ImageValidationResult {
  isValid: boolean
  error?: string
  warnings?: string[]
}

export interface ImageMetadata {
  width: number
  height: number
  size: number
  format: string
  aspectRatio: number
  isLandscape: boolean
  isPortrait: boolean
  isSquare: boolean
}

/**
 * Compress an image file while maintaining quality
 */
export const compressImage = async (
  file: File,
  options: ImageCompressionOptions = {}
): Promise<File> => {
  const {
    maxWidth = 1920,
    maxHeight = 1080,
    quality = 0.85,
    format = 'jpeg',
    maintainAspectRatio = true
  } = options

  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    if (!ctx) {
      reject(new Error('Canvas context not available'))
      return
    }

    img.onload = () => {
      let { width, height } = img

      // Calculate new dimensions
      if (maintainAspectRatio) {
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
      } else {
        width = Math.min(width, maxWidth)
        height = Math.min(height, maxHeight)
      }

      canvas.width = width
      canvas.height = height

      // Apply image smoothing for better quality
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'

      // Draw image to canvas
      ctx.drawImage(img, 0, 0, width, height)

      // Convert to blob with specified format and quality
      const mimeType = format === 'png' ? 'image/png' : `image/${format}`
      const qualityValue = format === 'png' ? undefined : quality

      canvas.toBlob(
        (blob) => {
          if (blob) {
            const compressedFile = new File([blob], file.name, {
              type: mimeType,
              lastModified: Date.now()
            })
            resolve(compressedFile)
          } else {
            reject(new Error('Failed to compress image'))
          }
        },
        mimeType,
        qualityValue
      )
    }

    img.onerror = () => {
      reject(new Error('Failed to load image'))
    }

    img.src = URL.createObjectURL(file)
  })
}

/**
 * Generate thumbnail from image file
 */
export const generateThumbnail = async (
  file: File,
  size: number = 200,
  crop: boolean = true
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    if (!ctx) {
      reject(new Error('Canvas context not available'))
      return
    }

    img.onload = () => {
      canvas.width = size
      canvas.height = size

      let sourceX = 0
      let sourceY = 0
      let sourceWidth = img.width
      let sourceHeight = img.height

      if (crop) {
        // Center crop for square thumbnail
        const minDimension = Math.min(img.width, img.height)
        sourceX = (img.width - minDimension) / 2
        sourceY = (img.height - minDimension) / 2
        sourceWidth = minDimension
        sourceHeight = minDimension
      }

      ctx.drawImage(
        img,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        size,
        size
      )

      resolve(canvas.toDataURL('image/jpeg', 0.8))
    }

    img.onerror = () => {
      reject(new Error('Failed to load image for thumbnail'))
    }

    img.src = URL.createObjectURL(file)
  })
}

/**
 * Get image metadata
 */
export const getImageMetadata = async (file: File): Promise<ImageMetadata> => {
  return new Promise((resolve, reject) => {
    const img = new Image()

    img.onload = () => {
      const metadata: ImageMetadata = {
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        size: file.size,
        format: file.type.split('/')[1]?.toUpperCase() || 'UNKNOWN',
        aspectRatio: (img.naturalWidth || img.width) / (img.naturalHeight || img.height),
        isLandscape: (img.naturalWidth || img.width) > (img.naturalHeight || img.height),
        isPortrait: (img.naturalHeight || img.height) > (img.naturalWidth || img.width),
        isSquare: (img.naturalWidth || img.width) === (img.naturalHeight || img.height)
      }

      resolve(metadata)
    }

    img.onerror = () => {
      reject(new Error('Failed to load image metadata'))
    }

    img.src = URL.createObjectURL(file)
  })
}

/**
 * Validate image file
 */
export const validateImage = async (
  file: File,
  options: {
    maxSize?: number
    minWidth?: number
    minHeight?: number
    maxWidth?: number
    maxHeight?: number
    allowedFormats?: string[]
    aspectRatio?: { min?: number; max?: number }
  } = {}
): Promise<ImageValidationResult> => {
  const {
    maxSize = 10 * 1024 * 1024, // 10MB
    minWidth = 100,
    minHeight = 100,
    maxWidth = 5000,
    maxHeight = 5000,
    allowedFormats = ['jpeg', 'jpg', 'png', 'webp', 'svg+xml'],
    aspectRatio
  } = options

  const warnings: string[] = []

  // Check file type
  const fileFormat = file.type.split('/')[1]
  if (!allowedFormats.includes(fileFormat)) {
    return {
      isValid: false,
      error: `File format not supported. Allowed formats: ${allowedFormats.join(', ')}`
    }
  }

  // Check file size
  if (file.size > maxSize) {
    const maxSizeMB = maxSize / (1024 * 1024)
    return {
      isValid: false,
      error: `File size too large. Maximum size: ${maxSizeMB}MB`
    }
  }

  // For SVG files, we can't check dimensions
  if (fileFormat === 'svg+xml') {
    return { isValid: true, warnings }
  }

  try {
    const metadata = await getImageMetadata(file)

    // Check dimensions
    if (metadata.width < minWidth || metadata.height < minHeight) {
      return {
        isValid: false,
        error: `Image too small. Minimum dimensions: ${minWidth}x${minHeight}px`
      }
    }

    if (metadata.width > maxWidth || metadata.height > maxHeight) {
      warnings.push(`Image is large (${metadata.width}x${metadata.height}px). It will be resized.`)
    }

    // Check aspect ratio
    if (aspectRatio) {
      if (aspectRatio.min && metadata.aspectRatio < aspectRatio.min) {
        return {
          isValid: false,
          error: `Image aspect ratio too narrow. Minimum ratio: ${aspectRatio.min}`
        }
      }
      if (aspectRatio.max && metadata.aspectRatio > aspectRatio.max) {
        return {
          isValid: false,
          error: `Image aspect ratio too wide. Maximum ratio: ${aspectRatio.max}`
        }
      }
    }

    // Performance warnings
    if (file.size > 5 * 1024 * 1024) {
      warnings.push('Large file size may slow down upload. Consider compressing.')
    }

    if (metadata.width > 2000 || metadata.height > 2000) {
      warnings.push('High resolution image will be automatically optimized.')
    }

    return {
      isValid: true,
      warnings: warnings.length > 0 ? warnings : undefined
    }
  } catch (error) {
    return {
      isValid: false,
      error: 'Failed to read image file'
    }
  }
}

/**
 * Convert image to WebP format if supported
 */
export const convertToWebP = async (
  file: File,
  quality: number = 0.85
): Promise<File> => {
  // Check if WebP is supported
  const canvas = document.createElement('canvas')
  const webpSupported = canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0

  if (!webpSupported || file.type === 'image/svg+xml') {
    return file
  }

  return new Promise((resolve, reject) => {
    const img = new Image()
    const ctx = canvas.getContext('2d')

    if (!ctx) {
      resolve(file) // Fallback to original file
      return
    }

    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)

      canvas.toBlob(
        (blob) => {
          if (blob && blob.size < file.size) {
            // Only use WebP if it's actually smaller
            const webpFile = new File([blob], file.name.replace(/\.[^/.]+$/, '.webp'), {
              type: 'image/webp',
              lastModified: Date.now()
            })
            resolve(webpFile)
          } else {
            resolve(file)
          }
        },
        'image/webp',
        quality
      )
    }

    img.onerror = () => {
      resolve(file) // Fallback to original file
    }

    img.src = URL.createObjectURL(file)
  })
}

/**
 * Apply basic filters to image
 */
export const applyImageFilter = async (
  file: File,
  filter: {
    brightness?: number // 0-2 (1 = normal)
    contrast?: number   // 0-2 (1 = normal)
    saturation?: number // 0-2 (1 = normal)
    blur?: number      // 0-10 (0 = no blur)
    sharpen?: boolean
  }
): Promise<File> => {
  const {
    brightness = 1,
    contrast = 1,
    saturation = 1,
    blur = 0,
    sharpen = false
  } = filter

  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    if (!ctx) {
      reject(new Error('Canvas context not available'))
      return
    }

    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height

      // Apply filters using CSS filter
      ctx.filter = `brightness(${brightness}) contrast(${contrast}) saturate(${saturation}) blur(${blur}px)`

      ctx.drawImage(img, 0, 0)

      // Apply sharpening if requested
      if (sharpen) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const sharpened = applySharpenFilter(imageData)
        ctx.putImageData(sharpened, 0, 0)
      }

      canvas.toBlob(
        (blob) => {
          if (blob) {
            const filteredFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now()
            })
            resolve(filteredFile)
          } else {
            reject(new Error('Failed to apply filter'))
          }
        },
        file.type,
        0.9
      )
    }

    img.onerror = () => {
      reject(new Error('Failed to load image'))
    }

    img.src = URL.createObjectURL(file)
  })
}

/**
 * Apply sharpen filter to image data
 */
const applySharpenFilter = (imageData: ImageData): ImageData => {
  const data = imageData.data
  const width = imageData.width
  const height = imageData.height
  const newData = new Uint8ClampedArray(data)

  // Sharpen kernel
  const kernel = [
    0, -1, 0,
    -1, 5, -1,
    0, -1, 0
  ]

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4

      for (let c = 0; c < 3; c++) { // RGB channels only
        let sum = 0
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const kidx = ((y + ky) * width + (x + kx)) * 4 + c
            sum += data[kidx] * kernel[(ky + 1) * 3 + (kx + 1)]
          }
        }
        newData[idx + c] = Math.max(0, Math.min(255, sum))
      }
    }
  }

  return new ImageData(newData, width, height)
}

/**
 * Detect if image has transparency
 */
export const hasTransparency = async (file: File): Promise<boolean> => {
  if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
    return false // JPEG doesn't support transparency
  }

  if (file.type === 'image/svg+xml') {
    return true // SVG can have transparency
  }

  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    if (!ctx) {
      resolve(false)
      return
    }

    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageData.data

      // Check alpha channel
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] < 255) {
          resolve(true)
          return
        }
      }

      resolve(false)
    }

    img.onerror = () => {
      resolve(false)
    }

    img.src = URL.createObjectURL(file)
  })
}

/**
 * Get dominant colors from image
 */
export const getDominantColors = async (
  file: File,
  colorCount: number = 5
): Promise<string[]> => {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    if (!ctx) {
      reject(new Error('Canvas context not available'))
      return
    }

    img.onload = () => {
      // Use a smaller canvas for color analysis
      const size = 100
      canvas.width = size
      canvas.height = size
      ctx.drawImage(img, 0, 0, size, size)

      const imageData = ctx.getImageData(0, 0, size, size)
      const data = imageData.data
      const colorCounts: Record<string, number> = {}

      // Sample colors
      for (let i = 0; i < data.length; i += 16) { // Sample every 4th pixel
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        const alpha = data[i + 3]

        if (alpha < 128) continue // Skip transparent pixels

        // Quantize colors to reduce variations
        const qr = Math.round(r / 51) * 51
        const qg = Math.round(g / 51) * 51
        const qb = Math.round(b / 51) * 51

        const color = `rgb(${qr},${qg},${qb})`
        colorCounts[color] = (colorCounts[color] || 0) + 1
      }

      // Sort by frequency and return top colors
      const sortedColors = Object.entries(colorCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, colorCount)
        .map(([color]) => color)

      resolve(sortedColors)
    }

    img.onerror = () => {
      reject(new Error('Failed to analyze image colors'))
    }

    img.src = URL.createObjectURL(file)
  })
}

/**
 * Create responsive image sizes
 */
export const createResponsiveSizes = async (
  file: File,
  sizes: Array<{ width: number; height?: number; suffix: string }>
): Promise<Record<string, File>> => {
  const results: Record<string, File> = {}

  for (const size of sizes) {
    try {
      const resizedFile = await compressImage(file, {
        maxWidth: size.width,
        maxHeight: size.height || size.width,
        quality: 0.85,
        maintainAspectRatio: true
      })

      // Rename file with suffix
      const name = file.name.replace(/\.[^/.]+$/, `_${size.suffix}$&`)
      const renamedFile = new File([resizedFile], name, {
        type: resizedFile.type,
        lastModified: resizedFile.lastModified
      })

      results[size.suffix] = renamedFile
    } catch (error) {
      console.error(`Failed to create ${size.suffix} size:`, error)
    }
  }

  return results
}