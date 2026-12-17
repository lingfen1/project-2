import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { useSave } from '../../hooks/useSessions'
import { StatusBadge } from '../../components/SessionParts'
import { secondsLeft, transition, type Action, type Changes, type StudySession } from '../../lib/study'

/** Ticks re-render only this component. A finished timer persists one status change. */
function FocusTimer({
  row,
  disabled,
  apply,
}: {
  row: StudySession
  disabled: boolean
  apply: (a: Action) => void
}) {
  const [clock, setClock] = useState(() => Date.now())
  const running = !!row.ends_at
  const left = secondsLeft(row, clock)
  const done = row.status === 'completed'
  const digits = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0')
  const circumference = 2 * Math.PI * 136
  useEffect(() => {
    if (!running) return
    const handle = window.setInterval(() => setClock(Date.now()), 1000)
    return () => window.clearInterval(handle)
  }, [running])
  return (
    <>
      <div className="focus-timer-section">
        <div className="focus-timer-ring">
          <svg viewBox="0 0 320 320" className="focus-timer-svg" aria-hidden="true">
            <circle cx="160" cy="160" r="136" className="focus-timer-track" />
            <circle
              cx="160"
              cy="160"
              r="136"
              className="focus-timer-progress"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - left / (row.duration * 60))}
            />
          </svg>
          <div className="focus-timer-content">
            <div className="focus-timer-value" role="timer">
              {digits}
            </div>
            <div className="focus-timer-meta">{row.duration} min planned</div>
          </div>
        </div>
      </div>
      <div className="timer-actions">
        <button
          className="small-btn"
          disabled={disabled || row.status === 'planned'}
          onClick={() => apply('reset')}
        >
          Reset
        </button>
        {!done && (
          <button
            className="primary-btn"
            disabled={disabled}
            onClick={() => apply(running ? 'pause' : 'start')}
          >
            {running ? 'Pause' : row.status === 'planned' ? 'Start' : 'Resume'}
          </button>
        )}
        {!done && (
          <button className="small-btn" disabled={disabled} onClick={() => apply('finish')}>
            Finish
          </button>
        )}
      </div>
      {done && <p role="status">Session completed</p>}
    </>
  )
}

/** A deadline is rechecked when this page is reopened, even after the browser was closed. */
function useExpiry(row: StudySession, blocked: boolean, finish: () => void) {
  useEffect(() => {
    if (!row.ends_at || blocked) return
    const handle = window.setTimeout(finish, Math.max(0, Date.parse(row.ends_at) - Date.now()))
    return () => window.clearTimeout(handle)
  }, [row.ends_at, blocked, finish])
}

export function Component() {
  const s = useOutletContext<StudySession>()
  const save = useSave()
  const [notes, setNotes] = useState<string | null>(null)
  const [checked, setChecked] = useState<string[] | null>(null)
  const selected = checked ?? s.checked_goals
  const dirty = notes !== null || checked !== null
  const submit = (changes: Changes) => {
    if (save.isPending) return
    save.mutate(
      { kind: 'update', row: s, changes: { ...changes, notes: notes ?? s.notes, checked_goals: selected } },
      {
        onSuccess: () => {
          setNotes(null)
          setChecked(null)
        },
      },
    )
  }
  const apply = (action: Action) => submit(transition(s, action, Date.now()))
  useExpiry(s, save.isPending || save.isError, () => apply('finish'))
  return (
    <section className="focus-session-page">
      <div className="focus-session-grid">
        <div className="focus-session-main">
          <div className="focus-session-breadcrumb">
            <StatusBadge row={s} />
            {s.category}
            <Link className="back-link" to="edit">
              Edit
            </Link>
          </div>
          <h1 className="focus-session-title">{s.title}</h1>
          {s.description && <p>{s.description}</p>}
          <FocusTimer key={s.ends_at ?? s.status} row={s} disabled={save.isPending} apply={apply} />
        </div>
        <div className="focus-session-side">
          <section className="focus-side-card goals-card">
            <h2>Session goals</h2>
            <div className="focus-goal-list">
              {!s.goals.length && <p>Add goals using Edit.</p>}
              {s.goals.map((goal, i) => (
                <label key={i} className="focus-goal-item">
                  <input
                    type="checkbox"
                    disabled={save.isPending}
                    checked={selected.includes(goal)}
                    onChange={(e) =>
                      setChecked(e.target.checked ? [...selected, goal] : selected.filter((g) => g !== goal))
                    }
                  />
                  <span className={selected.includes(goal) ? 'completed' : ''}>{goal}</span>
                </label>
              ))}
            </div>
          </section>
          <section className="focus-side-card notes-card">
            <h2>
              <label htmlFor="notes">Quick notes</label>
            </h2>
            <textarea
              id="notes"
              className="focus-notes-textarea"
              disabled={save.isPending}
              value={notes ?? s.notes}
              placeholder="What will you pick up next?"
              onChange={(e) => setNotes(e.target.value)}
            />
            <button className="primary-btn" disabled={!dirty || save.isPending} onClick={() => submit({})}>
              Save notes and goals
            </button>
            <p className="field-hint" role="status">
              {save.isPending ? 'Saving…' : dirty ? 'Unsaved changes' : save.isSuccess ? 'Saved' : ''}
            </p>
            {save.error && (
              <p role="alert" className="error">
                {save.error.message}
              </p>
            )}
          </section>
        </div>
      </div>
    </section>
  )
}
