import { createStore } from 'zustand/vanilla'
import { newDraft, uid } from '../store'
import { diffDrafts } from '../lib/draftsSync'
import { RevisionConflict, type Repository } from '../lib/draftRepository'
import type { Draft } from '../types'

type Sync = 'loading' | 'load-error' | 'saved' | 'pending' | 'saving' | 'error' | 'conflict'
interface DraftState {
  drafts: Draft[]
  sync: Sync
  create: (caseTypeId?: string, seed?: Partial<Draft>) => Draft
  update: (id: string, patch: Partial<Draft>) => void
  remove: (id: string) => void
  duplicate: (id: string) => void
}
export type Workspace = ReturnType<typeof createWorkspace>

/** One account, one in-memory cache and one writer. Nothing is merged across accounts. */
export function createWorkspace(owner: string, repository: Repository, delay = 400) {
  let confirmed: Draft[] = []
  let timer: ReturnType<typeof setTimeout> | undefined
  let controller = new AbortController()
  let writing: Promise<boolean> | undefined
  const store = createStore<DraftState>((_, get) => ({
    drafts: [],
    sync: 'loading',
    create(caseTypeId, seed) {
      const fresh = newDraft(caseTypeId)
      const draft = {
        ...fresh,
        ...seed,
        id: fresh.id,
        ownerId: owner,
        revision: uid(),
        createdAt: fresh.createdAt,
        updatedAt: fresh.updatedAt,
      }
      change([draft, ...get().drafts])
      return draft
    },
    update(id, patch) {
      const rows = get().drafts
      const index = rows.findIndex((d) => d.id === id)
      if (index < 0) return
      const old = rows[index]
      const stamp = Math.max(Date.now(), Date.parse(old.updatedAt) + 1)
      const next = rows.slice()
      next[index] = {
        ...old,
        ...patch,
        id,
        ownerId: owner,
        revision: uid(),
        createdAt: old.createdAt,
        updatedAt: new Date(stamp).toISOString(),
      }
      change(next)
    },
    remove: (id) => change(get().drafts.filter((d) => d.id !== id)),
    duplicate(id) {
      const original = get().drafts.find((d) => d.id === id)
      if (original)
        get().create(original.caseTypeId, {
          ...structuredClone(original),
          status: 'draft',
          title: (original.title || '未命名案件') + '（副本）',
        })
    },
  }))

  function change(drafts: Draft[]) {
    if (controller.signal.aborted || ['loading', 'load-error'].includes(store.getState().sync)) return
    if (store.getState().sync === 'conflict') {
      store.setState({ drafts })
      return
    }
    store.setState({ drafts, sync: 'pending' })
    clearTimeout(timer)
    timer = setTimeout(() => void flush(), delay)
  }

  /** Cancel an older read on StrictMode remount or an explicit reload after a conflict. */
  async function load() {
    clearTimeout(timer)
    controller.abort()
    controller = new AbortController()
    const { signal } = controller
    store.setState({ sync: 'loading' })
    try {
      const rows = await repository.read(signal)
      if (signal.aborted) return
      confirmed = rows.filter((d) => d.ownerId === owner)
      store.setState({ drafts: confirmed, sync: 'saved' })
    } catch {
      if (!signal.aborted) store.setState({ sync: 'load-error' })
    }
  }

  /** Advance the baseline after each acknowledgement, including partial successes.
   * The next pass picks up edits made while the network was busy. */
  async function drain(signal: AbortSignal): Promise<boolean> {
    try {
      while (!signal.aborted) {
        const target = store.getState().drafts
        const { changed, removed } = diffDrafts(confirmed, target)
        if (!changed.length && !removed.length) {
          store.setState({ sync: 'saved' })
          return true
        }
        store.setState({ sync: 'saving' })
        const changes = new Map(changed.map((d) => [d.id, d]))
        for (const id of [...changes.keys(), ...removed]) {
          const next = changes.get(id)
          await repository.write(
            confirmed.find((d) => d.id === id),
            next,
            signal,
          )
          if (signal.aborted) return false
          confirmed = confirmed.filter((d) => d.id !== id)
          if (next) confirmed.push(next)
        }
      }
    } catch (e) {
      if (!signal.aborted) store.setState({ sync: e instanceof RevisionConflict ? 'conflict' : 'error' })
    }
    return false
  }

  function flush(): Promise<boolean> {
    clearTimeout(timer)
    const status = store.getState().sync
    if (status === 'conflict') return Promise.resolve(false)
    if (status === 'saved' || status === 'loading' || status === 'load-error') return Promise.resolve(true)
    if (!writing)
      writing = drain(controller.signal).finally(() => {
        writing = undefined
      })
    return writing
  }

  function stop() {
    clearTimeout(timer)
    controller.abort()
  }
  return { store, load, flush, stop }
}
