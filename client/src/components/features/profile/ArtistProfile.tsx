import React from 'react'
import { motion } from 'framer-motion'
import {
  Palette,
  Award,
  MapPin,
  Calendar,
  ExternalLink,
  Instagram,
  Twitter,
  Facebook,
  Globe,
  BookOpen,
  Users,
  Star,
  Eye,
  DollarSign,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { User } from '../../../types'
import PortfolioSection from './PortfolioSection'
import CommissionInfo from './CommissionInfo'
import ArtistStats from './ArtistStats'

interface ArtistProfileProps {
  user: User
  isOwner: boolean
}

const ArtistProfile: React.FC<ArtistProfileProps> = ({ user, isOwner }) => {
  const artistProfile = user.artistProfile

  if (!artistProfile) {
    return (
      <div className="text-center py-12">
        <Palette className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Complete Your Artist Profile</h3>
        <p className="text-gray-600 mb-4">
          Add your artistic information to showcase your work and attract buyers
        </p>
        {isOwner && (
          <button className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 transition-colors">
            Complete Profile
          </button>
        )}
      </div>
    )
  }

  const getSocialIcon = (platform: string) => {
    switch (platform) {
      case 'instagram': return Instagram
      case 'twitter': return Twitter
      case 'facebook': return Facebook
      case 'website': return Globe
      default: return ExternalLink
    }
  }

  const getExperienceLevelColor = (level: string) => {
    switch (level) {
      case 'beginner': return 'bg-green-100 text-green-800'
      case 'intermediate': return 'bg-blue-100 text-blue-800'
      case 'advanced': return 'bg-purple-100 text-purple-800'
      case 'professional': return 'bg-orange-100 text-orange-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-8">
      {/* Artist Stats */}
      <ArtistStats user={user} isOwner={isOwner} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Portfolio */}
          <PortfolioSection
            portfolioItems={artistProfile.portfolio}
            isOwner={isOwner}
            userId={user._id}
          />

          {/* Exhibitions */}
          {artistProfile.exhibitions && artistProfile.exhibitions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm border p-6"
            >
              <div className="flex items-center space-x-3 mb-6">
                <Award className="w-6 h-6 text-orange-600" />
                <h2 className="text-xl font-semibold">Exhibitions</h2>
              </div>
              <div className="space-y-4">
                {artistProfile.exhibitions.map((exhibition, index) => (
                  <div key={index} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="font-medium text-gray-900">{exhibition.name}</h3>
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          exhibition.type === 'solo' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {exhibition.type === 'solo' ? 'Solo' : 'Group'} Exhibition
                        </span>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <div className="flex items-center space-x-1">
                          <MapPin className="w-4 h-4" />
                          <span>{exhibition.location}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-4 h-4" />
                          <span>{exhibition.year}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Education */}
          {artistProfile.education && artistProfile.education.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm border p-6"
            >
              <div className="flex items-center space-x-3 mb-6">
                <BookOpen className="w-6 h-6 text-orange-600" />
                <h2 className="text-xl font-semibold">Education</h2>
              </div>
              <div className="space-y-4">
                {artistProfile.education.map((edu, index) => (
                  <div key={index} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 mb-1">{edu.degree}</h3>
                      <p className="text-gray-700 mb-2">{edu.institution}</p>
                      <div className="flex items-center space-x-1 text-sm text-gray-600">
                        <Calendar className="w-4 h-4" />
                        <span>{edu.year}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        <div className="space-y-6">
          {/* Artist Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-sm border p-6"
          >
            <h2 className="text-xl font-semibold mb-6">Artist Information</h2>

            {/* Experience Level */}
            <div className="mb-6">
              <h3 className="font-medium text-gray-900 mb-2">Experience Level</h3>
              <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getExperienceLevelColor(artistProfile.experienceLevel)}`}>
                {artistProfile.experienceLevel}
              </span>
            </div>

            {/* Artistic Styles */}
            {artistProfile.artisticStyle.length > 0 && (
              <div className="mb-6">
                <h3 className="font-medium text-gray-900 mb-2">Artistic Styles</h3>
                <div className="flex flex-wrap gap-2">
                  {artistProfile.artisticStyle.map((style, index) => (
                    <span key={index} className="px-2 py-1 bg-orange-100 text-orange-800 rounded-full text-sm">
                      {style}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Mediums */}
            {artistProfile.mediums.length > 0 && (
              <div className="mb-6">
                <h3 className="font-medium text-gray-900 mb-2">Mediums</h3>
                <div className="flex flex-wrap gap-2">
                  {artistProfile.mediums.map((medium, index) => (
                    <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                      {medium}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Specialties */}
            {artistProfile.specialties.length > 0 && (
              <div className="mb-6">
                <h3 className="font-medium text-gray-900 mb-2">Specialties</h3>
                <div className="flex flex-wrap gap-2">
                  {artistProfile.specialties.map((specialty, index) => (
                    <span key={index} className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-sm">
                      {specialty}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Achievements */}
            {artistProfile.achievements && artistProfile.achievements.length > 0 && (
              <div className="mb-6">
                <h3 className="font-medium text-gray-900 mb-2">Achievements</h3>
                <ul className="space-y-2">
                  {artistProfile.achievements.map((achievement, index) => (
                    <li key={index} className="flex items-start space-x-2">
                      <Star className="w-4 h-4 text-yellow-500 mt-1 flex-shrink-0" />
                      <span className="text-sm text-gray-700">{achievement}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </motion.div>

          {/* Commission Info */}
          <CommissionInfo
            availableForCommissions={artistProfile.availableForCommissions}
            commissionPriceRange={artistProfile.commissionPriceRange}
            isOwner={isOwner}
          />

          {/* Studio Info */}
          {artistProfile.studioInfo?.hasStudio && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm border p-6"
            >
              <div className="flex items-center space-x-3 mb-4">
                <MapPin className="w-5 h-5 text-orange-600" />
                <h3 className="font-medium text-gray-900">Studio Information</h3>
              </div>
              <div className="space-y-3">
                {artistProfile.studioInfo.studioLocation && (
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-700">{artistProfile.studioInfo.studioLocation}</span>
                  </div>
                )}
                <div className="flex items-center space-x-2">
                  {artistProfile.studioInfo.offersStudioVisits ? (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600" />
                  )}
                  <span className="text-sm text-gray-700">
                    {artistProfile.studioInfo.offersStudioVisits ? 'Offers' : 'Does not offer'} studio visits
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Professional Credentials */}
          {(artistProfile.professionalCredentials?.certifications.length || artistProfile.professionalCredentials?.memberships.length) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm border p-6"
            >
              <div className="flex items-center space-x-3 mb-4">
                <Award className="w-5 h-5 text-orange-600" />
                <h3 className="font-medium text-gray-900">Professional Credentials</h3>
              </div>
              <div className="space-y-4">
                {artistProfile.professionalCredentials?.certifications.length > 0 && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2 text-sm">Certifications</h4>
                    <ul className="space-y-1">
                      {artistProfile.professionalCredentials.certifications.map((cert, index) => (
                        <li key={index} className="text-sm text-gray-700 flex items-start space-x-2">
                          <Award className="w-3 h-3 text-green-600 mt-1 flex-shrink-0" />
                          <span>{cert}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {artistProfile.professionalCredentials?.memberships.length > 0 && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2 text-sm">Memberships</h4>
                    <ul className="space-y-1">
                      {artistProfile.professionalCredentials.memberships.map((membership, index) => (
                        <li key={index} className="text-sm text-gray-700 flex items-start space-x-2">
                          <Users className="w-3 h-3 text-blue-600 mt-1 flex-shrink-0" />
                          <span>{membership}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Social Media */}
          {artistProfile.socialMedia && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm border p-6"
            >
              <h3 className="font-medium text-gray-900 mb-4">Connect</h3>
              <div className="space-y-3">
                {Object.entries(artistProfile.socialMedia).map(([platform, url]) => {
                  if (!url) return null
                  const IconComponent = getSocialIcon(platform)
                  return (
                    <a
                      key={platform}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <IconComponent className="w-5 h-5 text-gray-600" />
                      <span className="text-sm text-gray-700 capitalize">{platform}</span>
                      <ExternalLink className="w-4 h-4 text-gray-400 ml-auto" />
                    </a>
                  )
                })}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ArtistProfile