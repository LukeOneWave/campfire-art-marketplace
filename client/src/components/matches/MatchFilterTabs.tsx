import React from 'react'
import { motion } from 'framer-motion'
import { Clock, MessageCircle, Users, Filter } from 'lucide-react'

type FilterType = 'all' | 'recent' | 'unread'
type StatusFilter = 'all' | 'pending' | 'active' | 'expired'

interface MatchFilterTabsProps {
  filter: FilterType
  onFilterChange: (filter: FilterType) => void
  statusFilter: StatusFilter
  onStatusFilterChange: (filter: StatusFilter) => void
}

const MatchFilterTabs: React.FC<MatchFilterTabsProps> = ({
  filter,
  onFilterChange,
  statusFilter,
  onStatusFilterChange,
}) => {
  const filterOptions: { key: FilterType; label: string; icon: React.ReactNode }[] = [
    { key: 'all', label: 'All', icon: <Users className="w-4 h-4" /> },
    { key: 'recent', label: 'Recent', icon: <Clock className="w-4 h-4" /> },
    { key: 'unread', label: 'Unread', icon: <MessageCircle className="w-4 h-4" /> },
  ]

  const statusOptions: { key: StatusFilter; label: string }[] = [
    { key: 'all', label: 'All Status' },
    { key: 'pending', label: 'Pending' },
    { key: 'active', label: 'Active' },
    { key: 'expired', label: 'Expired' },
  ]

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      {/* Activity Filter */}
      <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
        {filterOptions.map((option) => (
          <button
            key={option.key}
            onClick={() => onFilterChange(option.key)}
            className={`relative flex items-center px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              filter === option.key
                ? 'text-orange-600 dark:text-orange-400'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }`}
          >
            {filter === option.key && (
              <motion.div
                layoutId="activeTab"
                className="absolute inset-0 bg-white dark:bg-gray-800 rounded-md shadow-sm"
                initial={false}
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
            <span className="relative flex items-center gap-2">
              {option.icon}
              {option.label}
            </span>
          </button>
        ))}
      </div>

      {/* Status Filter Dropdown */}
      <div className="relative">
        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value as StatusFilter)}
          className="appearance-none bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg px-4 py-2 pr-8 text-sm font-medium text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
        >
          {statusOptions.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </select>
        <Filter className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
      </div>
    </div>
  )
}

export default MatchFilterTabs