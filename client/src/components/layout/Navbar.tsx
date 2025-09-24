import { Link } from 'react-router-dom'
import { useAuthStore } from '@/hooks/useAuthStore'
import { Bell, User, LogOut } from 'lucide-react'

const Navbar = () => {
  const { user, logout } = useAuthStore()

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/swipe" className="text-2xl font-bold text-primary-600">
            🔥 Campfire
          </Link>

          <div className="flex items-center space-x-4">
            <button className="p-2 text-gray-600 hover:text-primary-600 transition-colors">
              <Bell className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-2">
              <Link
                to="/profile"
                className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                {user?.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.firstName}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 p-1 bg-gray-200 rounded-full" />
                )}
                <span className="hidden sm:block text-gray-700">
                  {user?.firstName}
                </span>
              </Link>

              <button
                onClick={logout}
                className="p-2 text-gray-600 hover:text-red-600 transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar