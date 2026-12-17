import { useEffect, useMemo, type ReactNode } from 'react'
import { useAuth } from '../lib/auth'
import { cloudRepository, previewRepository } from '../lib/draftRepository'
import { supabase } from '../lib/supabase'
import { WorkspaceContext } from './context'
import { createWorkspace } from './store'

/** Keep autosave alive on public routes. Token refresh does not recreate the workspace. */
export default function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user, recovery } = useAuth()
  const id = recovery ? undefined : user?.id
  const workspace = useMemo(() => {
    if (!id) return null
    return createWorkspace(
      id,
      supabase ? cloudRepository(supabase, id) : previewRepository(id),
      supabase ? 400 : 0,
    )
  }, [id])
  useEffect(() => {
    if (!workspace) return
    void workspace.load()
    const guard = (event: BeforeUnloadEvent) => {
      if (['pending', 'saving', 'error', 'conflict'].includes(workspace.store.getState().sync)) {
        event.preventDefault()
        event.returnValue = true
      }
    }
    const retry = () => {
      if (workspace.store.getState().sync === 'error') void workspace.flush()
    }
    const visibility = () => {
      if (document.hidden) void workspace.flush()
    }
    window.addEventListener('beforeunload', guard)
    window.addEventListener('online', retry)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      workspace.stop()
      window.removeEventListener('beforeunload', guard)
      window.removeEventListener('online', retry)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [workspace])
  return <WorkspaceContext.Provider value={workspace}>{children}</WorkspaceContext.Provider>
}
