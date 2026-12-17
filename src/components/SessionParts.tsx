import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSave, type useSessions } from '../hooks/useSessions'
import type { StudySession } from '../lib/study'

export function LoadState({ query }: { query: ReturnType<typeof useSessions> }) {
  if (query.isError)
    return (
      <section role="alert" className="panel-card">
        <p className="error">{query.error.message}</p>
        <button className="small-btn" onClick={() => query.refetch()}>
          Try again
        </button>
      </section>
    )
  return <p role="status">Loading sessions…</p>
}

/** Confirmation stays in the current card. Failed deletes leave the row available. */
export function DeleteButton({ row, leave = false }: { row: StudySession; leave?: boolean }) {
  const [confirm, setConfirm] = useState(false)
  const save = useSave()
  const navigate = useNavigate()
  if (!confirm)
    return (
      <button type="button" className="small-btn danger" onClick={() => setConfirm(true)}>
        Delete
      </button>
    )
  return (
    <div className="confirmation">
      <button
        type="button"
        disabled={save.isPending}
        className="small-btn danger"
        onClick={async () => {
          try {
            await save.mutateAsync({ kind: 'delete', row })
            if (leave) navigate('/dashboard', { replace: true })
          } catch {
            /* The mutation error is rendered below. */
          }
        }}
      >
        Confirm delete
      </button>
      <button type="button" className="small-btn" disabled={save.isPending} onClick={() => setConfirm(false)}>
        Keep
      </button>
      {save.error && (
        <span role="alert" className="error">
          {save.error.message}
        </span>
      )}
    </div>
  )
}

export function StatusBadge({ row }: { row: StudySession }) {
  return (
    <span className={'status-badge ' + row.status.replace('_', '-')}>
      {row.status === 'in_progress' && !row.ends_at ? 'Paused' : row.status.replace('_', ' ')}
    </span>
  )
}

export function SessionCard({ row, compact = false }: { row: StudySession; compact?: boolean }) {
  const path = '/session/' + row.id
  return (
    <article className="session-card">
      <div className="session-card-left">
        <div className="session-meta">
          <StatusBadge row={row} />
          <span className="session-duration">
            {row.duration} min · {row.category}
          </span>
        </div>
        <h3>
          <Link to={path}>{row.title}</Link>
        </h3>
        {!compact && (
          <div className="session-tags">
            {row.tags.map((tag, i) => (
              <span key={i}>#{tag.replace(/^#+/, '')}</span>
            ))}
          </div>
        )}
      </div>
      <div className="session-card-actions">
        <Link className="small-btn" to={path}>
          View
        </Link>
        {!compact && (
          <>
            <Link className="small-btn" to={path + '/edit'}>
              Edit
            </Link>
            <DeleteButton row={row} />
          </>
        )}
      </div>
    </article>
  )
}

export function Stat({ label, value, hint }: { label: string; value: string | number; hint: string }) {
  return (
    <div className="stat-card">
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
      <span className="stat-chip">{hint}</span>
    </div>
  )
}
