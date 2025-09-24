import { Router, Request, Response } from 'express'
import User from '../models/User'
import { auth } from '../middleware/auth'
import mongoose from 'mongoose'

const router = Router()

// GET /api/users/profile - Get current user profile
router.get('/profile', auth, async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.user?.userId)
      .populate('savedArtworks')
      .populate('blockedUsers', 'username firstName lastName')

    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    // Calculate profile completion
    user.calculateProfileCompletion()
    await user.save()

    res.json(user)
  } catch (error: any) {
    console.error('Get profile error:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
})

// PATCH /api/users/profile - Update profile information
router.patch('/profile', auth, async (req: Request, res: Response) => {
  try {
    const {
      firstName,
      lastName,
      bio,
      profileImage,
      location,
      artistProfile,
      buyerProfile,
      privacy
    } = req.body

    const user = await User.findById(req.user?.userId)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    // Update basic fields
    if (firstName !== undefined) user.firstName = firstName
    if (lastName !== undefined) user.lastName = lastName
    if (bio !== undefined) user.bio = bio
    if (profileImage !== undefined) user.profileImage = profileImage
    if (location !== undefined) user.location = { ...user.location, ...location }
    if (privacy !== undefined) user.privacy = { ...user.privacy, ...privacy }

    // Update role-specific profiles
    if (user.role === 'artist' && artistProfile) {
      user.artistProfile = { ...user.artistProfile, ...artistProfile }
    } else if (user.role === 'buyer' && buyerProfile) {
      user.buyerProfile = { ...user.buyerProfile, ...buyerProfile }
    }

    // Recalculate profile completion
    user.calculateProfileCompletion()

    await user.save()
    res.json(user)
  } catch (error: any) {
    console.error('Update profile error:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
})

// GET /api/users/:id - Get public user profile
router.get('/:id', auth, async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const currentUserId = req.user?.userId

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID' })
    }

    const user = await User.findById(id)
      .populate('artistProfile.portfolio')

    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    // Check if profile is private
    if (user.privacy.profileVisibility === 'private') {
      return res.status(403).json({ message: 'This profile is private' })
    }

    // Increment profile views if different user
    if (currentUserId !== id && user.analytics) {
      user.analytics.profileViews++
      await user.save()
    }

    // Return public profile data
    const publicProfile = user.getPublicProfile()
    res.json(publicProfile)
  } catch (error: any) {
    console.error('Get user profile error:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
})

// POST /api/users/location - Update location with geocoding
router.post('/location', auth, async (req: Request, res: Response) => {
  try {
    const { address, city, state, country, zipCode, coordinates, isPublic } = req.body

    const user = await User.findById(req.user?.userId)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    // Update location
    user.location = {
      address: address || user.location?.address,
      city: city || user.location?.city || '',
      state: state || user.location?.state,
      country: country || user.location?.country || '',
      zipCode: zipCode || user.location?.zipCode,
      coordinates: coordinates || user.location?.coordinates || [0, 0],
      isPublic: isPublic !== undefined ? isPublic : user.location?.isPublic || true
    }

    // Recalculate profile completion
    user.calculateProfileCompletion()

    await user.save()
    res.json({ location: user.location, profileCompletion: user.profileCompletion })
  } catch (error: any) {
    console.error('Update location error:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
})

// GET /api/users/preferences - Get user preferences
router.get('/preferences', auth, async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.user?.userId)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    res.json({
      preferences: user.preferences,
      privacy: user.privacy
    })
  } catch (error: any) {
    console.error('Get preferences error:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
})

// PATCH /api/users/preferences - Update matching preferences
router.patch('/preferences', auth, async (req: Request, res: Response) => {
  try {
    const { preferences, privacy } = req.body

    const user = await User.findById(req.user?.userId)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    // Update preferences
    if (preferences) {
      user.preferences = { ...user.preferences, ...preferences }
    }

    // Update privacy settings
    if (privacy) {
      user.privacy = { ...user.privacy, ...privacy }
    }

    await user.save()
    res.json({
      preferences: user.preferences,
      privacy: user.privacy
    })
  } catch (error: any) {
    console.error('Update preferences error:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
})

// POST /api/users/verify - Request profile verification
router.post('/verify', auth, async (req: Request, res: Response) => {
  try {
    const { verificationType } = req.body // 'identity', 'portfolio', 'professional'

    const user = await User.findById(req.user?.userId)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    // Check if profile meets verification requirements
    if (user.profileCompletion.percentage < 80) {
      return res.status(400).json({
        message: 'Profile must be at least 80% complete for verification',
        currentCompletion: user.profileCompletion.percentage
      })
    }

    // Initialize verification info if it doesn't exist
    if (!user.verificationInfo) {
      user.verificationInfo = {
        identityVerified: false,
        portfolioVerified: false,
        professionalVerified: false,
        verificationBadges: []
      }
    }

    // For now, we'll just mark the request as pending
    // In a real app, this would trigger a review process
    user.verificationStatus = 'pending'

    await user.save()

    res.json({
      message: 'Verification request submitted',
      verificationStatus: user.verificationStatus,
      profileCompletion: user.profileCompletion.percentage
    })
  } catch (error: any) {
    console.error('Request verification error:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
})

// POST /api/users/block - Block a user
router.post('/block', auth, async (req: Request, res: Response) => {
  try {
    const { userId } = req.body

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: 'Invalid user ID' })
    }

    const user = await User.findById(req.user?.userId)
    const targetUser = await User.findById(userId)

    if (!user || !targetUser) {
      return res.status(404).json({ message: 'User not found' })
    }

    // Add to blocked users if not already blocked
    if (!user.blockedUsers.includes(userId)) {
      user.blockedUsers.push(userId)
      await user.save()
    }

    res.json({ message: 'User blocked successfully' })
  } catch (error: any) {
    console.error('Block user error:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
})

// POST /api/users/report - Report a user
router.post('/report', auth, async (req: Request, res: Response) => {
  try {
    const { userId, reason } = req.body

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: 'Invalid user ID' })
    }

    const user = await User.findById(req.user?.userId)
    const targetUser = await User.findById(userId)

    if (!user || !targetUser) {
      return res.status(404).json({ message: 'User not found' })
    }

    // Add to reported users if not already reported
    if (!user.reportedUsers.includes(userId)) {
      user.reportedUsers.push(userId)
      await user.save()
    }

    // In a real app, you'd create a Report model and handle this properly
    console.log(`User ${user.username} reported ${targetUser.username} for: ${reason}`)

    res.json({ message: 'User reported successfully' })
  } catch (error: any) {
    console.error('Report user error:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
})

// GET /api/users/search - Search for users
router.get('/search', auth, async (req: Request, res: Response) => {
  try {
    const { q, role, location, verified, limit = 20, page = 1 } = req.query

    const query: any = {}

    // Only show searchable profiles
    query['privacy.searchable'] = true

    // Search by text
    if (q) {
      query.$text = { $search: q as string }
    }

    // Filter by role
    if (role && (role === 'artist' || role === 'buyer')) {
      query.role = role
    }

    // Filter by verification status
    if (verified === 'true') {
      query.verificationStatus = 'verified'
    }

    // Location-based search would require more complex geospatial queries
    // Simplified for now

    const users = await User.find(query)
      .select('-password -email -preferences -privacy -blockedUsers -reportedUsers')
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit))
      .sort(q ? { score: { $meta: 'textScore' } } : { createdAt: -1 })

    res.json({
      users: users.map(user => user.getPublicProfile()),
      page: Number(page),
      totalPages: Math.ceil(await User.countDocuments(query) / Number(limit))
    })
  } catch (error: any) {
    console.error('Search users error:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
})

export default router
