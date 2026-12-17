import DeadlineSync from '../components/DeadlineSync'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useSessions } from '../hooks/useSessions'
import { summarize, formatMinutes } from '../lib/study'
import { LoadState, SessionCard, Stat } from '../components/SessionParts'

export function Component() {
  const { user, rename, signOut } = useAuth()
  const navigate = useNavigate()
  const query = useSessions()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const stats = useMemo(() => summarize(query.data ?? []), [query.data])

  async function change(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (!event) {
        await signOut()
        navigate('/auth', { replace: true })
      } else {
        await rename(String(new FormData(event.currentTarget).get('name')))
        setMessage('Name saved.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="profile-page">
      <div className="profile-grid">
        <aside className="profile-sidebar">
          <div className="profile-card user-card">
            <div className="profile-avatar">{user?.name[0]?.toUpperCase()}</div>
            <h2>{user?.name}</h2>
            <p className="profile-email">{user?.email}</p>
            <form className="form-group" onSubmit={change}>
              <label htmlFor="name">Display name</label>
              <input
                name="name"
                id="name"
                key={user?.name}
                defaultValue={user?.name}
                required
                maxLength={60}
              />
              <button className="edit-profile-btn" disabled={busy}>
                Save name
              </button>
            </form>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            {message && <p role="status">{message}</p>}
            <button className="small-btn danger" disabled={busy} onClick={() => change()}>
              Sign Out
            </button>
          </div>
        </aside>
        <div className="profile-main">
          <h1>Study insights</h1>
          {!query.data ? (
            <LoadState query={query} />
          ) : (
            <>
              <DeadlineSync rows={query.data} />
              <div className="stats-grid">
                <Stat
                  label="Completed time"
                  value={formatMinutes(stats.total)}
                  hint={stats.done + ' sessions'}
                />
                <Stat label="Top category" value={stats.top || '—'} hint="By completed minutes" />
                <Stat
                  label="Most used tags"
                  value={stats.tags.map(([tag]) => '#' + tag).join(' ') || '—'}
                  hint="Across all sessions"
                />
              </div>
              <div className="section-title-row">
                <h2>Recent sessions</h2>
                <Link className="back-link" to="/dashboard">
                  View all
                </Link>
              </div>
              <div className="session-list">
                {!query.data.length && <p>No sessions yet.</p>}
                {query.data.slice(0, 5).map((s) => (
                  <SessionCard key={s.id} row={s} compact />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
