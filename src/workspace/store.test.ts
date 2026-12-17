import { expect, it, vi } from 'vitest'
import { newDraft } from '../store'
import { RevisionConflict, type Repository } from '../lib/draftRepository'
import { createWorkspace } from './store'
import { returnPath } from '../lib/auth'
import type { Draft } from '../types'

const repo = (write: Repository['write']): Repository => ({ read: async () => [], write })

it('binds new and copied drafts to the session and ignores foreign rows', async () => {
  const w = createWorkspace('a', {
    read: async () => [{ ...newDraft(), ownerId: 'b' }],
    write: async () => {},
  })
  await w.load()
  const s = w.store.getState()
  expect(s.drafts).toEqual([])
  const d = s.create()
  s.update(d.id, { ownerId: 'b', title: 'Original' })
  s.duplicate(d.id)
  const rows = w.store.getState().drafts
  expect(rows.map((r) => r.ownerId)).toEqual(['a', 'a'])
  expect(rows[0].id).not.toBe(d.id)
  w.stop()
})

it('does not acknowledge a failed delete and retries it without repeating a successful insert', async () => {
  const d = { ...newDraft(), ownerId: 'a' }
  const write = vi
    .fn<Repository['write']>()
    .mockResolvedValueOnce(undefined)
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(undefined)
  const w = createWorkspace('a', { read: async () => [d], write })
  await w.load()
  w.store.getState().create()
  w.store.getState().remove(d.id)
  expect(await w.flush()).toBe(false)
  expect(w.store.getState().sync).toBe('error')
  expect(await w.flush()).toBe(true)
  expect(write).toHaveBeenCalledTimes(3)
  expect(write.mock.calls[2][0]?.id).toBe(d.id)
  expect(write.mock.calls[2][1]).toBeUndefined()
  w.stop()
})

it('serializes an edit made while the first request is in flight', async () => {
  const calls: string[] = []
  const w = createWorkspace(
    'a',
    repo(async (_, next) => {
      calls.push(next!.title)
    }),
  )
  await w.load()
  const s = w.store.getState()
  const d = s.create()
  const first = w.flush()
  s.update(d.id, { title: 'Second' })
  await Promise.all([first, w.flush()])
  expect(calls).toEqual(['', 'Second'])
  expect(w.store.getState().sync).toBe('saved')
  w.stop()
})

it('ignores old reads after an account switch and isolates a read error from an empty result', async () => {
  let resolve!: (rows: Draft[]) => void
  const w = createWorkspace('a', {
    read: () =>
      new Promise<Draft[]>((r) => {
        resolve = r
      }),
    write: async () => {},
  })
  const reading = w.load()
  w.stop()
  resolve([{ ...newDraft(), ownerId: 'a' }])
  await reading
  expect(w.store.getState().drafts).toHaveLength(0)
  const failed = createWorkspace('b', {
    read: async () => {
      throw new Error('Offline')
    },
    write: async () => {},
  })
  await failed.load()
  expect(failed.store.getState().sync).toBe('load-error')
  failed.stop()
})

it('stops automatic writes when a newer remote revision exists', async () => {
  const write = vi.fn(async () => {
    throw new RevisionConflict()
  })
  const w = createWorkspace('a', repo(write))
  await w.load()
  const s = w.store.getState()
  const d = s.create()
  expect(await w.flush()).toBe(false)
  s.update(d.id, { title: 'Keep a copy' })
  expect(await w.flush()).toBe(false)
  expect(write).toHaveBeenCalledTimes(1)
  expect(w.store.getState().sync).toBe('conflict')
  w.stop()
})

it('accepts only internal workspace destinations', () => {
  expect(returnPath({ from: '/generate?type=private-lending' })).toBe('/generate?type=private-lending')
  for (const from of ['//example.invalid', '/generate\\evil', '/login', 'https://example.invalid']) {
    expect(returnPath({ from })).toBe('/dashboard')
  }
})
