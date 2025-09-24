// Image optimization utilities
export class ImageOptimizer {
  static async compressImage(
    file: File,
    maxWidth: number = 1920,
    maxHeight: number = 1080,
    quality: number = 0.8
  ): Promise<Blob> {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      const img = new Image()

      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img

        if (width > maxWidth || height > maxHeight) {
          const aspectRatio = width / height

          if (width > height) {
            width = maxWidth
            height = width / aspectRatio
          } else {
            height = maxHeight
            width = height * aspectRatio
          }
        }

        canvas.width = width
        canvas.height = height

        // Draw and compress
        ctx.drawImage(img, 0, 0, width, height)

        canvas.toBlob(
          (blob) => resolve(blob!),
          'image/jpeg',
          quality
        )
      }

      img.src = URL.createObjectURL(file)
    })
  }

  static createThumbnail(
    file: File,
    width: number = 300,
    height: number = 300
  ): Promise<Blob> {
    return this.compressImage(file, width, height, 0.7)
  }

  static async generateWebPVersion(file: File): Promise<Blob | null> {
    try {
      return await this.compressImage(file, 1920, 1080, 0.8)
    } catch (error) {
      console.warn('WebP generation not supported:', error)
      return null
    }
  }
}

// Lazy loading utility with Intersection Observer
export class LazyLoader {
  private observer: IntersectionObserver | null = null
  private callbacks = new Map<Element, () => void>()

  constructor(options: IntersectionObserverInit = {}) {
    const defaultOptions: IntersectionObserverInit = {
      rootMargin: '100px',
      threshold: 0.1,
      ...options
    }

    if ('IntersectionObserver' in window) {
      this.observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const callback = this.callbacks.get(entry.target)
            if (callback) {
              callback()
              this.unobserve(entry.target)
            }
          }
        })
      }, defaultOptions)
    }
  }

  observe(element: Element, callback: () => void) {
    if (this.observer) {
      this.callbacks.set(element, callback)
      this.observer.observe(element)
    } else {
      // Fallback for browsers without Intersection Observer
      callback()
    }
  }

  unobserve(element: Element) {
    if (this.observer) {
      this.observer.unobserve(element)
      this.callbacks.delete(element)
    }
  }

  disconnect() {
    if (this.observer) {
      this.observer.disconnect()
      this.callbacks.clear()
    }
  }
}

// Create a singleton instance
export const lazyLoader = new LazyLoader()

// Virtual scrolling utility for large lists
export class VirtualScroller {
  private container: HTMLElement
  private itemHeight: number
  private buffer: number
  private items: any[]
  private visibleRange: { start: number; end: number } = { start: 0, end: 0 }

  constructor(
    container: HTMLElement,
    itemHeight: number,
    buffer: number = 5
  ) {
    this.container = container
    this.itemHeight = itemHeight
    this.buffer = buffer
    this.items = []

    this.setupScrollListener()
  }

  setItems(items: any[]) {
    this.items = items
    this.updateVisibleRange()
    this.render()
  }

  private setupScrollListener() {
    let ticking = false

    this.container.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          this.updateVisibleRange()
          this.render()
          ticking = false
        })
        ticking = true
      }
    })
  }

  private updateVisibleRange() {
    const containerHeight = this.container.clientHeight
    const scrollTop = this.container.scrollTop

    const visibleStart = Math.floor(scrollTop / this.itemHeight)
    const visibleEnd = Math.ceil((scrollTop + containerHeight) / this.itemHeight)

    this.visibleRange = {
      start: Math.max(0, visibleStart - this.buffer),
      end: Math.min(this.items.length, visibleEnd + this.buffer)
    }
  }

  private render() {
    // This would typically be called with a render callback
    // Implementation depends on the specific framework/library
    const event = new CustomEvent('virtualScroll', {
      detail: {
        visibleRange: this.visibleRange,
        items: this.items.slice(this.visibleRange.start, this.visibleRange.end)
      }
    })

    this.container.dispatchEvent(event)
  }

  getVisibleItems() {
    return this.items.slice(this.visibleRange.start, this.visibleRange.end)
  }

  getVisibleRange() {
    return this.visibleRange
  }
}

// Memory management utilities
export class MemoryManager {
  private static cache = new Map<string, any>()
  private static maxCacheSize = 100

  static set(key: string, value: any) {
    if (this.cache.size >= this.maxCacheSize) {
      // Remove oldest entry
      const firstKey = this.cache.keys().next().value
      this.cache.delete(firstKey)
    }

    this.cache.set(key, value)
  }

  static get(key: string) {
    return this.cache.get(key)
  }

  static has(key: string) {
    return this.cache.has(key)
  }

  static clear() {
    this.cache.clear()
  }

  static getMemoryUsage() {
    if ('memory' in performance) {
      return (performance as any).memory
    }
    return null
  }

  static cleanupBlobUrls(urls: string[]) {
    urls.forEach(url => {
      if (url.startsWith('blob:')) {
        URL.revokeObjectURL(url)
      }
    })
  }
}

// Network optimization
export class NetworkOptimizer {
  private static connectionInfo = (navigator as any).connection ||
                                  (navigator as any).mozConnection ||
                                  (navigator as any).webkitConnection

  static getConnectionType(): string {
    if (this.connectionInfo) {
      return this.connectionInfo.effectiveType || 'unknown'
    }
    return 'unknown'
  }

  static isSlowConnection(): boolean {
    if (this.connectionInfo) {
      return this.connectionInfo.effectiveType === 'slow-2g' ||
             this.connectionInfo.effectiveType === '2g'
    }
    return false
  }

  static getDataSaverPreference(): boolean {
    if (this.connectionInfo) {
      return this.connectionInfo.saveData === true
    }
    return false
  }

  static shouldReduceQuality(): boolean {
    return this.isSlowConnection() || this.getDataSaverPreference()
  }

  static getOptimalImageQuality(): number {
    if (this.isSlowConnection()) return 0.6
    if (this.getDataSaverPreference()) return 0.7
    return 0.8
  }

  static preloadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = src
    })
  }

  static preloadImages(sources: string[]): Promise<HTMLImageElement[]> {
    return Promise.all(sources.map(src => this.preloadImage(src)))
  }
}

// Battery optimization
export class BatteryOptimizer {
  private static batteryAPI: any = null

  static async init() {
    if ('getBattery' in navigator) {
      try {
        this.batteryAPI = await (navigator as any).getBattery()
      } catch (error) {
        console.warn('Battery API not available:', error)
      }
    }
  }

  static getBatteryLevel(): number {
    if (this.batteryAPI) {
      return this.batteryAPI.level
    }
    return 1 // Assume full battery if unknown
  }

  static isCharging(): boolean {
    if (this.batteryAPI) {
      return this.batteryAPI.charging
    }
    return true // Assume charging if unknown
  }

  static shouldReduceAnimations(): boolean {
    const batteryLevel = this.getBatteryLevel()
    const isCharging = this.isCharging()

    // Reduce animations if battery is low and not charging
    return batteryLevel < 0.2 && !isCharging
  }

  static shouldReduceBackgroundActivity(): boolean {
    const batteryLevel = this.getBatteryLevel()
    return batteryLevel < 0.1
  }
}

// Performance monitoring
export class PerformanceMonitor {
  private static metrics: { [key: string]: number[] } = {}

  static startTimer(label: string): number {
    const startTime = performance.now()
    return startTime
  }

  static endTimer(label: string, startTime: number) {
    const endTime = performance.now()
    const duration = endTime - startTime

    if (!this.metrics[label]) {
      this.metrics[label] = []
    }

    this.metrics[label].push(duration)

    // Keep only last 100 measurements
    if (this.metrics[label].length > 100) {
      this.metrics[label] = this.metrics[label].slice(-100)
    }

    console.debug(`${label}: ${duration.toFixed(2)}ms`)
    return duration
  }

  static getAverageTime(label: string): number {
    const times = this.metrics[label] || []
    if (times.length === 0) return 0

    return times.reduce((sum, time) => sum + time, 0) / times.length
  }

  static getAllMetrics() {
    const result: { [key: string]: { average: number; count: number } } = {}

    Object.keys(this.metrics).forEach(label => {
      result[label] = {
        average: this.getAverageTime(label),
        count: this.metrics[label].length
      }
    })

    return result
  }

  static clearMetrics() {
    this.metrics = {}
  }

  static measureFPS(duration: number = 5000): Promise<number> {
    return new Promise((resolve) => {
      let frameCount = 0
      const startTime = performance.now()

      function countFrame() {
        frameCount++
        const currentTime = performance.now()

        if (currentTime - startTime < duration) {
          requestAnimationFrame(countFrame)
        } else {
          const fps = (frameCount * 1000) / (currentTime - startTime)
          resolve(fps)
        }
      }

      requestAnimationFrame(countFrame)
    })
  }
}

// Initialize battery optimizer
BatteryOptimizer.init()

// Export performance decorators for React components
export function performanceTrack(label: string) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value

    descriptor.value = function (...args: any[]) {
      const startTime = PerformanceMonitor.startTimer(label)
      const result = originalMethod.apply(this, args)

      if (result instanceof Promise) {
        return result.finally(() => {
          PerformanceMonitor.endTimer(label, startTime)
        })
      } else {
        PerformanceMonitor.endTimer(label, startTime)
        return result
      }
    }

    return descriptor
  }
}