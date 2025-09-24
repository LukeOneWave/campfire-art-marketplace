import React, { useState, useRef, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { ImageIcon } from 'lucide-react'

interface LazyLoadedImageProps {
  src: string
  alt: string
  className?: string
  placeholderClassName?: string
  errorClassName?: string
  blurDataURL?: string
  sizes?: string
  srcSet?: string
  priority?: boolean
  onLoad?: () => void
  onError?: () => void
  placeholder?: 'blur' | 'empty' | React.ReactNode
  aspectRatio?: 'square' | 'video' | 'portrait' | 'auto' | number
  objectFit?: 'cover' | 'contain' | 'fill' | 'none' | 'scale-down'
  quality?: number
  unoptimized?: boolean
}

const LazyLoadedImage: React.FC<LazyLoadedImageProps> = ({
  src,
  alt,
  className = '',
  placeholderClassName = '',
  errorClassName = '',
  blurDataURL,
  sizes,
  srcSet,
  priority = false,
  onLoad,
  onError,
  placeholder = 'blur',
  aspectRatio = 'auto',
  objectFit = 'cover',
  quality = 75,
  unoptimized = false
}) => {
  const [isLoaded, setIsLoaded] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [isIntersecting, setIsIntersecting] = useState(priority)
  const imgRef = useRef<HTMLImageElement>(null)
  const observerRef = useRef<IntersectionObserver | null>(null)

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (priority || isIntersecting) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsIntersecting(true)
          observer.disconnect()
        }
      },
      {
        threshold: 0.1,
        rootMargin: '50px'
      }
    )

    observerRef.current = observer

    if (imgRef.current) {
      observer.observe(imgRef.current)
    }

    return () => {
      observer.disconnect()
    }
  }, [priority, isIntersecting])

  // Handle image load
  const handleLoad = () => {
    setIsLoaded(true)
    onLoad?.()
  }

  // Handle image error
  const handleError = () => {
    setHasError(true)
    setIsLoaded(false)
    onError?.()
  }

  // Generate optimized image URLs
  const optimizedSrc = useMemo(() => {
    if (unoptimized) return src

    // Add quality parameter if URL supports it
    if (src.includes('cloudinary') || src.includes('imagekit') || src.includes('imgix')) {
      const separator = src.includes('?') ? '&' : '?'
      return `${src}${separator}q=${quality}&f=auto`
    }

    return src
  }, [src, quality, unoptimized])

  // Aspect ratio classes
  const aspectRatioClass = useMemo(() => {
    switch (aspectRatio) {
      case 'square':
        return 'aspect-square'
      case 'video':
        return 'aspect-video'
      case 'portrait':
        return 'aspect-[3/4]'
      case 'auto':
        return ''
      default:
        return typeof aspectRatio === 'number' ? `aspect-[${aspectRatio}]` : ''
    }
  }, [aspectRatio])

  // Object fit class
  const objectFitClass = `object-${objectFit}`

  // Placeholder component
  const renderPlaceholder = () => {
    if (React.isValidElement(placeholder)) {
      return placeholder
    }

    if (placeholder === 'empty') {
      return null
    }

    if (placeholder === 'blur' && blurDataURL) {
      return (
        <img
          src={blurDataURL}
          alt=""
          className={`absolute inset-0 w-full h-full ${objectFitClass} ${placeholderClassName}`}
          style={{ filter: 'blur(10px)' }}
        />
      )
    }

    // Default placeholder
    return (
      <div className={`absolute inset-0 bg-gray-200 flex items-center justify-center ${placeholderClassName}`}>
        <ImageIcon className="w-8 h-8 text-gray-400" />
      </div>
    )
  }

  // Error component
  const renderError = () => (
    <div className={`absolute inset-0 bg-red-50 border-2 border-red-200 border-dashed flex items-center justify-center ${errorClassName}`}>
      <div className="text-center text-red-500">
        <ImageIcon className="w-8 h-8 mx-auto mb-2" />
        <p className="text-sm">Failed to load image</p>
      </div>
    </div>
  )

  return (
    <div className={`relative overflow-hidden ${aspectRatioClass}`}>
      {/* Placeholder */}
      {!isLoaded && !hasError && renderPlaceholder()}

      {/* Error state */}
      {hasError && renderError()}

      {/* Main image */}
      {(isIntersecting || priority) && (
        <motion.img
          ref={imgRef}
          src={optimizedSrc}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          className={`w-full h-full ${objectFitClass} transition-opacity duration-300 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          } ${className}`}
          onLoad={handleLoad}
          onError={handleError}
          loading={priority ? 'eager' : 'lazy'}
          initial={{ opacity: 0 }}
          animate={{ opacity: isLoaded ? 1 : 0 }}
          transition={{ duration: 0.3 }}
        />
      )}

      {/* Loading indicator */}
      {isIntersecting && !isLoaded && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      )}
    </div>
  )
}

// Higher-order component for progressive enhancement
export const withProgressiveImage = <P extends object>(
  WrappedComponent: React.ComponentType<P>
) => {
  return React.forwardRef<any, P & { src: string; blurDataURL?: string }>((props, ref) => {
    const { src, blurDataURL, ...restProps } = props
    const [highQualitySrc, setHighQualitySrc] = useState<string>('')

    useEffect(() => {
      // Preload high quality image
      const img = new Image()
      img.onload = () => {
        setHighQualitySrc(src)
      }
      img.src = src
    }, [src])

    return (
      <WrappedComponent
        {...(restProps as P)}
        ref={ref}
        src={highQualitySrc || blurDataURL || src}
      />
    )
  })
}

// Responsive image component
interface ResponsiveImageProps extends Omit<LazyLoadedImageProps, 'src' | 'srcSet'> {
  src: {
    small?: string
    medium?: string
    large?: string
    original: string
  }
  breakpoints?: {
    small?: number
    medium?: number
    large?: number
  }
}

export const ResponsiveImage: React.FC<ResponsiveImageProps> = ({
  src,
  breakpoints = { small: 640, medium: 1024, large: 1280 },
  ...props
}) => {
  // Generate srcSet string
  const srcSet = useMemo(() => {
    const sources = []

    if (src.small) sources.push(`${src.small} ${breakpoints.small}w`)
    if (src.medium) sources.push(`${src.medium} ${breakpoints.medium}w`)
    if (src.large) sources.push(`${src.large} ${breakpoints.large}w`)
    sources.push(`${src.original} ${breakpoints.large! * 2}w`)

    return sources.join(', ')
  }, [src, breakpoints])

  // Generate sizes string
  const sizes = useMemo(() => {
    const sizeQueries = []

    if (src.small) sizeQueries.push(`(max-width: ${breakpoints.small}px) ${breakpoints.small}px`)
    if (src.medium) sizeQueries.push(`(max-width: ${breakpoints.medium}px) ${breakpoints.medium}px`)
    if (src.large) sizeQueries.push(`(max-width: ${breakpoints.large}px) ${breakpoints.large}px`)
    sizeQueries.push(`${breakpoints.large! * 2}px`)

    return sizeQueries.join(', ')
  }, [breakpoints])

  return (
    <LazyLoadedImage
      {...props}
      src={src.original}
      srcSet={srcSet}
      sizes={sizes}
    />
  )
}

// Gallery thumbnail component
interface ThumbnailImageProps extends LazyLoadedImageProps {
  thumbnailSrc?: string
  fullSrc: string
  onExpand?: () => void
}

export const ThumbnailImage: React.FC<ThumbnailImageProps> = ({
  thumbnailSrc,
  fullSrc,
  onExpand,
  ...props
}) => {
  const [showFullSize, setShowFullSize] = useState(false)

  const handleClick = () => {
    if (!showFullSize) {
      // Preload full size image
      const img = new Image()
      img.onload = () => {
        setShowFullSize(true)
        onExpand?.()
      }
      img.src = fullSrc
    } else {
      onExpand?.()
    }
  }

  return (
    <div className="cursor-pointer" onClick={handleClick}>
      <LazyLoadedImage
        {...props}
        src={showFullSize ? fullSrc : thumbnailSrc || fullSrc}
      />
    </div>
  )
}

export default LazyLoadedImage