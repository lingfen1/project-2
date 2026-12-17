export type Status = 'planned' | 'in_progress' | 'completed'
export interface SessionInput {
  title: string
  category: string
  duration: number
  description: string
  tags: string[]
  goals: string[]
}
export interface StudySession extends SessionInput {
  id: string
  user_id: string
  created_at: string
  updated_at: string
  status: Status
  notes: string
  checked_goals: string[]
  remaining_seconds: number | null
  ends_at: string | null
  completed_at: string | null
}
export type Changes = Partial<Omit<StudySession, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
export type Action = 'start' | 'pause' | 'reset' | 'finish'

/** Convert decimal hours only if the result is a whole minute. */
export function minutes(value: string, hours: boolean): number {
  const result = Number(value) * (hours ? 60 : 1)
  const whole = Math.round(result)
  if (!Number.isFinite(result) || Math.abs(whole - result) > 1e-8 || whole < 1 || whole > 1440)
    throw new Error('Choose a whole number of minutes from 1 to 1440.')
  return whole
}

export function items(text: string, tags = false): string[] {
  const values = text.split(tags ? /[,\n]/ : /\n/).map((s) => s.trim())
  return [
    ...new Set(values.map((s) => (tags ? s.replace(/^#+/, '').trim().toLowerCase() : s)).filter(Boolean)),
  ]
}

/** A deadline survives a refresh and background tab throttling. No writes on clock ticks. */
export function secondsLeft(s: StudySession, now: number): number {
  if (s.status === 'completed') return 0
  if (!s.ends_at) return s.remaining_seconds ?? s.duration * 60
  return Math.min(s.duration * 60, Math.max(0, Math.ceil((Date.parse(s.ends_at) - now) / 1000)))
}

export function transition(s: StudySession, action: Action, now: number): Changes {
  const remaining = secondsLeft(s, now)
  if (action === 'reset')
    return { status: 'planned', ends_at: null, remaining_seconds: null, completed_at: null }
  if (s.status === 'completed') return {}
  if (action === 'finish' || remaining === 0) {
    const finished = remaining === 0 && s.ends_at ? s.ends_at : new Date(now).toISOString()
    return { status: 'completed', ends_at: null, remaining_seconds: 0, completed_at: finished }
  }
  const running = action === 'start'
  return {
    status: 'in_progress',
    remaining_seconds: running ? null : remaining,
    ends_at: running ? new Date(now + remaining * 1000).toISOString() : null,
  }
}

/** A changed duration invalidates a running deadline. Text edits preserve the timer. */
export function editChanges(s: StudySession, input: SessionInput): Changes {
  return {
    ...input,
    checked_goals: s.checked_goals.filter((goal) => input.goals.includes(goal)),
    ...(input.duration !== s.duration ? transition(s, 'reset', 0) : {}),
  }
}

export function formatMinutes(n: number) {
  return n < 60 ? n + 'm' : Math.floor(n / 60) + 'h ' + (n % 60) + 'm'
}

function dayKey(d: Date) {
  return [d.getFullYear(), d.getMonth(), d.getDate()].join('-')
}

/** Group by local calendar day, including across DST and calendar-year boundaries. */
export function summarize(rows: StudySession[], today = new Date()) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + i)
    return { id: dayKey(d), label: d.toLocaleDateString('en', { weekday: 'short' }), minutes: 0 }
  })
  const byDay = new Map(days.map((d) => [d.id, d]))
  const byCategory = new Map<string, number>()
  const tags = new Map<string, number>()
  let total = 0,
    done = 0
  for (const s of rows) {
    for (const tag of items(s.tags.join(','), true)) tags.set(tag, (tags.get(tag) ?? 0) + 1)
    if (s.status !== 'completed') continue
    total += s.duration
    done++
    byCategory.set(s.category, (byCategory.get(s.category) ?? 0) + s.duration)
    if (s.completed_at) {
      const day = byDay.get(dayKey(new Date(s.completed_at)))
      if (day) day.minutes += s.duration
    }
  }
  const rank = (m: Map<string, number>) => [...m].sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
  return {
    total,
    done,
    days,
    week: days.reduce((sum, d) => sum + d.minutes, 0),
    categories: [...new Set(rows.map((s) => s.category))].sort(),
    top: rank(byCategory)[0]?.[0],
    tags: rank(tags).slice(0, 3),
  }
}
