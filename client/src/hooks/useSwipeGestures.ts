import { useCallback, useRef, useState, TouchEvent, MouseEvent } from 'react'

interface SwipeConfig {
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  onSwipeUp?: () => void
  onSwipeDown?: () => void
  minSwipeDistance?: number
  maxSwipeTime?: number
}

interface TouchState {
  startX: number
  startY: number
  startTime: number
  isActive: boolean
}

export const useSwipeGestures = (config: SwipeConfig) => {
  const {
    onSwipeLeft,
    onSwipeRight,
    onSwipeUp,
    onSwipeDown,
    minSwipeDistance = 50,
    maxSwipeTime = 500
  } = config

  const touchState = useRef<TouchState>({
    startX: 0,
    startY: 0,
    startTime: 0,
    isActive: false
  })

  const handleStart = useCallback((clientX: number, clientY: number) => {
    touchState.current = {
      startX: clientX,
      startY: clientY,
      startTime: Date.now(),
      isActive: true
    }
  }, [])

  const handleEnd = useCallback((clientX: number, clientY: number) => {
    if (!touchState.current.isActive) return

    const { startX, startY, startTime } = touchState.current
    const endTime = Date.now()
    const deltaX = clientX - startX
    const deltaY = clientY - startY
    const deltaTime = endTime - startTime

    // Check if the swipe was fast enough
    if (deltaTime > maxSwipeTime) {
      touchState.current.isActive = false
      return
    }

    // Check if the swipe distance meets minimum requirement
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY)
    if (distance < minSwipeDistance) {
      touchState.current.isActive = false
      return
    }

    // Determine swipe direction
    const isHorizontal = Math.abs(deltaX) > Math.abs(deltaY)

    if (isHorizontal) {
      if (deltaX > 0) {
        onSwipeRight?.()
      } else {
        onSwipeLeft?.()
      }
    } else {
      if (deltaY > 0) {
        onSwipeDown?.()
      } else {
        onSwipeUp?.()
      }
    }

    touchState.current.isActive = false
  }, [onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, minSwipeDistance, maxSwipeTime])

  // Touch event handlers
  const handleTouchStart = useCallback((e: TouchEvent) => {
    const touch = e.touches[0]
    handleStart(touch.clientX, touch.clientY)
  }, [handleStart])

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    const touch = e.changedTouches[0]
    handleEnd(touch.clientX, touch.clientY)
  }, [handleEnd])

  // Mouse event handlers (for desktop testing)
  const handleMouseDown = useCallback((e: MouseEvent) => {
    handleStart(e.clientX, e.clientY)
  }, [handleStart])

  const handleMouseUp = useCallback((e: MouseEvent) => {
    handleEnd(e.clientX, e.clientY)
  }, [handleEnd])

  return {
    onTouchStart: handleTouchStart,
    onTouchEnd: handleTouchEnd,
    onMouseDown: handleMouseDown,
    onMouseUp: handleMouseUp,
  }
}

// Hook for handling pull-to-refresh gesture
export const usePullToRefresh = (onRefresh: () => void | Promise<void>) => {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [pullDistance, setPullDistance] = useState(0)
  const containerRef = useRef<HTMLElement>(null)

  const pullState = useRef({
    startY: 0,
    currentY: 0,
    isPulling: false,
    maxPull: 80,
    threshold: 60
  })

  const handleStart = useCallback((clientY: number) => {
    const container = containerRef.current
    if (!container) return

    // Only allow pull-to-refresh at the top of the container
    if (container.scrollTop === 0) {
      pullState.current.startY = clientY
      pullState.current.isPulling = true
    }
  }, [])

  const handleMove = useCallback((clientY: number) => {
    if (!pullState.current.isPulling) return

    const deltaY = clientY - pullState.current.startY

    if (deltaY > 0) {
      const distance = Math.min(deltaY * 0.5, pullState.current.maxPull)
      setPullDistance(distance)
      pullState.current.currentY = distance
    }
  }, [])

  const handleEnd = useCallback(async () => {
    if (!pullState.current.isPulling) return

    pullState.current.isPulling = false

    if (pullState.current.currentY >= pullState.current.threshold) {
      setIsRefreshing(true)
      try {
        await onRefresh()
      } finally {
        setIsRefreshing(false)
        setPullDistance(0)
      }
    } else {
      setPullDistance(0)
    }

    pullState.current.currentY = 0
  }, [onRefresh])

  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (e.touches.length === 1) {
      handleStart(e.touches[0].clientY)
    }
  }, [handleStart])

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (e.touches.length === 1 && pullState.current.isPulling) {
      e.preventDefault() // Prevent default scrolling
      handleMove(e.touches[0].clientY)
    }
  }, [handleMove])

  const handleTouchEnd = useCallback(() => {
    handleEnd()
  }, [handleEnd])

  return {
    ref: containerRef,
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd,
    pullDistance,
    isRefreshing,
    isPulling: pullState.current.isPulling
  }
}

// Hook for handling long press gestures
export const useLongPress = (
  onLongPress: () => void,
  { delay = 500, shouldPreventDefault = true } = {}
) => {
  const [isLongPressing, setIsLongPressing] = useState(false)
  const timeout = useRef<NodeJS.Timeout>()
  const target = useRef<EventTarget>()

  const start = useCallback((event: TouchEvent | MouseEvent) => {
    if (shouldPreventDefault && event.target) {
      event.target.addEventListener('touchend', preventDefault, { passive: false })
      target.current = event.target
    }

    timeout.current = setTimeout(() => {
      setIsLongPressing(true)
      onLongPress()
    }, delay)
  }, [onLongPress, delay, shouldPreventDefault])

  const clear = useCallback((event?: TouchEvent | MouseEvent) => {
    timeout.current && clearTimeout(timeout.current)
    setIsLongPressing(false)

    if (shouldPreventDefault && target.current) {
      target.current.removeEventListener('touchend', preventDefault)
    }
  }, [shouldPreventDefault])

  const preventDefault = useCallback((event: Event) => {
    event.preventDefault()
  }, [])

  return {
    onMouseDown: (e: MouseEvent) => start(e),
    onTouchStart: (e: TouchEvent) => start(e),
    onMouseUp: clear,
    onMouseLeave: clear,
    onTouchEnd: clear,
    isLongPressing
  }
}

// Hook for handling pinch-to-zoom gesture
export const usePinchZoom = (
  onZoom: (scale: number) => void,
  { minScale = 0.5, maxScale = 3 } = {}
) => {
  const lastDistance = useRef<number>(0)
  const lastScale = useRef<number>(1)

  const getDistance = (touch1: Touch, touch2: Touch) => {
    const dx = touch1.clientX - touch2.clientX
    const dy = touch1.clientY - touch2.clientY
    return Math.sqrt(dx * dx + dy * dy)
  }

  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (e.touches.length === 2) {
      lastDistance.current = getDistance(e.touches[0], e.touches[1])
    }
  }, [])

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (e.touches.length === 2) {
      e.preventDefault()

      const currentDistance = getDistance(e.touches[0], e.touches[1])
      const scale = currentDistance / lastDistance.current

      if (scale !== 1) {
        const newScale = Math.max(minScale, Math.min(maxScale, lastScale.current * scale))
        onZoom(newScale)
        lastScale.current = newScale
        lastDistance.current = currentDistance
      }
    }
  }, [onZoom, minScale, maxScale])

  const handleTouchEnd = useCallback(() => {
    lastDistance.current = 0
  }, [])

  return {
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd
  }
}

// Utility to detect device orientation
export const useDeviceOrientation = () => {
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait')

  const updateOrientation = useCallback(() => {
    const isPortrait = window.innerHeight > window.innerWidth
    setOrientation(isPortrait ? 'portrait' : 'landscape')
  }, [])

  // Set up event listeners
  useState(() => {
    updateOrientation()
    window.addEventListener('resize', updateOrientation)
    window.addEventListener('orientationchange', updateOrientation)

    return () => {
      window.removeEventListener('resize', updateOrientation)
      window.removeEventListener('orientationchange', updateOrientation)
    }
  })

  return orientation
}