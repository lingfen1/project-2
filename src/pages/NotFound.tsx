import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export default function NotFound({ session = false }: { session?: boolean }) {
  const { user } = useAuth()
  return (
    <section className="not-found">
      <span className="stat-chip">404</span>
      <h1>{session ? 'Session unavailable' : 'Page not found'}</h1>
      <p>
        {session
          ? 'This session was deleted or is unavailable to this account.'
          : 'Check the address and try again.'}
      </p>
      <Link className="primary-btn" to={user ? '/dashboard' : '/auth'}>
        {user ? 'Back to dashboard' : 'Sign in'}
      </Link>
    </section>
  )
}
