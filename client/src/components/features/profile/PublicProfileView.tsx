import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  User,
  MapPin,
  Calendar,
  Award,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  MoreHorizontal,
  Flag,
  UserX,
  Star,
  Verified,
  Shield,
  ArrowLeft
} from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { User as UserType } from '../../../types'
import ArtistProfile from './ArtistProfile'
import BuyerProfile from './BuyerProfile'

interface PublicProfileViewProps {
  userId?: string
}

const PublicProfileView: React.FC<PublicProfileViewProps> = ({ userId: propUserId }) => {
  const navigate = useNavigate()
  const { id } = useParams()
  const userId = propUserId || id

  const [user, setUser] = useState<UserType | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isFollowing, setIsFollowing] = useState(false)
  const [showMoreMenu, setShowMoreMenu] = useState(false)

  useEffect(() => {
    if (userId) {
      fetchUserProfile(userId)
    }
  }, [userId])

  const fetchUserProfile = async (id: string) => {
    try {
      setIsLoading(true)
      setError(null)

      // Mock API call - in real app, this would fetch from your users API
      // const response = await fetch(`/api/users/${id}`)
      // const userData = await response.json()

      // Mock data for demonstration
      const mockUser: UserType = {
        _id: id,
        username: 'mockuser',
        email: 'hidden@email.com',
        firstName: 'Jane',
        lastName: 'Artist',
        bio: 'Contemporary artist exploring themes of nature and urban life through mixed media. Based in Brooklyn, NY.',
        profileImage: 'https://picsum.photos/400/400?random=1',
        role: 'artist',
        location: {
          city: 'Brooklyn',
          state: 'NY',
          country: 'United States',
          coordinates: [-73.9442, 40.6782],
          isPublic: true
        },
        artistProfile: {
          artisticStyle: ['Contemporary', 'Abstract', 'Mixed Media'],
          experienceLevel: 'professional',
          specialties: ['Painting', 'Installation'],
          mediums: ['Oil', 'Acrylic', 'Mixed Media'],
          availableForCommissions: true,
          commissionPriceRange: {
            min: 2000,
            max: 15000
          },
          portfolio: [
            'https://picsum.photos/400/600?random=2',
            'https://picsum.photos/600/400?random=3',
            'https://picsum.photos/400/400?random=4',
            'https://picsum.photos/500/600?random=5'
          ],
          exhibitions: [
            {
              name: 'Urban Landscapes',
              year: 2023,
              location: 'MoMA PS1, New York',
              type: 'group'
            },
            {
              name: 'Solitary Visions',
              year: 2022,
              location: 'Gagosian Gallery, NYC',
              type: 'solo'
            }
          ],
          socialMedia: {
            website: 'https://janeartist.com',
            instagram: '@janeartist'
          }
        },
        privacy: {
          profileVisibility: 'public',
          showLocation: 'city',
          showOnlineStatus: true,
          allowMessages: 'everyone',
          showPortfolio: true,
          searchable: true
        },
        verificationStatus: 'verified',
        verificationInfo: {
          identityVerified: true,
          portfolioVerified: true,
          professionalVerified: true,
          verifiedAt: new Date('2023-01-15'),
          verificationBadges: ['identity', 'portfolio', 'professional']
        },
        profileCompletion: {
          percentage: 95,
          completedSections: ['basic_info', 'bio', 'profile_image', 'location', 'artistic_style'],
          missingSections: ['social_media']
        },
        analytics: {
          profileViews: 1250,
          artworkViews: 8900,
          matchesReceived: 45,
          messagesReceived: 123,
          followerCount: 890,
          followingCount: 234
        },
        blockedUsers: [],
        reportedUsers: [],
        savedArtworks: [],
        isOnline: true,
        lastSeen: new Date(),
        createdAt: new Date('2022-03-15'),
        updatedAt: new Date()
      }

      setUser(mockUser)
    } catch (err) {
      setError('Failed to load user profile')
      console.error('Error fetching user profile:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFollowClick = () => {
    setIsFollowing(!isFollowing)
    // In real app, this would make an API call to follow/unfollow
  }

  const handleMessageClick = () => {
    if (user) {
      // Navigate to chat or open messaging modal
      navigate(`/messages?user=${user._id}`)
    }
  }

  const handleReportUser = () => {
    // In real app, this would open a report modal
    console.log('Report user:', user?._id)
    setShowMoreMenu(false)
  }

  const handleBlockUser = () => {
    // In real app, this would make an API call to block the user
    console.log('Block user:', user?._id)
    setShowMoreMenu(false)
  }

  const handleShareProfile = () => {
    if (user && navigator.share) {
      navigator.share({
        title: `${user.firstName} ${user.lastName} - Campfire`,
        text: `Check out ${user.firstName}'s profile on Campfire`,
        url: window.location.href
      })
    } else {
      // Fallback - copy to clipboard
      navigator.clipboard.writeText(window.location.href)
    }
  }

  const getVerificationBadges = () => {
    const badges = []
    if (user?.verificationStatus === 'verified') {
      badges.push({ icon: Verified, text: 'Verified Profile', color: 'text-blue-600' })
    }
    if (user?.verificationInfo?.identityVerified) {
      badges.push({ icon: Shield, text: 'Identity Verified', color: 'text-green-600' })
    }
    if (user?.verificationInfo?.professionalVerified) {
      badges.push({ icon: Award, text: 'Professional', color: 'text-purple-600' })
    }
    return badges
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-200 rounded-full animate-pulse mx-auto mb-4"></div>
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-lg font-medium text-gray-900 mb-2">Profile Not Found</h2>
          <p className="text-gray-600 mb-4">
            {error || "This profile doesn't exist or has been made private."}
          </p>
          <button
            onClick={() => navigate(-1)}
            className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          {/* Back Button */}
          <button
            onClick={() => navigate(-1)}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-6">
              {/* Profile Image */}
              <div className="relative">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 border-4 border-white shadow-lg">
                  {user.profileImage ? (
                    <img
                      src={user.profileImage}
                      alt={`${user.firstName} ${user.lastName}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center">
                      <User className="w-12 h-12 text-white" />
                    </div>
                  )}
                </div>

                {/* Online Status */}
                {user.privacy.showOnlineStatus && user.isOnline && (
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-4 border-white"></div>
                )}
              </div>

              {/* Basic Info */}
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h1 className="text-2xl font-bold text-gray-900">
                    {user.firstName} {user.lastName}
                  </h1>
                  <div className="flex items-center space-x-2">
                    {getVerificationBadges().map((badge, index) => (
                      <div key={index} className="flex items-center space-x-1">
                        <badge.icon className={`w-4 h-4 ${badge.color}`} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
                  <span className="capitalize font-medium text-orange-600">
                    {user.role}
                  </span>
                  {user.location && user.privacy.showLocation !== 'hidden' && (
                    <div className="flex items-center space-x-1">
                      <MapPin className="w-4 h-4" />
                      <span>
                        {user.privacy.showLocation === 'city'
                          ? `${user.location.city}, ${user.location.country}`
                          : user.location.address || `${user.location.city}, ${user.location.country}`
                        }
                      </span>
                    </div>
                  )}
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-4 h-4" />
                    <span>
                      Joined {new Date(user.createdAt).toLocaleDateString('en-US', {
                        month: 'long',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                </div>

                {user.bio && (
                  <p className="text-gray-700 mb-3 max-w-2xl">{user.bio}</p>
                )}

                {/* Profile Stats */}
                <div className="flex items-center space-x-6 text-sm">
                  {user.analytics && (
                    <>
                      <div className="flex items-center space-x-1">
                        <Eye className="w-4 h-4 text-gray-400" />
                        <span>{user.analytics.profileViews.toLocaleString()} views</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Heart className="w-4 h-4 text-gray-400" />
                        <span>{user.analytics.followerCount.toLocaleString()} followers</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <MessageCircle className="w-4 h-4 text-gray-400" />
                        <span>{user.analytics.matchesReceived.toLocaleString()} matches</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-3">
              <button
                onClick={handleFollowClick}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                  isFollowing
                    ? 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                    : 'bg-orange-600 text-white hover:bg-orange-700'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFollowing ? 'fill-current' : ''}`} />
                <span>{isFollowing ? 'Following' : 'Follow'}</span>
              </button>

              {user.privacy.allowMessages !== 'verified_only' && (
                <button
                  onClick={handleMessageClick}
                  className="flex items-center space-x-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Message</span>
                </button>
              )}

              <button
                onClick={handleShareProfile}
                className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Share2 className="w-5 h-5" />
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <MoreHorizontal className="w-5 h-5" />
                </button>

                {showMoreMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border z-10">
                    <button
                      onClick={handleReportUser}
                      className="flex items-center space-x-2 w-full px-4 py-2 text-left text-gray-700 hover:bg-gray-50 rounded-t-lg"
                    >
                      <Flag className="w-4 h-4" />
                      <span>Report Profile</span>
                    </button>
                    <button
                      onClick={handleBlockUser}
                      className="flex items-center space-x-2 w-full px-4 py-2 text-left text-red-600 hover:bg-gray-50 rounded-b-lg"
                    >
                      <UserX className="w-4 h-4" />
                      <span>Block User</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {user.role === 'artist' ? (
          <ArtistProfile user={user} isOwner={false} />
        ) : (
          <BuyerProfile user={user} isOwner={false} />
        )}
      </div>
    </div>
  )
}

export default PublicProfileView