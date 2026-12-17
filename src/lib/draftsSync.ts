import type { Draft } from '../types'

/** Newest `updatedAt` wins per draft id; drafts that exist on one side only are kept. */
export function mergeDrafts(local: Draft[], remote: Draft[]): Draft[] {
  const byId = new Map(local.map((d) => [d.id, d]))
  for (const r of remote) {
    const l = byId.get(r.id)
    if (!l || Date.parse(r.updatedAt) > Date.parse(l.updatedAt)) byId.set(r.id, r)
  }
  return [...byId.values()]
}

/** Drafts whose `updatedAt` changed since the last push, plus ids that disappeared. */
export function diffDrafts(prev: Draft[], next: Draft[]): { changed: Draft[]; removed: string[] } {
  const before = new Map(prev.map((d) => [d.id, d.updatedAt]))
  const changed = next.filter((d) => before.get(d.id) !== d.updatedAt)
  const after = new Set(next.map((d) => d.id))
  const removed = prev.filter((d) => !after.has(d.id)).map((d) => d.id)
  return { changed, removed }
}
