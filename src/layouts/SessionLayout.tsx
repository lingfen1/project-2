import { Link, Outlet, useParams } from 'react-router-dom'
import { useSessions } from '../hooks/useSessions'
import { LoadState } from '../components/SessionParts'
import NotFound from '../pages/NotFound'

/** A shared shell for all session URLs. A direct link can load before the dashboard has mounted. */
export default function SessionLayout() {
  return (
    <>
      <Link className="back-link" to="/dashboard">
        ← All sessions
      </Link>
      <Outlet />
    </>
  )
}

/** Resolve an id strictly inside the caller's data. Missing and private ids look alike. */
export function SessionRecord() {
  const { id } = useParams()
  const query = useSessions()
  if (!query.data) return <LoadState query={query} />
  const row = query.data.find((s) => s.id === id)
  if (!row) return <NotFound session />
  return <Outlet context={row} key={row.id} />
}
