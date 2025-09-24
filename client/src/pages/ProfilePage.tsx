import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  User,
  Edit,
  Settings,
  MapPin,
  Calendar,
  Award,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  MoreHorizontal,
  Camera,
  Shield,
  Star,
  Verified
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { User as UserType } from '../types'
import ArtistProfile from '../components/features/profile/ArtistProfile'
import BuyerProfile from '../components/features/profile/BuyerProfile'
import ProfileImageUpload from '../components/features/profile/ProfileImageUpload'

const ProfilePage: React.FC = () => {
  const navigate = useNavigate()
  const { user, updateProfile } = useAuthStore()
  const [isEditing, setIsEditing] = useState(false)
  const [showImageUpload, setShowImageUpload] = useState(false)
  const [profile, setProfile] = useState<UserType | null>(user)

  useEffect(() => {
    // In a real app, you might fetch the latest profile data here
    if (user) {
      setProfile(user)
    }
  }, [user])

  const handleImageUpload = async (imageUrls: { original: string; small: string; medium: string; large: string }) => {
    if (profile) {
      try {
        const updatedProfile = await updateProfile({
          profileImage: imageUrls.medium
        })
        setProfile(updatedProfile)
        setShowImageUpload(false)
      } catch (error) {
        console.error('Failed to update profile image:', error)
      }
    }
  }

  const getCompletionColor = (percentage: number) => {
    if (percentage >= 80) return 'text-green-600'
    if (percentage >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getVerificationBadges = () => {
    const badges = []
    if (profile?.verificationStatus === 'verified') {
      badges.push({ icon: Verified, text: 'Verified Profile', color: 'text-blue-600' })
    }
    if (profile?.verificationInfo?.identityVerified) {
      badges.push({ icon: Shield, text: 'Identity Verified', color: 'text-green-600' })
    }
    if (profile?.verificationInfo?.professionalVerified) {
      badges.push({ icon: Award, text: 'Professional', color: 'text-purple-600' })
    }
    return badges
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-6">
              {/* Profile Image */}
              <div className="relative">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 border-4 border-white shadow-lg">
                  {profile.profileImage ? (
                    <img
                      src={profile.profileImage}
                      alt={`${profile.firstName} ${profile.lastName}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center">
                      <User className="w-12 h-12 text-white" />
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setShowImageUpload(true)}
                  className="absolute -bottom-2 -right-2 bg-orange-600 text-white rounded-full p-2 hover:bg-orange-700 transition-colors shadow-lg"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>

              {/* Basic Info */}
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h1 className="text-2xl font-bold text-gray-900">
                    {profile.firstName} {profile.lastName}
                  </h1>
                  <div className="flex items-center space-x-2">
                    {getVerificationBadges().map((badge, index) => (
                      <div key={index} className="flex items-center space-x-1">
                        <badge.icon className={`w-4 h-4 ${badge.color}`} />
                        <span className={`text-xs ${badge.color}`} title={badge.text}>
                          {badge.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
                  <span className="capitalize font-medium text-orange-600">
                    {profile.role}
                  </span>
                  {profile.location && (
                    <div className="flex items-center space-x-1">
                      <MapPin className="w-4 h-4" />
                      <span>
                        {profile.location.city}, {profile.location.country}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-4 h-4" />
                    <span>
                      Joined {new Date(profile.createdAt).toLocaleDateString('en-US', {
                        month: 'long',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                </div>

                {profile.bio && (
                  <p className="text-gray-700 mb-3 max-w-2xl">{profile.bio}</p>
                )}

                {/* Profile Stats */}
                <div className="flex items-center space-x-6 text-sm">
                  {profile.analytics && (
                    <>
                      <div className="flex items-center space-x-1">
                        <Eye className="w-4 h-4 text-gray-400" />
                        <span>{profile.analytics.profileViews.toLocaleString()} views</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Heart className="w-4 h-4 text-gray-400" />
                        <span>{profile.analytics.followerCount.toLocaleString()} followers</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <MessageCircle className="w-4 h-4 text-gray-400" />
                        <span>{profile.analytics.matchesReceived.toLocaleString()} matches</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-3">
              <button
                onClick={() => navigate('/profile/edit')}
                className="flex items-center space-x-2 bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors"
              >
                <Edit className="w-4 h-4" />
                <span>Edit Profile</span>
              </button>
              <button className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors">
                <Settings className="w-5 h-5" />
              </button>
              <button className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors">
                <Share2 className="w-5 h-5" />
              </button>
              <button className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors">
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Profile Completion */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 bg-gradient-to-r from-orange-50 to-yellow-50 rounded-lg p-4 border border-orange-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="relative w-12 h-12">
                  <svg className="w-12 h-12 transform -rotate-90">
                    <circle
                      cx="24"
                      cy="24"
                      r="20"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                      className="text-orange-200"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r="20"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                      strokeDasharray={`${2 * Math.PI * 20}`}
                      strokeDashoffset={`${2 * Math.PI * 20 * (1 - profile.profileCompletion.percentage / 100)}`}
                      className="text-orange-600 transition-all duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`text-sm font-bold ${getCompletionColor(profile.profileCompletion.percentage)}`}>
                      {profile.profileCompletion.percentage}%
                    </span>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Profile Completion</h3>
                  <p className="text-sm text-gray-600">
                    {profile.profileCompletion.percentage >= 80
                      ? 'Your profile is looking great!'
                      : `Complete ${profile.profileCompletion.missingSections.length} more section${profile.profileCompletion.missingSections.length !== 1 ? 's' : ''} to improve your visibility`
                    }
                  </p>
                </div>
              </div>
              {profile.profileCompletion.percentage < 100 && (
                <button
                  onClick={() => navigate('/profile/edit')}
                  className="text-orange-600 hover:text-orange-700 font-medium"
                >
                  Complete Profile
                </button>
              )}
            </div>
            {profile.profileCompletion.missingSections.length > 0 && (
              <div className="mt-4 pt-4 border-t border-orange-200">
                <p className="text-sm text-gray-600 mb-2">Missing sections:</p>
                <div className="flex flex-wrap gap-2">
                  {profile.profileCompletion.missingSections.map((section) => (
                    <span
                      key={section}
                      className="px-2 py-1 bg-white rounded-full text-xs text-gray-700 border border-orange-200"
                    >
                      {section.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Profile Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {profile.role === 'artist' ? (
          <ArtistProfile user={profile} isOwner={true} />
        ) : (
          <BuyerProfile user={profile} isOwner={true} />
        )}
      </div>

      {/* Image Upload Modal */}
      {showImageUpload && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            <ProfileImageUpload
              currentImage={profile.profileImage}
              onUploadComplete={handleImageUpload}
              onCancel={() => setShowImageUpload(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default ProfilePage
