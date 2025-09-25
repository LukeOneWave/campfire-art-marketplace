import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import toast from 'react-hot-toast'

// Create main axios instance
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5002/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 seconds timeout
})

// Token management
class TokenManager {
  private static readonly TOKEN_KEY = 'campfire-auth'

  static getToken(): string | null {
    try {
      const authData = localStorage.getItem(this.TOKEN_KEY)
      if (authData) {
        const parsed = JSON.parse(authData)
        return parsed.state?.token || null
      }
    } catch (error) {
      console.warn('Failed to parse auth token from localStorage:', error)
    }
    return null
  }

  static setToken(token: string): void {
    // Token is already managed by zustand store
    // This method exists for consistency but zustand handles persistence
  }

  static removeToken(): void {
    // Token removal is handled by zustand store
    // This method exists for consistency but zustand handles persistence
  }

  static isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      const currentTime = Math.floor(Date.now() / 1000)
      return payload.exp < currentTime
    } catch {
      return true
    }
  }
}

// Request interceptor to add auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = TokenManager.getToken()

    if (token && !TokenManager.isTokenExpired(token)) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Add request ID for debugging
    config.headers['X-Request-ID'] = crypto.randomUUID()

    return config
  },
  (error: AxiosError) => {
    console.error('Request interceptor error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor to handle common responses and errors
api.interceptors.response.use(
  (response: AxiosResponse) => {
    // Handle successful responses
    return response
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    // Handle network errors
    if (!error.response) {
      toast.error('Network error. Please check your connection.')
      return Promise.reject(error)
    }

    // Handle different HTTP status codes
    switch (error.response.status) {
      case 401:
        // Unauthorized - token expired or invalid
        if (!originalRequest._retry) {
          originalRequest._retry = true

          // Clear auth state and redirect to login
          const { useAuthStore } = await import('../stores/authStore')
          const { logout } = useAuthStore.getState()

          toast.error('Your session has expired. Please log in again.')
          await logout()

          // Redirect to login page
          if (typeof window !== 'undefined') {
            window.location.href = '/login'
          }
        }
        break

      case 403:
        // Forbidden - insufficient permissions
        toast.error('You do not have permission to perform this action.')
        break

      case 404:
        // Not found
        console.warn('API endpoint not found:', error.config?.url)
        break

      case 409:
        // Conflict - usually validation errors
        const conflictMessage = error.response.data?.message || 'A conflict occurred'
        toast.error(conflictMessage)
        break

      case 429:
        // Rate limiting
        toast.error('Too many requests. Please slow down and try again later.')
        break

      case 500:
        // Server error
        toast.error('Server error. Please try again later.')
        console.error('Server error:', error.response.data)
        break

      case 502:
      case 503:
      case 504:
        // Server unavailable
        toast.error('Service temporarily unavailable. Please try again later.')
        break

      default:
        // Generic error handling
        const errorMessage = error.response.data?.message || 'An unexpected error occurred'
        console.error('API Error:', {
          status: error.response.status,
          data: error.response.data,
          url: error.config?.url,
          method: error.config?.method
        })

        // Only show toast for unexpected errors (not validation errors)
        if (error.response.status >= 500) {
          toast.error(errorMessage)
        }
    }

    return Promise.reject(error)
  }
)

// Specialized axios instance for file uploads
export const uploadAPI = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5002/api',
  headers: {
    'Content-Type': 'multipart/form-data',
  },
  timeout: 60000, // 60 seconds for file uploads
})

// Add the same interceptors to upload API
uploadAPI.interceptors.request.use(api.interceptors.request.handlers[0].fulfilled)
uploadAPI.interceptors.response.use(
  api.interceptors.response.handlers[0].fulfilled,
  api.interceptors.response.handlers[0].rejected
)

// API helper functions
export const apiHelpers = {
  // Generic GET request
  get: <T = any>(url: string, config?: any) =>
    api.get<T>(url, config).then(response => response.data),

  // Generic POST request
  post: <T = any>(url: string, data?: any, config?: any) =>
    api.post<T>(url, data, config).then(response => response.data),

  // Generic PUT request
  put: <T = any>(url: string, data?: any, config?: any) =>
    api.put<T>(url, data, config).then(response => response.data),

  // Generic PATCH request
  patch: <T = any>(url: string, data?: any, config?: any) =>
    api.patch<T>(url, data, config).then(response => response.data),

  // Generic DELETE request
  delete: <T = any>(url: string, config?: any) =>
    api.delete<T>(url, config).then(response => response.data),

  // File upload helper
  uploadFile: <T = any>(url: string, file: File, onProgress?: (progress: number) => void) => {
    const formData = new FormData()
    formData.append('file', file)

    return uploadAPI.post<T>(url, formData, {
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          onProgress(progress)
        }
      },
    }).then(response => response.data)
  },

  // Multiple file upload helper
  uploadFiles: <T = any>(url: string, files: File[], onProgress?: (progress: number) => void) => {
    const formData = new FormData()
    files.forEach((file, index) => {
      formData.append(`files[${index}]`, file)
    })

    return uploadAPI.post<T>(url, formData, {
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          onProgress(progress)
        }
      },
    }).then(response => response.data)
  },
}

// Export default as main API instance
export default api