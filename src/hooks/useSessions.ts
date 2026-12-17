import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../lib/auth'
import { listSessions, writeSession, type Mutation } from '../lib/sessions'
import type { StudySession } from '../lib/study'

/** Routes under RequireAuth share one list. A changed account gets a fresh QueryClient. */
export function useSessions() {
  const owner = useAuth().user!.id
  return useQuery({
    queryKey: ['sessions', owner],
    queryFn: ({ signal }) => listSessions(owner, signal),
    staleTime: 30_000,
    retry: 1,
  })
}

export function useSave() {
  const owner = useAuth().user!.id
  const cache = useQueryClient()
  const queryKey = ['sessions', owner]
  return useMutation({
    mutationFn: (op: Mutation) => writeSession(owner, op),
    scope: { id: owner },
    async onSuccess(saved, op) {
      // A slow read started before this write must not put an old row back.
      await cache.cancelQueries({ queryKey })
      cache.setQueryData<StudySession[]>(queryKey, (rows) => {
        if (!rows) return undefined
        if (op.kind === 'create' && saved) return [saved, ...rows.filter((s) => s.id !== saved.id)]
        if (op.kind === 'delete') return rows.filter((s) => s.id !== op.row.id)
        return saved ? rows.map((s) => (s.id === saved.id ? saved : s)) : rows
      })
      if (!cache.getQueryData(queryKey)) await cache.invalidateQueries({ queryKey })
    },
    onError: () => cache.invalidateQueries({ queryKey, refetchType: 'none' }),
  })
}
