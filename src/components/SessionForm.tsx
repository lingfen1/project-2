import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSave } from '../hooks/useSessions'
import { editChanges, items, minutes, type StudySession } from '../lib/study'
import { DeleteButton } from './SessionParts'

/** Create and edit follow the same validation rules. The form owns unsaved input. */
export default function SessionForm({ initial }: { initial?: StudySession }) {
  // Keep the original revision while typing so a background refetch cannot hide a conflict.
  const [row] = useState(initial)
  const [validation, setValidation] = useState('')
  const save = useSave()
  const navigate = useNavigate()
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (save.isPending) return
    const fields = new FormData(e.currentTarget)
    const read = (name: string) => String(fields.get(name) ?? '').trim()
    try {
      const input = {
        title: read('title'),
        category: read('category'),
        duration: minutes(read('duration'), read('unit') === 'hours'),
        description: read('description'),
        tags: items(read('tags'), true),
        goals: items(read('goals')),
      }
      if (!input.title || !input.category) throw new Error('Enter both a name and a category.')
      setValidation('')
      save.mutate(
        row ? { kind: 'update', row, changes: editChanges(row, input) } : { kind: 'create', input },
        {
          onSuccess: (saved) => {
            if (saved) navigate('/session/' + saved.id, { replace: true })
          },
        },
      )
    } catch (err) {
      setValidation(err instanceof Error ? err.message : 'Check the form.')
    }
  }
  const error = validation || save.error?.message
  return (
    <section className="create-session-page">
      <div className="create-session-container">
        <div className="create-session-header">
          <h1>{row ? 'Edit Session' : 'Create New Session'}</h1>
          <p>
            {row
              ? 'Changing the duration resets the timer and completion status.'
              : 'Give the block one clear purpose and a time limit.'}
          </p>
        </div>
        <form onSubmit={submit} className="create-session-card">
          <fieldset disabled={save.isPending}>
            <div className="form-group">
              <label htmlFor="title">Session name</label>
              <input
                required
                maxLength={120}
                name="title"
                id="title"
                defaultValue={row?.title}
                placeholder="e.g. Practice graph traversal"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="category">Category</label>
                <input
                  id="category"
                  name="category"
                  required
                  maxLength={60}
                  placeholder="e.g. Algorithms"
                  defaultValue={row?.category}
                />
              </div>
              <div className="form-group">
                <label htmlFor="duration">Duration</label>
                <div className="duration-controls">
                  <input
                    id="duration"
                    name="duration"
                    type="number"
                    min="0.01"
                    step="any"
                    required
                    defaultValue={row?.duration ?? 45}
                  />
                  <select name="unit" aria-label="Time unit">
                    <option value="min">Minutes</option>
                    <option value="hours">Hours</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                maxLength={4000}
                defaultValue={row?.description}
              />
            </div>
            <div className="form-group">
              <label htmlFor="goals">Goals (one per line)</label>
              <textarea id="goals" name="goals" maxLength={2000} defaultValue={row?.goals.join('\n')} />
            </div>
            <div className="form-group">
              <label htmlFor="tags">Tags (comma separated)</label>
              <input name="tags" id="tags" maxLength={300} defaultValue={row?.tags.join(', ')} />
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <div className="card-footer">
            {row && !save.isPending && <DeleteButton row={row} leave />}
            <Link className="cancel-btn" to={row ? '/session/' + row.id : '/dashboard'}>
              Cancel
            </Link>
            <button className="submit-btn" disabled={save.isPending}>
              {save.isPending ? 'Saving…' : row ? 'Save Changes' : 'Create Session'}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
