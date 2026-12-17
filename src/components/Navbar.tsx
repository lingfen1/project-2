import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../lib/auth'

const links = [
  ['/dashboard', 'Dashboard'],
  ['/session/create', 'Create Session'],
  ['/profile', 'Profile'],
]

export default function Navbar() {
  const { user } = useAuth()
  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to="/dashboard" className="navbar__brand">
          <span className="navbar__logo">✦</span>StudySession
        </Link>
        <nav aria-label="Main" className="navbar__nav">
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => 'navbar__link' + (isActive ? ' is-active' : '')}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <Link to="/profile" aria-label="My profile" className="navbar__avatar">
          {user?.name.slice(0, 1).toUpperCase()}
        </Link>
      </div>
    </header>
  )
}
