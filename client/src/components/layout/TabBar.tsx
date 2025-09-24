import { NavLink } from 'react-router-dom'
import { Heart, Search, MessageCircle, User, Plus } from 'lucide-react'
import { useAuthStore } from '@/hooks/useAuthStore'

const TabBar = () => {
  const { user } = useAuthStore()
  const isArtist = user?.role === 'artist'

  const tabs = [
    { to: '/swipe', icon: Heart, label: 'Swipe' },
    { to: '/discover', icon: Search, label: 'Discover' },
    ...(isArtist ? [{ to: '/upload', icon: Plus, label: 'Upload' }] : []),
    { to: '/messages', icon: MessageCircle, label: 'Messages' },
    { to: '/profile', icon: User, label: 'Profile' },
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
      <div className="flex justify-around items-center h-16 max-w-md mx-auto">
        {tabs.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center space-y-1 px-3 py-2 text-xs transition-colors ${
                isActive
                  ? 'text-primary-600'
                  : 'text-gray-600 hover:text-primary-600'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </div>
  )
}

export default TabBar