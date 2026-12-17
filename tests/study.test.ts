import { describe, expect, it, vi } from 'vitest'
import {
  editChanges,
  items,
  minutes,
  secondsLeft,
  summarize,
  transition,
  type StudySession,
} from '../src/lib/study'
import { returnPath } from '../src/lib/auth'
import { listSessions, writeSession } from '../src/lib/sessions'

const row: StudySession = {
  id: 'x',
  user_id: 'a',
  title: 'Chemistry',
  category: 'Lab',
  duration: 30,
  notes: '',
  status: 'planned',
  goals: ['Read', 'Review'],
  tags: ['#Final', 'Lab'],
  description: '',
  checked_goals: ['Read'],
  ends_at: null,
  remaining_seconds: null,
  completed_at: null,
  created_at: '2025-12-01',
  updated_at: '2025-12-02',
}
const now = new Date(2026, 0, 1, 14).getTime()
describe('Session data', () => {
  it('accepts fractional hours but disallows fractional minutes and invalid ranges', () => {
    expect(minutes('1.5', true)).toBe(90)
    for (const n of ['0', '0.5', '-1', '1441', 'foo']) expect(() => minutes(n, false)).toThrow()
  })
  it('keeps goals distinct from normalized tags', () => {
    expect(items('Read, then summarize\nRead\nRead')).toEqual(['Read, then summarize', 'Read'])
    expect(items(' #Test, test,exam,', true)).toEqual(['test', 'exam'])
  })
  it('resumes after reload and counts down against elapsed wall time', () => {
    const running = { ...row, ...transition(row, 'start', now) }
    const paused = { ...running, ...transition(running, 'pause', now + 90000) }
    expect(secondsLeft(paused, now + 500000)).toBe(1710)
    const resumed = { ...paused, ...transition(paused, 'start', now + 500000) }
    expect(secondsLeft(resumed, now + 500000 + 1710000)).toBe(0)
    expect(transition(resumed, 'finish', now + 9000000).completed_at).toBe(resumed.ends_at)
    expect(transition(resumed, 'reset', now).status).toBe('planned')
  })
  it('does not double count unfinished work or move completion dates on edit', () => {
    const done = { ...row, ...transition(row, 'finish', now) }
    const before = { ...done, completed_at: new Date(2025, 11, 31, 18).toISOString() }
    const stats = summarize([row, done, before], new Date(now))
    expect(stats.total).toBe(60)
    expect(stats.days.map((d) => d.minutes)).toEqual([0, 0, 0, 0, 0, 30, 30])
    expect(stats.tags).toEqual([
      ['final', 3],
      ['lab', 3],
    ])
    expect(editChanges(done, { ...row, goals: ['Review'], duration: 45 }).checked_goals).toEqual([])
    expect(editChanges(done, { ...row, duration: 45 }).completed_at).toBeNull()
  })
  it('rejects redirects outside the app', () => {
    expect(returnPath({ from: '//example.invalid/' })).toBe('/dashboard')
    expect(returnPath({ from: '/session/123/edit' })).toBe('/session/123/edit')
  })
  it('separates users and rejects stale writes in the local adapter', async () => {
    const storage = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => storage.get(k),
      setItem: (k: string, v: string) => storage.set(k, v),
    })
    try {
      const signal = new AbortController().signal
      const made = (await writeSession('a', { kind: 'create', input: row }))!
      expect(await listSessions('b', signal)).toEqual([])
      await expect(writeSession('b', { kind: 'delete', row: made })).rejects.toThrow()
      const edited = (await writeSession('a', { kind: 'update', row: made, changes: { notes: 'hello' } }))!
      await expect(writeSession('a', { kind: 'delete', row: made })).rejects.toThrow()
      await writeSession('a', { kind: 'delete', row: edited })
      expect(await listSessions('a', signal)).toEqual([])
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
