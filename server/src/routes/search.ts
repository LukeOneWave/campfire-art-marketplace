import express from 'express'
import { SearchService, SearchFilters } from '../services/searchService'
import { RecommendationService } from '../services/recommendationService'
import { authenticateToken } from '../middleware/auth'

const router = express.Router()
const searchService = new SearchService()
const recommendationService = new RecommendationService()

// Search artworks
router.get('/artworks', async (req, res) => {
  try {
    const filters: SearchFilters = {
      query: req.query.q as string,
      category: req.query.category ? (req.query.category as string).split(',') : undefined,
      medium: req.query.medium ? (req.query.medium as string).split(',') : undefined,
      tags: req.query.tags ? (req.query.tags as string).split(',') : undefined,
      priceRange: req.query.minPrice || req.query.maxPrice ? {
        min: req.query.minPrice ? parseInt(req.query.minPrice as string) : undefined,
        max: req.query.maxPrice ? parseInt(req.query.maxPrice as string) : undefined
      } : undefined,
      location: req.query.city || req.query.country ? {
        city: req.query.city as string,
        country: req.query.country as string,
        radius: req.query.radius ? parseInt(req.query.radius as string) : undefined,
        coordinates: req.query.lat && req.query.lng ? [
          parseFloat(req.query.lng as string),
          parseFloat(req.query.lat as string)
        ] : undefined
      } : undefined,
      artistExperience: req.query.experience ? (req.query.experience as string).split(',') : undefined,
      yearCreated: req.query.minYear || req.query.maxYear ? {
        min: req.query.minYear ? parseInt(req.query.minYear as string) : undefined,
        max: req.query.maxYear ? parseInt(req.query.maxYear as string) : undefined
      } : undefined,
      dimensions: req.query.minWidth || req.query.maxWidth || req.query.minHeight || req.query.maxHeight ? {
        minWidth: req.query.minWidth ? parseInt(req.query.minWidth as string) : undefined,
        maxWidth: req.query.maxWidth ? parseInt(req.query.maxWidth as string) : undefined,
        minHeight: req.query.minHeight ? parseInt(req.query.minHeight as string) : undefined,
        maxHeight: req.query.maxHeight ? parseInt(req.query.maxHeight as string) : undefined
      } : undefined,
      availability: req.query.availability as 'available' | 'all',
      featured: req.query.featured === 'true',
      sortBy: req.query.sort as any || 'relevance',
      page: req.query.page ? parseInt(req.query.page as string) : 1,
      limit: req.query.limit ? Math.min(parseInt(req.query.limit as string), 100) : 20
    }

    const userId = (req as any).user?.id
    const results = await searchService.searchArtworks(filters, userId)

    res.json({
      success: true,
      data: results
    })
  } catch (error) {
    console.error('Artwork search error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to search artworks'
    })
  }
})

// Search artists
router.get('/artists', async (req, res) => {
  try {
    const query = req.query.q as string
    const filters = {
      experienceLevel: req.query.experience ? (req.query.experience as string).split(',') : undefined,
      specialties: req.query.specialties ? (req.query.specialties as string).split(',') : undefined,
      location: req.query.location as string,
      verificationStatus: req.query.verified as string,
      availableForCommissions: req.query.commissions === 'true'
    }
    const page = req.query.page ? parseInt(req.query.page as string) : 1
    const limit = req.query.limit ? Math.min(parseInt(req.query.limit as string), 50) : 20

    const results = await searchService.searchArtists(query, filters, page, limit)

    res.json({
      success: true,
      data: results
    })
  } catch (error) {
    console.error('Artist search error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to search artists'
    })
  }
})

// Get search suggestions
router.get('/suggestions', async (req, res) => {
  try {
    const query = req.query.q as string
    const type = req.query.type as 'artworks' | 'artists' | 'tags' || 'artworks'

    if (!query || query.length < 2) {
      return res.json({
        success: true,
        data: { suggestions: [] }
      })
    }

    const suggestions = await searchService.getSuggestions(query, type)

    res.json({
      success: true,
      data: { suggestions }
    })
  } catch (error) {
    console.error('Suggestions error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get suggestions'
    })
  }
})

// Get search filters and facets
router.get('/filters', async (req, res) => {
  try {
    const baseFilters: Partial<SearchFilters> = {
      category: req.query.category ? (req.query.category as string).split(',') : undefined,
      priceRange: req.query.minPrice || req.query.maxPrice ? {
        min: req.query.minPrice ? parseInt(req.query.minPrice as string) : undefined,
        max: req.query.maxPrice ? parseInt(req.query.maxPrice as string) : undefined
      } : undefined
    }

    const filters = await searchService.getSearchFilters(baseFilters)

    res.json({
      success: true,
      data: filters
    })
  } catch (error) {
    console.error('Filters error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get search filters'
    })
  }
})

// Get personalized recommendations
router.get('/recommendations', authenticateToken, async (req, res) => {
  try {
    const userId = (req as any).user.id
    const algorithm = req.query.algorithm as any || 'hybrid'
    const limit = req.query.limit ? Math.min(parseInt(req.query.limit as string), 50) : 20
    const excludeIds = req.query.exclude ? (req.query.exclude as string).split(',') : []

    const recommendations = await recommendationService.getPersonalizedRecommendations({
      userId,
      algorithm,
      limit,
      excludeArtworkIds: excludeIds
    })

    res.json({
      success: true,
      data: recommendations
    })
  } catch (error) {
    console.error('Recommendations error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get recommendations'
    })
  }
})

// Get trending content
router.get('/trending', async (req, res) => {
  try {
    const limit = req.query.limit ? Math.min(parseInt(req.query.limit as string), 50) : 20

    const trending = await recommendationService.getTrendingRecommendations(
      'dummy-user-id', // We'll use this for public trending
      limit,
      []
    )

    res.json({
      success: true,
      data: trending
    })
  } catch (error) {
    console.error('Trending error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get trending content'
    })
  }
})

// Get featured content
router.get('/featured', async (req, res) => {
  try {
    const limit = req.query.limit ? Math.min(parseInt(req.query.limit as string), 20) : 10

    const featured = await recommendationService.getFeaturedContent(limit)

    res.json({
      success: true,
      data: { artworks: featured }
    })
  } catch (error) {
    console.error('Featured content error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get featured content'
    })
  }
})

// Get similar artworks
router.get('/similar/:artworkId', async (req, res) => {
  try {
    const { artworkId } = req.params
    const limit = req.query.limit ? Math.min(parseInt(req.query.limit as string), 12) : 6

    const similar = await recommendationService.getSimilarArtworks(artworkId, limit)

    res.json({
      success: true,
      data: { artworks: similar }
    })
  } catch (error) {
    console.error('Similar artworks error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get similar artworks'
    })
  }
})

export default router