import React, { useState, useCallback, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, ZoomIn, X, Heart, Share2, Download, MoreHorizontal } from 'lucide-react'
import { FixedSizeGrid as Grid } from 'react-window'
import AutoSizer from 'react-virtualized-auto-sizer'

export interface GalleryImage {
  id: string
  url: string
  thumbnail?: string
  medium?: string
  large?: string
  title?: string
  description?: string
  artist?: {
    name: string
    avatar?: string
  }
  metadata?: {
    width?: number
    height?: number
    size?: number
    format?: string
  }
  isLiked?: boolean
  likesCount?: number
}

interface ImageGalleryProps {
  images: GalleryImage[]
  columns?: number
  gap?: number
  aspectRatio?: 'square' | 'auto' | number
  className?: string
  onImageClick?: (image: GalleryImage, index: number) => void
  onImageLike?: (imageId: string) => void
  onImageShare?: (image: GalleryImage) => void
  showTitles?: boolean
  showArtist?: boolean
  showMetadata?: boolean
  enableLazyLoading?: boolean
  enableVirtualization?: boolean
  maxWidth?: number
}

const ImageGallery: React.FC<ImageGalleryProps> = ({
  images,
  columns = 3,
  gap = 16,
  aspectRatio = 'square',
  className = '',
  onImageClick,
  onImageLike,
  onImageShare,
  showTitles = true,
  showArtist = true,
  showMetadata = false,
  enableLazyLoading = true,
  enableVirtualization = false,
  maxWidth = 1200
}) => {
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set())
  const [hoveredImage, setHoveredImage] = useState<string | null>(null)
  const observerRef = useRef<IntersectionObserver | null>(null)

  // Calculate grid dimensions
  const itemsPerRow = columns
  const rowCount = Math.ceil(images.length / itemsPerRow)

  // Intersection observer for lazy loading
  useEffect(() => {
    if (!enableLazyLoading) return

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const imageId = entry.target.getAttribute('data-image-id')
            if (imageId) {
              setLoadedImages(prev => new Set(prev).add(imageId))
              observerRef.current?.unobserve(entry.target)
            }
          }
        })
      },
      { threshold: 0.1 }
    )

    return () => {
      observerRef.current?.disconnect()
    }
  }, [enableLazyLoading])

  const handleImageLoad = useCallback((imageId: string) => {
    setLoadedImages(prev => new Set(prev).add(imageId))
  }, [])

  const getImageSrc = useCallback((image: GalleryImage, size: 'thumbnail' | 'medium' | 'large' | 'original' = 'medium') => {
    switch (size) {
      case 'thumbnail':
        return image.thumbnail || image.medium || image.url
      case 'medium':
        return image.medium || image.url
      case 'large':
        return image.large || image.url
      default:
        return image.url
    }
  }, [])

  const LazyImage: React.FC<{
    image: GalleryImage
    index: number
    style?: React.CSSProperties
  }> = ({ image, index, style }) => {
    const [isLoaded, setIsLoaded] = useState(!enableLazyLoading)
    const [hasError, setHasError] = useState(false)
    const imgRef = useRef<HTMLImageElement>(null)

    useEffect(() => {
      if (!enableLazyLoading || isLoaded) return

      const currentRef = imgRef.current
      if (currentRef && observerRef.current) {
        observerRef.current.observe(currentRef)
      }

      return () => {
        if (currentRef && observerRef.current) {
          observerRef.current.unobserve(currentRef)
        }
      }
    }, [isLoaded])

    const shouldLoad = !enableLazyLoading || loadedImages.has(image.id) || isLoaded
    const imageSrc = getImageSrc(image, 'medium')

    return (
      <motion.div
        style={style}
        layout
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, delay: index * 0.05 }}
        className="relative group bg-white rounded-lg shadow-sm hover:shadow-lg transition-all duration-200 overflow-hidden"
        onMouseEnter={() => setHoveredImage(image.id)}
        onMouseLeave={() => setHoveredImage(null)}
      >
        {/* Image Container */}
        <div
          className={`relative overflow-hidden cursor-pointer ${
            aspectRatio === 'square' ? 'aspect-square' : aspectRatio === 'auto' ? '' : `aspect-[${aspectRatio}]`
          }`}
          onClick={() => onImageClick?.(image, index)}
        >
          {shouldLoad ? (
            <img
              ref={imgRef}
              src={imageSrc}
              alt={image.title || `Image ${index + 1}`}
              data-image-id={image.id}
              className={`w-full h-full object-cover transition-transform duration-300 ${
                hoveredImage === image.id ? 'scale-105' : ''
              } ${isLoaded && !hasError ? 'opacity-100' : 'opacity-0'}`}
              onLoad={() => {
                setIsLoaded(true)
                handleImageLoad(image.id)
              }}
              onError={() => {
                setHasError(true)
                setIsLoaded(true)
              }}
              loading="lazy"
            />
          ) : (
            <div
              ref={imgRef}
              data-image-id={image.id}
              className="w-full h-full bg-gray-200 animate-pulse flex items-center justify-center"
            >
              <div className="w-8 h-8 bg-gray-300 rounded animate-pulse"></div>
            </div>
          )}

          {hasError && (
            <div className="absolute inset-0 bg-gray-100 flex items-center justify-center">
              <p className="text-gray-500 text-sm">Failed to load image</p>
            </div>
          )}

          {/* Overlay on hover */}
          <AnimatePresence>
            {hoveredImage === image.id && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center"
              >
                <div className="flex items-center space-x-3">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onImageClick?.(image, index)
                    }}
                    className="p-2 bg-white bg-opacity-90 text-gray-800 rounded-full hover:bg-opacity-100 transition-all"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  {onImageLike && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onImageLike(image.id)
                      }}
                      className={`p-2 bg-white bg-opacity-90 rounded-full hover:bg-opacity-100 transition-all ${
                        image.isLiked ? 'text-red-500' : 'text-gray-800'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${image.isLiked ? 'fill-current' : ''}`} />
                    </button>
                  )}
                  {onImageShare && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onImageShare(image)
                      }}
                      className="p-2 bg-white bg-opacity-90 text-gray-800 rounded-full hover:bg-opacity-100 transition-all"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Image Info */}
        {(showTitles || showArtist || showMetadata) && (
          <div className="p-3">
            {showTitles && image.title && (
              <h4 className="font-medium text-gray-900 truncate mb-1">
                {image.title}
              </h4>
            )}

            {showArtist && image.artist && (
              <div className="flex items-center space-x-2 mb-2">
                {image.artist.avatar && (
                  <img
                    src={image.artist.avatar}
                    alt={image.artist.name}
                    className="w-5 h-5 rounded-full"
                  />
                )}
                <p className="text-sm text-gray-600 truncate">
                  {image.artist.name}
                </p>
              </div>
            )}

            {showMetadata && image.metadata && (
              <div className="text-xs text-gray-500 space-y-1">
                {image.metadata.width && image.metadata.height && (
                  <p>{image.metadata.width} × {image.metadata.height}px</p>
                )}
                {image.metadata.size && (
                  <p>{(image.metadata.size / (1024 * 1024)).toFixed(1)} MB</p>
                )}
                {image.metadata.format && (
                  <p className="uppercase">{image.metadata.format}</p>
                )}
              </div>
            )}

            {/* Engagement Stats */}
            {(image.likesCount !== undefined || onImageLike) && (
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                {image.likesCount !== undefined && (
                  <div className="flex items-center space-x-1 text-sm text-gray-500">
                    <Heart className="w-3 h-3" />
                    <span>{image.likesCount}</span>
                  </div>
                )}
                <button className="text-gray-400 hover:text-gray-600">
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </motion.div>
    )
  }

  if (enableVirtualization && images.length > 50) {
    // Virtualized grid for large datasets
    const Cell: React.FC<{
      columnIndex: number
      rowIndex: number
      style: React.CSSProperties
    }> = ({ columnIndex, rowIndex, style }) => {
      const index = rowIndex * itemsPerRow + columnIndex
      const image = images[index]

      if (!image) return null

      return (
        <div style={{ ...style, padding: gap / 2 }}>
          <LazyImage image={image} index={index} />
        </div>
      )
    }

    return (
      <div className={`w-full h-96 ${className}`} style={{ maxWidth }}>
        <AutoSizer>
          {({ height, width }) => (
            <Grid
              columnCount={itemsPerRow}
              columnWidth={(width - gap * (itemsPerRow - 1)) / itemsPerRow}
              height={height}
              rowCount={rowCount}
              rowHeight={200 + gap}
              width={width}
            >
              {Cell}
            </Grid>
          )}
        </AutoSizer>
      </div>
    )
  }

  // Regular grid
  return (
    <div
      className={`w-full ${className}`}
      style={{
        maxWidth,
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, 1fr)`,
        gap: `${gap}px`
      }}
    >
      {images.map((image, index) => (
        <LazyImage key={image.id} image={image} index={index} />
      ))}
    </div>
  )
}

export default ImageGallery