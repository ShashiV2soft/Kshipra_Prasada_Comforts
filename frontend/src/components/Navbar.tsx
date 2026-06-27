import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../store/auth'
import { authApi } from '../api/auth'
import { wishlistApi } from '../api/wishlist'
import toast from 'react-hot-toast'

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, clearAuth } = useAuthStore()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const { data: wishlistItems } = useQuery({
    queryKey: ['wishlist'],
    queryFn: wishlistApi.get,
    enabled: isAuthenticated,
    staleTime: 60_000,
  })
  const wishlistCount = wishlistItems?.length ?? 0

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    setMenuOpen(false)
    try { await authApi.logout() } catch {}
    clearAuth()
    toast.success('Logged out')
    navigate('/')
  }

  return (
    <nav className="bg-[#1a3557] text-white shadow-lg relative z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-[#c9a84c] text-4xl">🏨</span>
            <span className="font-bold text-lg tracking-wide">Lodging Service</span>
          </Link>

          <div className="flex items-center gap-6">
            <Link to="/rooms" className="hover:text-[#c9a84c] transition-colors text-sm">Rooms</Link>
            {isAuthenticated ? (
              <>
                <Link to="/wishlist" className="relative hover:text-[#c9a84c] transition-colors text-sm flex items-center gap-1">
                  <svg className="w-5 h-5" fill={wishlistCount > 0 ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  {wishlistCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-0.5 leading-none">
                      {wishlistCount > 99 ? '99+' : wishlistCount}
                    </span>
                  )}
                </Link>
                <Link to="/cart" className="hover:text-[#c9a84c] transition-colors text-sm">Cart</Link>
                <Link to="/bookings" className="hover:text-[#c9a84c] transition-colors text-sm">My Bookings</Link>
                {isAdmin && (
                  <Link to="/admin" className="text-[#c9a84c] font-medium text-sm hover:text-[#e2c06e] transition-colors">Admin</Link>
                )}
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => setMenuOpen(prev => !prev)}
                    className="flex items-center gap-1 hover:text-[#c9a84c] transition-colors text-sm"
                  >
                    <span>{user?.firstName}</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {menuOpen && (
                    <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-xl py-1 text-gray-700 z-50">
                      <Link to="/profile" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm hover:bg-gray-50">Profile</Link>
                      <button onClick={handleLogout} className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-50 text-red-600">Logout</button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="hover:text-[#c9a84c] transition-colors text-sm">Login</Link>
                <Link to="/register" className="bg-[#c9a84c] text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-[#e2c06e] hover:text-gray-900 transition-colors">Register</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
