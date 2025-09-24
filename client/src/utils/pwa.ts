interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent
  }
}

class PWAManager {
  private deferredPrompt: BeforeInstallPromptEvent | null = null
  private isInstallable = false

  constructor() {
    this.init()
  }

  private init() {
    // Listen for the beforeinstallprompt event
    window.addEventListener('beforeinstallprompt', (e) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault()
      // Stash the event so it can be triggered later
      this.deferredPrompt = e as BeforeInstallPromptEvent
      this.isInstallable = true

      // Update UI to show install button
      this.showInstallButton()
    })

    // Listen for the app being installed
    window.addEventListener('appinstalled', () => {
      console.log('PWA was installed')
      this.isInstallable = false
      this.deferredPrompt = null
      this.hideInstallButton()

      // Track installation
      this.trackEvent('pwa_installed')
    })

    // Check if app is already installed
    if (this.isStandalone()) {
      this.hideInstallButton()
    }
  }

  public async promptInstall(): Promise<boolean> {
    if (!this.deferredPrompt) {
      console.log('Install prompt not available')
      return false
    }

    try {
      // Show the install prompt
      this.deferredPrompt.prompt()

      // Wait for the user to respond to the prompt
      const { outcome } = await this.deferredPrompt.userChoice

      if (outcome === 'accepted') {
        console.log('User accepted the install prompt')
        this.trackEvent('pwa_install_accepted')
        return true
      } else {
        console.log('User dismissed the install prompt')
        this.trackEvent('pwa_install_dismissed')
        return false
      }
    } catch (error) {
      console.error('Error showing install prompt:', error)
      return false
    } finally {
      // Clear the prompt
      this.deferredPrompt = null
      this.isInstallable = false
    }
  }

  public canInstall(): boolean {
    return this.isInstallable && !!this.deferredPrompt
  }

  public isStandalone(): boolean {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://')
    )
  }

  public isMobile(): boolean {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    )
  }

  public getInstallInstructions(): string {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)

    if (isIOS) {
      return 'To install this app on your iOS device, tap the share button and then "Add to Home Screen".'
    } else if (this.isMobile()) {
      return 'To install this app, tap the menu button in your browser and select "Add to Home Screen" or "Install App".'
    } else {
      return 'To install this app, click the install button in your browser\'s address bar or use the browser menu.'
    }
  }

  private showInstallButton() {
    // Dispatch custom event for UI components to listen to
    window.dispatchEvent(new CustomEvent('pwa-install-available'))
  }

  private hideInstallButton() {
    // Dispatch custom event for UI components to listen to
    window.dispatchEvent(new CustomEvent('pwa-install-unavailable'))
  }

  private trackEvent(eventName: string) {
    // You can integrate with your analytics service here
    if (typeof gtag !== 'undefined') {
      gtag('event', eventName, {
        event_category: 'PWA',
      })
    }
  }
}

// Notification manager for PWA push notifications
export class NotificationManager {
  private registration: ServiceWorkerRegistration | null = null

  async init() {
    if ('serviceWorker' in navigator) {
      try {
        this.registration = await navigator.serviceWorker.ready
        console.log('Service Worker is ready')
      } catch (error) {
        console.error('Service Worker registration failed:', error)
      }
    }
  }

  async requestPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.log('This browser does not support desktop notifications')
      return false
    }

    if (Notification.permission === 'granted') {
      return true
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission()
      return permission === 'granted'
    }

    return false
  }

  async showNotification(title: string, options: NotificationOptions = {}) {
    if (!this.registration) {
      await this.init()
    }

    const hasPermission = await this.requestPermission()
    if (!hasPermission) {
      console.log('Notification permission not granted')
      return
    }

    const defaultOptions: NotificationOptions = {
      icon: '/icons/icon-192x192.png',
      badge: '/icons/badge-72x72.png',
      vibrate: [200, 100, 200],
      ...options
    }

    if (this.registration) {
      this.registration.showNotification(title, defaultOptions)
    } else {
      new Notification(title, defaultOptions)
    }
  }

  async subscribeToNotifications(): Promise<PushSubscription | null> {
    if (!this.registration) {
      await this.init()
    }

    if (!this.registration) {
      return null
    }

    try {
      const subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(process.env.VITE_VAPID_PUBLIC_KEY || '')
      })

      // Send subscription to your server
      await this.sendSubscriptionToServer(subscription)

      return subscription
    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error)
      return null
    }
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4)
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/')

    const rawData = window.atob(base64)
    const outputArray = new Uint8Array(rawData.length)

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i)
    }
    return outputArray
  }

  private async sendSubscriptionToServer(subscription: PushSubscription) {
    // Send the subscription to your backend
    try {
      const response = await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(subscription)
      })

      if (!response.ok) {
        throw new Error('Failed to send subscription to server')
      }
    } catch (error) {
      console.error('Error sending subscription to server:', error)
    }
  }
}

// Create singleton instances
export const pwaManager = new PWAManager()
export const notificationManager = new NotificationManager()

// Initialize notification manager
notificationManager.init()

// Utility functions for detecting device capabilities
export const deviceCapabilities = {
  hasCamera: async (): Promise<boolean> => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices()
      return devices.some(device => device.kind === 'videoinput')
    } catch {
      return false
    }
  },

  hasGeolocation: (): boolean => {
    return 'geolocation' in navigator
  },

  supportsTouch: (): boolean => {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0
  },

  supportsVibration: (): boolean => {
    return 'vibrate' in navigator
  },

  getNetworkInfo: (): { effectiveType?: string; downlink?: number } => {
    const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection

    if (connection) {
      return {
        effectiveType: connection.effectiveType,
        downlink: connection.downlink
      }
    }

    return {}
  },

  isOnline: (): boolean => {
    return navigator.onLine
  }
}

// Performance monitoring for PWA
export const performanceMonitor = {
  measurePageLoad: () => {
    if ('performance' in window) {
      const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming

      return {
        domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
        loadComplete: perfData.loadEventEnd - perfData.loadEventStart,
        firstByte: perfData.responseStart - perfData.requestStart,
        domInteractive: perfData.domInteractive - perfData.navigationStart,
      }
    }
    return null
  },

  measureResourceLoad: (resourceUrl: string) => {
    if ('performance' in window) {
      const resourceEntries = performance.getEntriesByName(resourceUrl)
      if (resourceEntries.length > 0) {
        const entry = resourceEntries[0] as PerformanceResourceTiming
        return {
          duration: entry.duration,
          size: entry.transferSize,
          loadTime: entry.responseEnd - entry.requestStart
        }
      }
    }
    return null
  }
}