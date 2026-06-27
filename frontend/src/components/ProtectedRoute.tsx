import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/auth'

interface Props {
  adminOnly?: boolean
}

export default function ProtectedRoute({ adminOnly = false }: Props) {
  const { isAuthenticated, isAdmin, accessToken, user } = useAuthStore()
  const location = useLocation()

  // accessToken + user are persisted to localStorage and restored synchronously on load.
  // isAuthenticated is only set by initAuth() which runs in a useEffect (after first render).
  // Checking either avoids the race condition that caused protected pages to redirect to /login.
  const authenticated = isAuthenticated || (!!accessToken && !!user)
  const admin = isAdmin || (!!user && user.role === 'Admin')

  if (!authenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (adminOnly && !admin) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
