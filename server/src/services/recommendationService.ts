import Artwork from '../models/Artwork'
import User from '../models/User'
import SwipeAction from '../models/SwipeAction'
import Match from '../models/Match'
import { UserAnalytics } from '../models/Analytics'
import mongoose from 'mongoose'

export interface RecommendationOptions {
  userId: string
  limit?: number
  excludeArtworkIds?: string[]
  algorithm?: 'collaborative' | 'content_based' | 'hybrid' | 'trending' | 'location_based'
}

export interface RecommendationResult {
  artworks: any[]
  algorithm: string
  confidence: number
  explanation?: string
}

export class RecommendationService {
  async getPersonalizedRecommendations(options: RecommendationOptions): Promise<RecommendationResult> {
    const { userId, limit = 20, excludeArtworkIds = [], algorithm = 'hybrid' } = options

    const user = await User.findById(userId).lean()
    if (!user) {
      throw new Error('User not found')
    }

    switch (algorithm) {
      case 'collaborative':
        return this.getCollaborativeRecommendations(userId, limit, excludeArtworkIds)
      case 'content_based':
        return this.getContentBasedRecommendations(userId, limit, excludeArtworkIds)
      case 'trending':
        return this.getTrendingRecommendations(userId, limit, excludeArtworkIds)
      case 'location_based':
        return this.getLocationBasedRecommendations(userId, limit, excludeArtworkIds)
      case 'hybrid':
      default:
        return this.getHybridRecommendations(userId, limit, excludeArtworkIds)
    }
  }

  private async getCollaborativeRecommendations(
    userId: string,
    limit: number,
    excludeIds: string[]
  ): Promise<RecommendationResult> {
    // Find users with similar tastes based on swipe actions
    const userSwipes = await SwipeAction.find({ user: userId, action: 'like' }).select('artwork').lean()
    const likedArtworkIds = userSwipes.map(s => s.artwork.toString())

    if (likedArtworkIds.length === 0) {
      // Fallback to trending if no swipe history
      return this.getTrendingRecommendations(userId, limit, excludeIds)
    }

    // Find users who liked similar artworks
    const similarUsers = await SwipeAction.aggregate([
      {
        $match: {
          artwork: { $in: likedArtworkIds.map(id => new mongoose.Types.ObjectId(id)) },
          user: { $ne: new mongoose.Types.ObjectId(userId) },
          action: 'like'
        }
      },
      {
        $group: {
          _id: '$user',
          commonLikes: { $sum: 1 },
          artworks: { $push: '$artwork' }
        }
      },
      {
        $match: { commonLikes: { $gte: 2 } } // At least 2 common likes
      },
      {
        $sort: { commonLikes: -1 }
      },
      {
        $limit: 50 // Top 50 similar users
      }
    ])

    if (similarUsers.length === 0) {
      return this.getContentBasedRecommendations(userId, limit, excludeIds)
    }

    const similarUserIds = similarUsers.map(u => u._id)

    // Get artworks liked by similar users that this user hasn't seen
    const recommendations = await SwipeAction.aggregate([
      {
        $match: {
          user: { $in: similarUserIds },
          action: { $in: ['like', 'super_like'] }
        }
      },
      {
        $group: {
          _id: '$artwork',
          score: { $sum: { $cond: [{ $eq: ['$action', 'super_like'] }, 3, 1] } },
          likedBy: { $push: '$user' }
        }
      },
      {
        $lookup: {
          from: 'artworks',
          localField: '_id',
          foreignField: '_id',
          as: 'artwork'
        }
      },
      {
        $unwind: '$artwork'
      },
      {
        $match: {
          '_id': {
            $nin: [
              ...likedArtworkIds.map(id => new mongoose.Types.ObjectId(id)),
              ...excludeIds.map(id => new mongoose.Types.ObjectId(id))
            ]
          },
          'artwork.status': 'active',
          'artwork.isAvailable': true
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'artwork.artist',
          foreignField: '_id',
          as: 'artist'
        }
      },
      {
        $unwind: '$artist'
      },
      {
        $addFields: {
          'artwork.artist': {
            _id: '$artist._id',
            username: '$artist.username',
            firstName: '$artist.firstName',
            lastName: '$artist.lastName',
            profileImage: '$artist.profileImage'
          }
        }
      },
      {
        $sort: { score: -1 }
      },
      {
        $limit: limit
      },
      {
        $project: {
          _id: '$artwork._id',
          title: '$artwork.title',
          description: '$artwork.description',
          images: '$artwork.images',
          category: '$artwork.category',
          price: '$artwork.price',
          artist: '$artwork.artist',
          score: 1
        }
      }
    ])

    return {
      artworks: recommendations,
      algorithm: 'collaborative',
      confidence: Math.min(similarUsers.length / 10, 1), // Confidence based on number of similar users
      explanation: `Based on ${similarUsers.length} users with similar tastes`
    }
  }

  private async getContentBasedRecommendations(
    userId: string,
    limit: number,
    excludeIds: string[]
  ): Promise<RecommendationResult> {
    const user = await User.findById(userId).lean()
    if (!user) {
      throw new Error('User not found')
    }

    // Get user's artwork preferences from their swipe history
    const userSwipes = await SwipeAction.find({ user: userId, action: { $in: ['like', 'super_like'] } })
      .populate('artwork', 'category tags medium price')
      .lean()

    if (userSwipes.length === 0) {
      return this.getTrendingRecommendations(userId, limit, excludeIds)
    }

    // Analyze preferences
    const preferences = {
      categories: new Map<string, number>(),
      tags: new Map<string, number>(),
      mediums: new Map<string, number>(),
      priceRange: { min: Infinity, max: 0, avg: 0 }
    }

    let totalPrice = 0
    let priceCount = 0

    userSwipes.forEach(swipe => {
      const artwork = swipe.artwork as any
      if (!artwork) return

      // Count categories
      if (artwork.category) {
        const weight = swipe.action === 'super_like' ? 3 : 1
        preferences.categories.set(artwork.category, (preferences.categories.get(artwork.category) || 0) + weight)
      }

      // Count tags
      if (artwork.tags) {
        artwork.tags.forEach((tag: string) => {
          const weight = swipe.action === 'super_like' ? 3 : 1
          preferences.tags.set(tag, (preferences.tags.get(tag) || 0) + weight)
        })
      }

      // Count mediums
      if (artwork.medium) {
        const weight = swipe.action === 'super_like' ? 3 : 1
        preferences.mediums.set(artwork.medium, (preferences.mediums.get(artwork.medium) || 0) + weight)
      }

      // Price analysis
      if (artwork.price) {
        totalPrice += artwork.price
        priceCount++
        preferences.priceRange.min = Math.min(preferences.priceRange.min, artwork.price)
        preferences.priceRange.max = Math.max(preferences.priceRange.max, artwork.price)
      }
    })

    preferences.priceRange.avg = priceCount > 0 ? totalPrice / priceCount : 0

    // Build search query based on preferences
    const matchConditions: any = {
      _id: { $nin: excludeIds.map(id => new mongoose.Types.ObjectId(id)) },
      status: 'active',
      isAvailable: true,
      artist: { $ne: new mongoose.Types.ObjectId(userId) } // Don't recommend own artworks
    }

    // Add preference-based conditions
    const orConditions: any[] = []

    if (preferences.categories.size > 0) {
      const topCategories = Array.from(preferences.categories.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([cat]) => cat)
      orConditions.push({ category: { $in: topCategories } })
    }

    if (preferences.tags.size > 0) {
      const topTags = Array.from(preferences.tags.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([tag]) => tag)
      orConditions.push({ tags: { $in: topTags } })
    }

    if (preferences.mediums.size > 0) {
      const topMediums = Array.from(preferences.mediums.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([medium]) => medium)
      orConditions.push({ medium: { $in: topMediums } })
    }

    if (orConditions.length > 0) {
      matchConditions.$or = orConditions
    }

    // Price range preference (within 50% of average liked price)
    if (preferences.priceRange.avg > 0) {
      const priceVariance = preferences.priceRange.avg * 0.5
      matchConditions.price = {
        $gte: Math.max(0, preferences.priceRange.avg - priceVariance),
        $lte: preferences.priceRange.avg + priceVariance
      }
    }

    const recommendations = await Artwork.aggregate([
      { $match: matchConditions },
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
        $addFields: {
          relevanceScore: {
            $add: [
              { $multiply: ['$views', 0.1] },
              { $multiply: [{ $size: '$likes' }, 2] },
              { $cond: [{ $in: ['$category', Array.from(preferences.categories.keys())] }, 10, 0] }
            ]
          }
        }
      },
      { $sort: { relevanceScore: -1, createdAt: -1 } },
      { $limit: limit },
      {
        $project: {
          title: 1,
          description: 1,
          images: 1,
          category: 1,
          price: 1,
          tags: 1,
          medium: 1,
          views: 1,
          likeCount: { $size: '$likes' },
          artist: {
            _id: '$artistData._id',
            username: '$artistData.username',
            firstName: '$artistData.firstName',
            lastName: '$artistData.lastName',
            profileImage: '$artistData.profileImage'
          },
          relevanceScore: 1
        }
      }
    ])

    return {
      artworks: recommendations,
      algorithm: 'content_based',
      confidence: Math.min(userSwipes.length / 20, 1),
      explanation: `Based on your preferences for ${Array.from(preferences.categories.keys()).slice(0, 3).join(', ')}`
    }
  }

  private async getTrendingRecommendations(
    userId: string,
    limit: number,
    excludeIds: string[]
  ): Promise<RecommendationResult> {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

    const trending = await Artwork.aggregate([
      {
        $match: {
          _id: { $nin: excludeIds.map(id => new mongoose.Types.ObjectId(id)) },
          status: 'active',
          isAvailable: true,
          artist: { $ne: new mongoose.Types.ObjectId(userId) },
          createdAt: { $gte: oneWeekAgo }
        }
      },
      {
        $lookup: {
          from: 'swipeactions',
          localField: '_id',
          foreignField: 'artwork',
          as: 'recentSwipes'
        }
      },
      {
        $addFields: {
          recentLikes: {
            $size: {
              $filter: {
                input: '$recentSwipes',
                cond: {
                  $and: [
                    { $in: ['$$this.action', ['like', 'super_like']] },
                    { $gte: ['$$this.timestamp', oneDayAgo] }
                  ]
                }
              }
            }
          },
          trendingScore: {
            $add: [
              { $multiply: ['$views', 0.5] },
              { $multiply: [{ $size: '$likes' }, 3] },
              { $multiply: ['$socialMetrics.shareCount', 5] },
              { $multiply: ['$socialMetrics.saveCount', 2] },
              {
                $multiply: [
                  {
                    $size: {
                      $filter: {
                        input: '$recentSwipes',
                        cond: { $gte: ['$$this.timestamp', oneDayAgo] }
                      }
                    }
                  },
                  4
                ]
              }
            ]
          }
        }
      },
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
        $match: {
          trendingScore: { $gt: 0 }
        }
      },
      { $sort: { trendingScore: -1, createdAt: -1 } },
      { $limit: limit },
      {
        $project: {
          title: 1,
          description: 1,
          images: 1,
          category: 1,
          price: 1,
          tags: 1,
          views: 1,
          likeCount: { $size: '$likes' },
          trendingScore: 1,
          recentLikes: 1,
          artist: {
            _id: '$artistData._id',
            username: '$artistData.username',
            firstName: '$artistData.firstName',
            lastName: '$artistData.lastName',
            profileImage: '$artistData.profileImage'
          }
        }
      }
    ])

    return {
      artworks: trending,
      algorithm: 'trending',
      confidence: 0.8,
      explanation: 'Popular artworks trending in the community'
    }
  }

  private async getLocationBasedRecommendations(
    userId: string,
    limit: number,
    excludeIds: string[]
  ): Promise<RecommendationResult> {
    const user = await User.findById(userId).lean()
    if (!user?.location?.coordinates) {
      return this.getTrendingRecommendations(userId, limit, excludeIds)
    }

    const nearby = await Artwork.aggregate([
      {
        $match: {
          _id: { $nin: excludeIds.map(id => new mongoose.Types.ObjectId(id)) },
          status: 'active',
          isAvailable: true,
          artist: { $ne: new mongoose.Types.ObjectId(userId) },
          'location.coordinates': {
            $near: {
              $geometry: {
                type: 'Point',
                coordinates: user.location.coordinates
              },
              $maxDistance: 100000 // 100km radius
            }
          }
        }
      },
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
        $addFields: {
          localScore: {
            $add: [
              { $multiply: ['$views', 0.3] },
              { $multiply: [{ $size: '$likes' }, 2] },
              5 // Bonus for being local
            ]
          }
        }
      },
      { $sort: { localScore: -1 } },
      { $limit: limit },
      {
        $project: {
          title: 1,
          description: 1,
          images: 1,
          category: 1,
          price: 1,
          location: 1,
          artist: {
            _id: '$artistData._id',
            username: '$artistData.username',
            firstName: '$artistData.firstName',
            lastName: '$artistData.lastName',
            profileImage: '$artistData.profileImage'
          },
          localScore: 1
        }
      }
    ])

    return {
      artworks: nearby,
      algorithm: 'location_based',
      confidence: 0.7,
      explanation: `Artists near ${user.location.city || 'your location'}`
    }
  }

  private async getHybridRecommendations(
    userId: string,
    limit: number,
    excludeIds: string[]
  ): Promise<RecommendationResult> {
    const batchSize = Math.ceil(limit / 4)

    const [collaborative, contentBased, trending, locationBased] = await Promise.all([
      this.getCollaborativeRecommendations(userId, batchSize, excludeIds).catch(() => ({ artworks: [] })),
      this.getContentBasedRecommendations(userId, batchSize, excludeIds).catch(() => ({ artworks: [] })),
      this.getTrendingRecommendations(userId, batchSize, excludeIds).catch(() => ({ artworks: [] })),
      this.getLocationBasedRecommendations(userId, batchSize, excludeIds).catch(() => ({ artworks: [] }))
    ])

    // Combine and deduplicate
    const allArtworks = [
      ...collaborative.artworks || [],
      ...contentBased.artworks || [],
      ...trending.artworks || [],
      ...locationBased.artworks || []
    ]

    const seen = new Set()
    const uniqueArtworks = allArtworks.filter(artwork => {
      const id = artwork._id.toString()
      if (seen.has(id)) return false
      seen.add(id)
      return true
    })

    // Shuffle and limit
    const shuffled = uniqueArtworks.sort(() => 0.5 - Math.random()).slice(0, limit)

    return {
      artworks: shuffled,
      algorithm: 'hybrid',
      confidence: 0.9,
      explanation: 'Personalized mix of recommendations based on multiple factors'
    }
  }

  async getFeaturedContent(limit = 10): Promise<any[]> {
    return await Artwork.find({
      isFeatured: true,
      status: 'active',
      isAvailable: true
    })
    .populate('artist', 'username firstName lastName profileImage verificationStatus')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean()
  }

  async getSimilarArtworks(artworkId: string, limit = 6): Promise<any[]> {
    const artwork = await Artwork.findById(artworkId).lean()
    if (!artwork) return []

    return await Artwork.find({
      _id: { $ne: artworkId },
      status: 'active',
      isAvailable: true,
      $or: [
        { category: artwork.category },
        { medium: artwork.medium },
        { tags: { $in: artwork.tags } },
        {
          price: {
            $gte: artwork.price * 0.5,
            $lte: artwork.price * 1.5
          }
        }
      ]
    })
    .populate('artist', 'username firstName lastName profileImage')
    .sort({ views: -1 })
    .limit(limit)
    .lean()
  }
}