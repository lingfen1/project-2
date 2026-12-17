import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'

/** Do not mount private screens or issue reads until session restoration finishes. */
export default function RequireAuth() {
  const { user, loading, recovery } = useAuth()
  const { pathname, search, hash } = useLocation()
  if (loading)
    return (
      <p className="route-loading" role="status">
        Restoring your session…
      </p>
    )
  if (!user || recovery) return <Navigate to="/auth" replace state={{ from: pathname + search + hash }} />
  return <Outlet key={user.id} />
}
