import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/auth'
import { authApi } from '../../api/auth'
import toast from 'react-hot-toast'

const NAV_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: '📊', end: true },
  { to: '/admin/bookings', label: 'Bookings', icon: '📋' },
  { to: '/admin/prices', label: 'Rooms & Prices', icon: '🏨' },
  { to: '/admin/report', label: 'Reports', icon: '📈' },
]

export default function AdminLayout() {
  const { user, clearAuth } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try { await authApi.logout() } catch {}
    clearAuth()
    toast.success('Logged out')
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-[#1a3557] text-white flex flex-col shrink-0">
        <div className="p-6 border-b border-blue-800">
          <div className="text-[#c9a84c] text-2xl mb-1">🏨</div>
          <div className="font-bold text-lg">Lodging Service</div>
          <div className="text-blue-300 text-xs mt-0.5">Admin Portal</div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {NAV_LINKS.map(link => (
            <NavLink key={link.to} to={link.to} end={link.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-white/10 text-white' : 'text-blue-200 hover:bg-white/5 hover:text-white'}`
              }>
              <span>{link.icon}</span>
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-blue-800">
          <div className="text-sm text-blue-300 mb-2 truncate">{user?.firstName} {user?.lastName}</div>
          <button onClick={handleLogout} className="w-full text-left text-sm text-red-300 hover:text-red-200 transition-colors">Logout</button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <Outlet />
      </div>
    </div>
  )
}
