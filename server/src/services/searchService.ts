import Artwork from '../models/Artwork'
import User from '../models/User'
import { IUser } from '../models/User'

export interface SearchFilters {
  query?: string
  category?: string[]
  priceRange?: {
    min?: number
    max?: number
  }
  medium?: string[]
  tags?: string[]
  location?: {
    city?: string
    country?: string
    radius?: number // in kilometers
    coordinates?: [number, number]
  }
  artistExperience?: string[]
  yearCreated?: {
    min?: number
    max?: number
  }
  dimensions?: {
    minWidth?: number
    maxWidth?: number
    minHeight?: number
    maxHeight?: number
  }
  availability?: 'available' | 'all'
  featured?: boolean
  sortBy?: 'relevance' | 'price_asc' | 'price_desc' | 'newest' | 'oldest' | 'most_liked' | 'trending'
  page?: number
  limit?: number
}

export interface SearchResult {
  artworks: any[]
  totalCount: number
  page: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
  filters?: {
    categories: { name: string; count: number }[]
    mediums: { name: string; count: number }[]
    priceRanges: { range: string; count: number }[]
    locations: { city: string; country: string; count: number }[]
  }
}

export class SearchService {
  async searchArtworks(filters: SearchFilters, userId?: string): Promise<SearchResult> {
    const {
      query,
      category,
      priceRange,
      medium,
      tags,
      location,
      artistExperience,
      yearCreated,
      dimensions,
      availability = 'available',
      featured,
      sortBy = 'relevance',
      page = 1,
      limit = 20
    } = filters

    // Build aggregation pipeline
    const pipeline: any[] = []

    // Match stage - basic filtering
    const matchStage: any = {
      status: 'active'
    }

    if (availability === 'available') {
      matchStage.isAvailable = true
    }

    if (featured !== undefined) {
      matchStage.isFeatured = featured
    }

    if (category && category.length > 0) {
      matchStage.category = { $in: category }
    }

    if (medium && medium.length > 0) {
      matchStage.medium = { $in: medium }
    }

    if (tags && tags.length > 0) {
      matchStage.tags = { $in: tags }
    }

    if (priceRange) {
      matchStage.price = {}
      if (priceRange.min !== undefined) matchStage.price.$gte = priceRange.min
      if (priceRange.max !== undefined) matchStage.price.$lte = priceRange.max
    }

    if (yearCreated) {
      matchStage.yearCreated = {}
      if (yearCreated.min) matchStage.yearCreated.$gte = yearCreated.min
      if (yearCreated.max) matchStage.yearCreated.$lte = yearCreated.max
    }

    if (dimensions) {
      if (dimensions.minWidth || dimensions.maxWidth) {
        matchStage['dimensions.width'] = {}
        if (dimensions.minWidth) matchStage['dimensions.width'].$gte = dimensions.minWidth
        if (dimensions.maxWidth) matchStage['dimensions.width'].$lte = dimensions.maxWidth
      }
      if (dimensions.minHeight || dimensions.maxHeight) {
        matchStage['dimensions.height'] = {}
        if (dimensions.minHeight) matchStage['dimensions.height'].$gte = dimensions.minHeight
        if (dimensions.maxHeight) matchStage['dimensions.height'].$lte = dimensions.maxHeight
      }
    }

    if (location?.city || location?.country) {
      if (location.city) matchStage['location.city'] = new RegExp(location.city, 'i')
      if (location.country) matchStage['location.country'] = new RegExp(location.country, 'i')
    }

    pipeline.push({ $match: matchStage })

    // Text search stage
    if (query) {
      pipeline.unshift({
        $match: {
          $text: {
            $search: query,
            $caseSensitive: false,
            $diacriticSensitive: false
          }
        }
      })
      // Add text score for relevance sorting
      pipeline.push({
        $addFields: {
          score: { $meta: 'textScore' }
        }
      })
    }

    // Populate artist data and filter by experience if needed
    pipeline.push({
      $lookup: {
        from: 'users',
        localField: 'artist',
        foreignField: '_id',
        as: 'artistData'
      }
    })

    pipeline.push({
      $unwind: '$artistData'
    })

    // Filter by artist experience
    if (artistExperience && artistExperience.length > 0) {
      pipeline.push({
        $match: {
          'artistData.artistProfile.experienceLevel': { $in: artistExperience }
        }
      })
    }

    // Location-based filtering with radius
    if (location?.coordinates && location?.radius) {
      pipeline.push({
        $match: {
          'location.coordinates': {
            $near: {
              $geometry: {
                type: 'Point',
                coordinates: location.coordinates
              },
              $maxDistance: location.radius * 1000 // Convert km to meters
            }
          }
        }
      })
    }

    // Calculate engagement metrics for trending
    pipeline.push({
      $addFields: {
        trendingScore: {
          $add: [
            { $multiply: ['$views', 0.1] },
            { $multiply: [{ $size: '$likes' }, 2] },
            { $multiply: ['$socialMetrics.shareCount', 3] },
            { $multiply: ['$socialMetrics.saveCount', 1.5] }
          ]
        },
        likeCount: { $size: '$likes' }
      }
    })

    // Sorting
    const sortStage: any = {}
    switch (sortBy) {
      case 'price_asc':
        sortStage.price = 1
        break
      case 'price_desc':
        sortStage.price = -1
        break
      case 'newest':
        sortStage.createdAt = -1
        break
      case 'oldest':
        sortStage.createdAt = 1
        break
      case 'most_liked':
        sortStage.likeCount = -1
        break
      case 'trending':
        sortStage.trendingScore = -1
        break
      case 'relevance':
      default:
        if (query) {
          sortStage.score = { $meta: 'textScore' }
        } else {
          sortStage.createdAt = -1
        }
        break
    }

    pipeline.push({ $sort: sortStage })

    // Pagination
    const skip = (page - 1) * limit
    pipeline.push({ $skip: skip })
    pipeline.push({ $limit: limit })

    // Project final fields
    pipeline.push({
      $project: {
        title: 1,
        description: 1,
        images: 1,
        category: 1,
        tags: 1,
        price: 1,
        dimensions: 1,
        medium: 1,
        yearCreated: 1,
        isAvailable: 1,
        isFeatured: 1,
        views: 1,
        likeCount: 1,
        createdAt: 1,
        location: 1,
        socialMetrics: 1,
        boost: 1,
        score: 1,
        trendingScore: 1,
        artist: {
          _id: '$artistData._id',
          username: '$artistData.username',
          firstName: '$artistData.firstName',
          lastName: '$artistData.lastName',
          profileImage: '$artistData.profileImage',
          verificationStatus: '$artistData.verificationStatus',
          artistProfile: {
            experienceLevel: '$artistData.artistProfile.experienceLevel',
            specialties: '$artistData.artistProfile.specialties'
          }
        }
      }
    })

    // Execute search
    const [results, totalCountResult] = await Promise.all([
      Artwork.aggregate(pipeline),
      this.getSearchCount(filters, userId)
    ])

    const totalCount = totalCountResult
    const totalPages = Math.ceil(totalCount / limit)
    const hasNextPage = page < totalPages
    const hasPrevPage = page > 1

    return {
      artworks: results,
      totalCount,
      page,
      totalPages,
      hasNextPage,
      hasPrevPage
    }
  }

  async getSearchCount(filters: SearchFilters, userId?: string): Promise<number> {
    // Simplified count query (could be optimized further)
    const matchConditions: any = { status: 'active' }

    if (filters.availability === 'available') {
      matchConditions.isAvailable = true
    }

    if (filters.category?.length) {
      matchConditions.category = { $in: filters.category }
    }

    if (filters.priceRange) {
      matchConditions.price = {}
      if (filters.priceRange.min !== undefined) matchConditions.price.$gte = filters.priceRange.min
      if (filters.priceRange.max !== undefined) matchConditions.price.$lte = filters.priceRange.max
    }

    if (filters.query) {
      matchConditions.$text = { $search: filters.query }
    }

    return await Artwork.countDocuments(matchConditions)
  }

  async getSearchFilters(baseFilters?: Partial<SearchFilters>): Promise<SearchResult['filters']> {
    const pipeline = [
      { $match: { status: 'active', isAvailable: true } },
      {
        $lookup: {
          from: 'users',
          localField: 'artist',
          foreignField: '_id',
          as: 'artistData'
        }
      },
      { $unwind: '$artistData' },
      {
        $group: {
          _id: null,
          categories: {
            $push: {
              $cond: [
                { $ne: ['$category', null] },
                { name: '$category', count: 1 },
                null
              ]
            }
          },
          mediums: {
            $push: {
              $cond: [
                { $ne: ['$medium', null] },
                { name: '$medium', count: 1 },
                null
              ]
            }
          },
          locations: {
            $push: {
              $cond: [
                { $and: [{ $ne: ['$location.city', null] }, { $ne: ['$location.country', null] }] },
                { city: '$location.city', country: '$location.country', count: 1 },
                null
              ]
            }
          },
          priceStats: {
            $push: '$price'
          }
        }
      }
    ]

    const [result] = await Artwork.aggregate(pipeline)

    if (!result) {
      return {
        categories: [],
        mediums: [],
        priceRanges: [],
        locations: []
      }
    }

    // Process categories
    const categoryMap = new Map()
    result.categories.forEach((cat: any) => {
      if (cat) {
        categoryMap.set(cat.name, (categoryMap.get(cat.name) || 0) + 1)
      }
    })
    const categories = Array.from(categoryMap.entries()).map(([name, count]) => ({ name, count }))

    // Process mediums
    const mediumMap = new Map()
    result.mediums.forEach((med: any) => {
      if (med) {
        mediumMap.set(med.name, (mediumMap.get(med.name) || 0) + 1)
      }
    })
    const mediums = Array.from(mediumMap.entries()).map(([name, count]) => ({ name, count }))

    // Process locations
    const locationMap = new Map()
    result.locations.forEach((loc: any) => {
      if (loc) {
        const key = `${loc.city}, ${loc.country}`
        locationMap.set(key, {
          city: loc.city,
          country: loc.country,
          count: (locationMap.get(key)?.count || 0) + 1
        })
      }
    })
    const locations = Array.from(locationMap.values())

    // Generate price ranges
    const prices = result.priceStats.filter((p: number) => p != null).sort((a: number, b: number) => a - b)
    const priceRanges = [
      { range: 'Under $100', count: prices.filter((p: number) => p < 100).length },
      { range: '$100 - $500', count: prices.filter((p: number) => p >= 100 && p < 500).length },
      { range: '$500 - $1,000', count: prices.filter((p: number) => p >= 500 && p < 1000).length },
      { range: '$1,000 - $5,000', count: prices.filter((p: number) => p >= 1000 && p < 5000).length },
      { range: '$5,000+', count: prices.filter((p: number) => p >= 5000).length },
    ].filter(range => range.count > 0)

    return {
      categories: categories.sort((a, b) => b.count - a.count),
      mediums: mediums.sort((a, b) => b.count - a.count),
      priceRanges,
      locations: locations.sort((a, b) => b.count - a.count)
    }
  }

  async searchArtists(
    query: string,
    filters?: {
      experienceLevel?: string[]
      specialties?: string[]
      location?: string
      verificationStatus?: string
      availableForCommissions?: boolean
    },
    page = 1,
    limit = 20
  ): Promise<{
    artists: any[]
    totalCount: number
    page: number
    totalPages: number
  }> {
    const matchConditions: any = {
      role: 'artist',
      'privacy.searchable': true
    }

    if (query) {
      matchConditions.$text = { $search: query }
    }

    if (filters?.experienceLevel?.length) {
      matchConditions['artistProfile.experienceLevel'] = { $in: filters.experienceLevel }
    }

    if (filters?.specialties?.length) {
      matchConditions['artistProfile.specialties'] = { $in: filters.specialties }
    }

    if (filters?.verificationStatus) {
      matchConditions.verificationStatus = filters.verificationStatus
    }

    if (filters?.availableForCommissions !== undefined) {
      matchConditions['artistProfile.availableForCommissions'] = filters.availableForCommissions
    }

    if (filters?.location) {
      matchConditions.$or = [
        { 'location.city': new RegExp(filters.location, 'i') },
        { 'location.state': new RegExp(filters.location, 'i') },
        { 'location.country': new RegExp(filters.location, 'i') }
      ]
    }

    const skip = (page - 1) * limit

    const [artists, totalCount] = await Promise.all([
      User.find(matchConditions)
        .select('username firstName lastName profileImage bio location artistProfile verificationStatus analytics')
        .sort(query ? { score: { $meta: 'textScore' } } : { 'analytics.followerCount': -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(matchConditions)
    ])

    return {
      artists,
      totalCount,
      page,
      totalPages: Math.ceil(totalCount / limit)
    }
  }

  async getSuggestions(query: string, type: 'artworks' | 'artists' | 'tags' = 'artworks'): Promise<string[]> {
    if (type === 'tags') {
      // Get popular tags that match the query
      const results = await Artwork.aggregate([
        { $match: { status: 'active' } },
        { $unwind: '$tags' },
        { $match: { tags: new RegExp(query, 'i') } },
        { $group: { _id: '$tags', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
        { $project: { _id: 0, suggestion: '$_id' } }
      ])
      return results.map(r => r.suggestion)
    }

    if (type === 'artists') {
      const results = await User.find({
        role: 'artist',
        $or: [
          { username: new RegExp(query, 'i') },
          { firstName: new RegExp(query, 'i') },
          { lastName: new RegExp(query, 'i') }
        ]
      })
      .select('username firstName lastName')
      .limit(10)
      .lean()

      return results.map(u => `${u.firstName} ${u.lastName} (@${u.username})`)
    }

    // Artwork suggestions
    const results = await Artwork.find({
      status: 'active',
      $or: [
        { title: new RegExp(query, 'i') },
        { tags: new RegExp(query, 'i') },
        { medium: new RegExp(query, 'i') }
      ]
    })
    .select('title')
    .limit(10)
    .lean()

    return results.map(a => a.title)
  }
}