import { useEffect } from 'react'
import { useSave } from '../hooks/useSessions'
import { transition, type StudySession } from '../lib/study'

/**
 * The dashboard and profile may open after a timer expired in a closed tab.
 * Schedule only the nearest deadline. A successful mutation updates the list
 * and schedules the next one. A failed write waits for an explicit retry.
 */
export default function DeadlineSync({ rows }: { rows: StudySession[] }) {
  const { mutate, isPending, error, reset } = useSave()
  const due = rows.reduce<StudySession | undefined>((first, s) => {
    if (!s.ends_at || s.status !== 'in_progress') return first
    return !first || Date.parse(s.ends_at) < Date.parse(first.ends_at!) ? s : first
  }, undefined)
  useEffect(() => {
    if (!due?.ends_at || isPending || error) return
    const finishAt = Date.parse(due.ends_at)
    const timeout = window.setTimeout(
      () =>
        mutate({
          kind: 'update',
          row: due,
          changes: transition(due, 'finish', Math.max(finishAt, Date.now())),
        }),
      Math.max(0, finishAt - Date.now()),
    )
    return () => window.clearTimeout(timeout)
  }, [due, mutate, isPending, error])
  if (!error) return null
  return (
    <p className="error" role="alert">
      {error.message}{' '}
      <button className="small-btn" onClick={reset}>
        Retry timer update
      </button>
    </p>
  )
}
