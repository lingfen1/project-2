import { supabase } from './supabase'
import type { Changes, SessionInput, StudySession } from './study'

export type Mutation =
  | { kind: 'create'; input: SessionInput }
  | { kind: 'update'; row: StudySession; changes: Changes }
  | { kind: 'delete'; row: StudySession }

const key = (owner: string) => 'study:preview:v1:sessions:' + owner
const conflict = 'This session has changed or is unavailable. Refresh the dashboard before trying again.'

/** Normalize nullable arrays and descriptions written by older clients. */
function normalize(s: StudySession): StudySession {
  return {
    ...s,
    description: s.description ?? '',
    goals: s.goals ?? [],
    tags: s.tags ?? [],
    notes: s.notes ?? '',
    checked_goals: s.checked_goals ?? [],
    ends_at: s.ends_at ?? null,
    remaining_seconds: s.remaining_seconds ?? null,
    completed_at: s.completed_at ?? null,
  }
}

function preview(owner: string): StudySession[] {
  const rows: StudySession[] = JSON.parse(localStorage.getItem(key(owner)) ?? '[]')
  return rows.filter((s) => s.user_id === owner).map(normalize)
}

/** Page deterministically so analytics include records outside the first API response. */
export async function listSessions(owner: string, signal: AbortSignal): Promise<StudySession[]> {
  if (!supabase) return preview(owner)
  const rows: StudySession[] = []
  const size = 200
  for (;;) {
    const { data, error } = await supabase
      .from('sessions')
      .select('*')
      .eq('user_id', owner)
      .order('created_at', { ascending: false })
      .order('id')
      .range(rows.length, rows.length + size - 1)
      .abortSignal(signal)
    if (error) throw new Error(error.message)
    rows.push(...(data as StudySession[]).map(normalize))
    if (data.length < size) return rows
  }
}

/** Compare the version read by the editor so another tab cannot silently overwrite it. */
export async function writeSession(owner: string, op: Mutation): Promise<StudySession | null> {
  if (op.kind !== 'create' && op.row.user_id !== owner) throw new Error(conflict)
  if (supabase) {
    const table = supabase.from('sessions')
    const query =
      op.kind === 'create'
        ? table.insert({ ...op.input, user_id: owner, status: 'planned' })
        : (op.kind === 'update' ? table.update(op.changes) : table.delete())
            .eq('user_id', owner)
            .eq('id', op.row.id)
            .eq('updated_at', op.row.updated_at)
    const { data, error } = await query.select().maybeSingle()
    if (error) throw new Error(error.message)
    if (!data) throw new Error(conflict)
    return op.kind === 'delete' ? null : normalize(data as StudySession)
  }

  const rows = preview(owner)
  let result: StudySession | null = null
  if (op.kind === 'create') {
    const now = new Date().toISOString()
    result = {
      ...op.input,
      user_id: owner,
      id: crypto.randomUUID(),
      status: 'planned',
      created_at: now,
      updated_at: now,
      remaining_seconds: null,
      completed_at: null,
      ends_at: null,
      checked_goals: [],
      notes: '',
    }
    rows.unshift(result)
  } else {
    const index = rows.findIndex((s) => s.id === op.row.id && s.updated_at === op.row.updated_at)
    if (index < 0) throw new Error(conflict)
    if (op.kind === 'delete') rows.splice(index, 1)
    else {
      const stamp = Math.max(Date.now(), Date.parse(op.row.updated_at) + 1)
      result = { ...rows[index], ...op.changes, updated_at: new Date(stamp).toISOString() }
      rows[index] = result
    }
  }
  localStorage.setItem(key(owner), JSON.stringify(rows))
  return result
}
