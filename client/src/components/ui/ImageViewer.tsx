import React, { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Download,
  Heart,
  Share2,
  Info,
  Maximize,
  Minimize
} from 'lucide-react'
import { GalleryImage } from './ImageGallery'

interface ImageViewerProps {
  images: GalleryImage[]
  currentIndex: number
  isOpen: boolean
  onClose: () => void
  onIndexChange?: (index: number) => void
  onImageLike?: (imageId: string) => void
  onImageShare?: (image: GalleryImage) => void
  onImageDownload?: (image: GalleryImage) => void
  showInfo?: boolean
  enableZoom?: boolean
  enableRotation?: boolean
  enableFullscreen?: boolean
  className?: string
}

const ImageViewer: React.FC<ImageViewerProps> = ({
  images,
  currentIndex,
  isOpen,
  onClose,
  onIndexChange,
  onImageLike,
  onImageShare,
  onImageDownload,
  showInfo = true,
  enableZoom = true,
  enableRotation = true,
  enableFullscreen = true,
  className = ''
}) => {
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [showControls, setShowControls] = useState(true)
  const [showInfoPanel, setShowInfoPanel] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const viewerRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const controlsTimeoutRef = useRef<NodeJS.Timeout>()

  const currentImage = images[currentIndex]

  // Reset image state when image changes
  useEffect(() => {
    setZoom(1)
    setRotation(0)
    setPan({ x: 0, y: 0 })
    setIsDragging(false)
  }, [currentIndex])

  // Hide controls after inactivity
  useEffect(() => {
    const resetTimeout = () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current)
      }
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false)
      }, 3000)
    }

    if (isOpen && !showInfoPanel) {
      resetTimeout()
    }

    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current)
      }
    }
  }, [isOpen, showInfoPanel, showControls])

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape':
          onClose()
          break
        case 'ArrowLeft':
          goToPrevious()
          break
        case 'ArrowRight':
          goToNext()
          break
        case '+':
        case '=':
          zoomIn()
          break
        case '-':
          zoomOut()
          break
        case '0':
          resetZoom()
          break
        case 'r':
          rotateImage()
          break
        case 'i':
          toggleInfoPanel()
          break
        case 'f':
          if (enableFullscreen) {
            toggleFullscreen()
          }
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, currentIndex, zoom, rotation])

  // Navigation functions
  const goToPrevious = useCallback(() => {
    if (currentIndex > 0) {
      onIndexChange?.(currentIndex - 1)
    }
  }, [currentIndex, onIndexChange])

  const goToNext = useCallback(() => {
    if (currentIndex < images.length - 1) {
      onIndexChange?.(currentIndex + 1)
    }
  }, [currentIndex, images.length, onIndexChange])

  // Zoom functions
  const zoomIn = useCallback(() => {
    if (!enableZoom) return
    setZoom(prev => Math.min(prev * 1.5, 5))
  }, [enableZoom])

  const zoomOut = useCallback(() => {
    if (!enableZoom) return
    setZoom(prev => Math.max(prev / 1.5, 0.25))
  }, [enableZoom])

  const resetZoom = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])

  // Rotation function
  const rotateImage = useCallback(() => {
    if (!enableRotation) return
    setRotation(prev => (prev + 90) % 360)
  }, [enableRotation])

  // Pan functions
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (zoom <= 1) return
    setIsDragging(true)
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y })
    e.preventDefault()
  }, [zoom, pan])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || zoom <= 1) return
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    })
  }, [isDragging, dragStart, zoom])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  // Touch/gesture support
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (!enableZoom) return
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.9 : 1.1
    setZoom(prev => Math.min(Math.max(prev * delta, 0.25), 5))
  }, [enableZoom])

  // Fullscreen functions
  const toggleFullscreen = useCallback(async () => {
    if (!enableFullscreen || !viewerRef.current) return

    try {
      if (!document.fullscreenElement) {
        await viewerRef.current.requestFullscreen()
        setIsFullscreen(true)
      } else {
        await document.exitFullscreen()
        setIsFullscreen(false)
      }
    } catch (error) {
      console.error('Fullscreen error:', error)
    }
  }, [enableFullscreen])

  // Info panel toggle
  const toggleInfoPanel = useCallback(() => {
    setShowInfoPanel(prev => !prev)
  }, [])

  // Download function
  const handleDownload = useCallback(async () => {
    if (!onImageDownload || !currentImage) return
    onImageDownload(currentImage)
  }, [currentImage, onImageDownload])

  // Mouse move handler to show controls
  const handleMouseMove = useCallback(() => {
    setShowControls(true)
  }, [])

  if (!isOpen || !currentImage) return null

  return (
    <AnimatePresence>
      <motion.div
        ref={viewerRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className={`fixed inset-0 z-50 bg-black bg-opacity-95 flex items-center justify-center ${className}`}
        onMouseMove={handleMouseMove}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
      >
        {/* Background overlay */}
        <div className="absolute inset-0 bg-black" onClick={onClose} />

        {/* Image container */}
        <div
          className="relative w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onWheel={handleWheel}
        >
          <motion.img
            ref={imageRef}
            key={currentImage.id}
            src={currentImage.large || currentImage.url}
            alt={currentImage.title || 'Image'}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="max-w-full max-h-full object-contain select-none"
            style={{
              transform: `scale(${zoom}) rotate(${rotation}deg) translate(${pan.x / zoom}px, ${pan.y / zoom}px)`,
              cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default'
            }}
            draggable={false}
          />
        </div>

        {/* Controls */}
        <AnimatePresence>
          {showControls && (
            <>
              {/* Top controls */}
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="absolute top-4 left-4 right-4 flex items-center justify-between z-10"
              >
                <div className="flex items-center space-x-2">
                  <span className="text-white text-sm bg-black bg-opacity-50 px-3 py-1 rounded">
                    {currentIndex + 1} of {images.length}
                  </span>
                  {currentImage.title && (
                    <span className="text-white text-sm bg-black bg-opacity-50 px-3 py-1 rounded max-w-md truncate">
                      {currentImage.title}
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  {showInfo && (
                    <button
                      onClick={toggleInfoPanel}
                      className={`p-2 text-white hover:bg-white hover:bg-opacity-20 rounded transition-colors ${
                        showInfoPanel ? 'bg-white bg-opacity-20' : ''
                      }`}
                    >
                      <Info className="w-5 h-5" />
                    </button>
                  )}
                  {enableFullscreen && (
                    <button
                      onClick={toggleFullscreen}
                      className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded transition-colors"
                    >
                      {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                    </button>
                  )}
                  <button
                    onClick={onClose}
                    className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>

              {/* Navigation arrows */}
              {images.length > 1 && (
                <>
                  {currentIndex > 0 && (
                    <motion.button
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      onClick={goToPrevious}
                      className="absolute left-4 top-1/2 transform -translate-y-1/2 p-3 text-white hover:bg-white hover:bg-opacity-20 rounded-full transition-colors z-10"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </motion.button>
                  )}
                  {currentIndex < images.length - 1 && (
                    <motion.button
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      onClick={goToNext}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 p-3 text-white hover:bg-white hover:bg-opacity-20 rounded-full transition-colors z-10"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </motion.button>
                  )}
                </>
              )}

              {/* Bottom controls */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center space-x-2 bg-black bg-opacity-50 rounded-lg px-4 py-2"
              >
                {enableZoom && (
                  <>
                    <button
                      onClick={zoomOut}
                      disabled={zoom <= 0.25}
                      className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded disabled:opacity-50 transition-colors"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <span className="text-white text-sm min-w-[4rem] text-center">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      onClick={zoomIn}
                      disabled={zoom >= 5}
                      className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded disabled:opacity-50 transition-colors"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </>
                )}

                {enableRotation && (
                  <button
                    onClick={rotateImage}
                    className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded transition-colors"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                )}

                {onImageLike && (
                  <button
                    onClick={() => onImageLike(currentImage.id)}
                    className={`p-2 text-white hover:bg-white hover:bg-opacity-20 rounded transition-colors ${
                      currentImage.isLiked ? 'text-red-400' : ''
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${currentImage.isLiked ? 'fill-current' : ''}`} />
                  </button>
                )}

                {onImageShare && (
                  <button
                    onClick={() => onImageShare(currentImage)}
                    className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                )}

                {onImageDownload && (
                  <button
                    onClick={handleDownload}
                    className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded transition-colors"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Info panel */}
        <AnimatePresence>
          {showInfoPanel && showInfo && (
            <motion.div
              initial={{ opacity: 0, x: 300 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 300 }}
              className="absolute top-0 right-0 bottom-0 w-80 bg-black bg-opacity-90 text-white p-6 overflow-y-auto z-10"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Image Details</h3>
                  <button
                    onClick={toggleInfoPanel}
                    className="p-1 hover:bg-white hover:bg-opacity-20 rounded"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {currentImage.title && (
                  <div>
                    <h4 className="font-medium mb-1">Title</h4>
                    <p className="text-gray-300">{currentImage.title}</p>
                  </div>
                )}

                {currentImage.description && (
                  <div>
                    <h4 className="font-medium mb-1">Description</h4>
                    <p className="text-gray-300">{currentImage.description}</p>
                  </div>
                )}

                {currentImage.artist && (
                  <div>
                    <h4 className="font-medium mb-1">Artist</h4>
                    <div className="flex items-center space-x-2">
                      {currentImage.artist.avatar && (
                        <img
                          src={currentImage.artist.avatar}
                          alt={currentImage.artist.name}
                          className="w-8 h-8 rounded-full"
                        />
                      )}
                      <p className="text-gray-300">{currentImage.artist.name}</p>
                    </div>
                  </div>
                )}

                {currentImage.metadata && (
                  <div>
                    <h4 className="font-medium mb-1">Technical Details</h4>
                    <div className="space-y-1 text-gray-300 text-sm">
                      {currentImage.metadata.width && currentImage.metadata.height && (
                        <p>Dimensions: {currentImage.metadata.width} × {currentImage.metadata.height}px</p>
                      )}
                      {currentImage.metadata.size && (
                        <p>File size: {(currentImage.metadata.size / (1024 * 1024)).toFixed(1)} MB</p>
                      )}
                      {currentImage.metadata.format && (
                        <p>Format: {currentImage.metadata.format.toUpperCase()}</p>
                      )}
                    </div>
                  </div>
                )}

                {(currentImage.likesCount !== undefined || currentImage.isLiked !== undefined) && (
                  <div>
                    <h4 className="font-medium mb-1">Engagement</h4>
                    <div className="flex items-center space-x-4 text-gray-300">
                      {currentImage.likesCount !== undefined && (
                        <div className="flex items-center space-x-1">
                          <Heart className="w-4 h-4" />
                          <span>{currentImage.likesCount} likes</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading indicator */}
        <div className="absolute bottom-4 right-4">
          <div className="w-2 h-2 bg-white bg-opacity-50 rounded animate-pulse"></div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

export default ImageViewer