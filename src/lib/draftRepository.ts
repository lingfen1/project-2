import type { SupabaseClient } from '@supabase/supabase-js'
import type { Draft } from '../types'
import { mergeDrafts } from './draftsSync'

export class RevisionConflict extends Error {}
export interface Repository {
  read(signal: AbortSignal): Promise<Draft[]>
  write(previous: Draft | undefined, next: Draft | undefined, signal: AbortSignal): Promise<void>
}

interface DraftRow {
  user_id: string
  id: string
  data: Draft
  updated_at: string
}

/** Database keys and revision tokens take precedence over the client-authored JSON. */
function unpack(row: DraftRow, owner: string): Draft {
  const d = row.data
  if (
    row.user_id !== owner ||
    !d ||
    !Array.isArray(d.parties) ||
    !Array.isArray(d.claims) ||
    !Array.isArray(d.evidence) ||
    !Array.isArray(d.timeline) ||
    !Array.isArray(d.statuteIds) ||
    !Number.isInteger(d.step) ||
    d.step < 0 ||
    d.step > 4
  ) {
    throw new Error('Invalid case record')
  }
  return { ...d, ownerId: owner, id: row.id, updatedAt: row.updated_at }
}

/**
 * RLS enforces ownership in Postgres. Explicit owner filters also keep the
 * intended account fixed if a different user signs in while a request is pending.
 */
export function cloudRepository(client: SupabaseClient, owner: string): Repository {
  return {
    async read(signal) {
      let drafts: Draft[] = []
      const page = 100
      for (let offset = 0; ; offset += page) {
        const { data, error } = await client
          .from('drafts')
          .select('id,user_id,data,updated_at')
          .eq('user_id', owner)
          .order('id')
          .range(offset, offset + page - 1)
          .abortSignal(signal)
        if (error) throw error
        drafts = mergeDrafts(
          drafts,
          (data as DraftRow[]).map((row) => unpack(row, owner)),
        )
        if (data.length < page) return drafts
      }
    },
    async write(previous, next, signal) {
      const id = (next ?? previous)!.id
      if ([previous, next].some((d) => d && (d.ownerId !== owner || d.id !== id)))
        throw new Error('Invalid owner')
      const body = next && {
        title: next.title,
        status: next.status,
        case_type_id: next.caseTypeId,
        data: next,
        updated_at: next.updatedAt,
      }
      const table = client.from('drafts')
      // Match the revision we read, preventing a stale tab from resurrecting a deleted draft.
      const request = previous
        ? (body ? table.update(body) : table.delete())
            .eq('user_id', owner)
            .eq('id', id)
            .eq('updated_at', previous.updatedAt)
        : table.insert({ ...body, user_id: owner, id, created_at: next!.createdAt })
      const { data, error } = await request.select('id').abortSignal(signal)
      if (error && error.code !== '23505') throw error
      if (data?.length === 1) return
      // A retry can follow a successful commit whose response was lost.
      const check = await client
        .from('drafts')
        .select('updated_at,data')
        .eq('user_id', owner)
        .eq('id', id)
        .abortSignal(signal)
        .maybeSingle()
      if (check.error) throw check.error
      if (!next && !check.data) return
      if (
        next?.revision &&
        check.data?.data?.updatedAt === next.updatedAt &&
        check.data.data.revision === next.revision
      )
        return
      throw new RevisionConflict()
    },
  }
}

/** The preview has a different storage namespace and cannot access cloud rows. */
export function previewRepository(owner: string): Repository {
  const key = 'derun:preview:v2:drafts:' + owner
  const read = () => {
    const rows: Draft[] = JSON.parse(localStorage.getItem(key) ?? '[]')
    return rows.filter((d) => d.ownerId === owner)
  }
  return {
    async read() {
      return read()
    },
    async write(previous, next) {
      const rows = read()
      const id = (next ?? previous)!.id
      const current = rows.find((d) => d.id === id)
      if (next && next.ownerId !== owner) throw new Error('Invalid owner')
      if (current?.revision !== previous?.revision) throw new RevisionConflict()
      const rest = rows.filter((d) => d.id !== id)
      localStorage.setItem(key, JSON.stringify(next ? [next, ...rest] : rest))
    },
  }
}
