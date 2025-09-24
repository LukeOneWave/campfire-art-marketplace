import { Router, Request, Response } from 'express'
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth'
import Artwork from '../models/Artwork'
import SwipeAction from '../models/SwipeAction'

const router = Router()

// GET /api/artworks/swipe - Get artworks for swiping
router.get('/swipe', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      priceMin,
      priceMax,
      medium,
      tags,
      excludeSwipedBy
    } = req.query

    const pageNum = parseInt(page as string)
    const limitNum = parseInt(limit as string)
    const skip = (pageNum - 1) * limitNum

    // Build filter query
    const filter: any = {
      isAvailable: true,
      // Exclude user's own artworks
      artist: { $ne: req.user?._id }
    }

    if (category) filter.category = category
    if (medium) filter.medium = medium
    if (priceMin || priceMax) {
      filter.price = {}
      if (priceMin) filter.price.$gte = parseInt(priceMin as string)
      if (priceMax) filter.price.$lte = parseInt(priceMax as string)
    }
    if (tags) {
      const tagArray = Array.isArray(tags) ? tags : [tags]
      filter.tags = { $in: tagArray }
    }

    // Exclude already swiped artworks
    if (excludeSwipedBy) {
      const swipedArtworks = await SwipeAction.find({
        user: excludeSwipedBy
      }).select('artwork')

      const swipedIds = swipedArtworks.map(s => s.artwork)
      filter._id = { $nin: swipedIds }
    }

    const artworks = await Artwork.find(filter)
      .populate('artist', 'firstName lastName profileImage location')
      .sort({ createdAt: -1, views: -1 })
      .skip(skip)
      .limit(limitNum)

    const total = await Artwork.countDocuments(filter)
    const hasMore = skip + artworks.length < total

    res.json({
      success: true,
      data: artworks,
      total,
      page: pageNum,
      limit: limitNum,
      hasMore
    })

  } catch (error: any) {
    console.error('Get swipe artworks error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch artworks',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// GET /api/artworks/featured - Get featured artworks
router.get('/featured', async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 20

    const artworks = await Artwork.find({
      isAvailable: true,
      isFeatured: true
    })
      .populate('artist', 'firstName lastName profileImage location')
      .sort({ createdAt: -1 })
      .limit(limit)

    res.json({
      success: true,
      data: artworks
    })

  } catch (error: any) {
    console.error('Get featured artworks error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch featured artworks',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// GET /api/artworks/:id - Get specific artwork
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const artwork = await Artwork.findById(req.params.id)
      .populate('artist', 'firstName lastName profileImage location bio')

    if (!artwork) {
      return res.status(404).json({
        success: false,
        message: 'Artwork not found'
      })
    }

    // Increment view count
    artwork.views += 1
    await artwork.save()

    res.json({
      success: true,
      data: artwork
    })

  } catch (error: any) {
    console.error('Get artwork error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch artwork',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

export default router
