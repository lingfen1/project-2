import DeadlineSync from '../components/DeadlineSync'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { useSessions } from '../hooks/useSessions'
import { formatMinutes, summarize } from '../lib/study'
import { LoadState, SessionCard, Stat } from '../components/SessionParts'

/** Count planned duration only for finished sessions. The chart uses completion dates. */
export function Component() {
  const { user } = useAuth()
  const query = useSessions()
  const [filter, setFilter] = useState('')
  const [limit, setLimit] = useState(10)
  const stats = useMemo(() => summarize(query.data ?? []), [query.data])
  if (!query.data) return <LoadState query={query} />
  const rows = query.data
  const active = stats.categories.includes(filter) ? filter : ''
  const filtered = active ? rows.filter((s) => s.category === active) : rows
  const open = rows.filter((s) => s.status !== 'completed').slice(0, 3)
  const max = Math.max(1, ...stats.days.map((d) => d.minutes))
  return (
    <div className="dashboard-page">
      <DeadlineSync rows={rows} />
      <section className="dashboard-hero">
        <div>
          <p className="dashboard-subtitle">Study dashboard</p>
          <h1>Welcome back, {user?.name}</h1>
          <p className="dashboard-description">
            Time totals count the planned minutes of completed sessions.
          </p>
        </div>
        <Link className="primary-btn" to="/session/create">
          + Create New Session
        </Link>
      </section>
      {query.isError && <LoadState query={query} />}
      <div className="stats-grid">
        <Stat label="Sessions" value={rows.length} hint={stats.done + ' completed'} />
        <Stat
          label="Completed time"
          value={formatMinutes(stats.total)}
          hint={formatMinutes(stats.week) + ' in the last 7 days'}
        />
        <Stat
          label="Categories"
          value={stats.categories.length}
          hint={stats.top ? 'Most time · ' + stats.top : 'No completed sessions yet'}
        />
      </div>
      <section className="dashboard-main">
        <div className="dashboard-left">
          <div className="section-title-row">
            <h2>Your sessions</h2>
            <button className="ghost-btn" disabled={query.isFetching} onClick={() => query.refetch()}>
              Refresh
            </button>
          </div>
          <div className="category-filters">
            {['', ...stats.categories].map((category) => (
              <button
                key={category}
                aria-pressed={active === category}
                className={'filter-btn' + (active === category ? ' active' : '')}
                onClick={() => {
                  setFilter(category)
                  setLimit(10)
                }}
              >
                {category || 'All subjects'}
              </button>
            ))}
          </div>
          <div className="session-list">
            {!filtered.length && (
              <div className="panel-card">
                No sessions yet.{' '}
                <Link className="back-link" to="/session/create">
                  Plan your first block
                </Link>
              </div>
            )}
            {filtered.slice(0, limit).map((row) => (
              <SessionCard key={row.id} row={row} />
            ))}
            {filtered.length > limit && (
              <button className="ghost-btn" onClick={() => setLimit(limit + 10)}>
                Show more
              </button>
            )}
          </div>
        </div>
        <aside className="dashboard-right">
          <section className="panel-card">
            <h3>Last 7 days</h3>
            <p className="field-hint">Completed minutes per day</p>
            <div className="chart-box">
              {stats.days.map((d) => (
                <div key={d.id} className="bar-item">
                  <span>{d.minutes}</span>
                  <div className="bar" style={{ height: (132 * d.minutes) / max }} />
                  <span>{d.label}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="panel-card">
            <h3>Open sessions</h3>
            <div className="upcoming-list">
              {!open.length && <span>No open sessions.</span>}
              {open.map((s) => (
                <Link className="upcoming-item" key={s.id} to={'/session/' + s.id}>
                  <i className="dot" />
                  <span>
                    {s.title}
                    <small>
                      {s.category} · {s.duration} min
                    </small>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </aside>
      </section>
    </div>
  )
}
