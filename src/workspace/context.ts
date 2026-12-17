import { useNavigate } from 'react-router'
import { createContext, useContext } from 'react'
import { useStore } from 'zustand'
import { useAuth } from '../lib/auth'
import { useT } from '../i18n'
import { useAppStore } from '../store'
import type { Workspace } from './store'

export const WorkspaceContext = createContext<Workspace | null>(null)
export function useWorkspace() {
  const workspace = useContext(WorkspaceContext)
  if (!workspace) throw new Error('Draft workspace is unavailable.')
  return workspace
}

/** Use narrow selectors so the dashboard toolbar does not re-render on every keystroke. */
export function useDraftStore<T>(selector: (s: ReturnType<Workspace['store']['getState']>) => T) {
  return useStore(useWorkspace().store, selector)
}

export function useLogout() {
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const workspace = useContext(WorkspaceContext)
  const toast = useAppStore((s) => s.toast)
  const { b } = useT()
  return async () => {
    if (workspace && !(await workspace.flush())) {
      toast(
        b({ zh: '修改尚未保存，请回到我的案件重试。', en: 'Unsaved changes. Retry from My Cases first.' }),
        'error',
      )
      return
    }
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch {
      toast(b({ zh: '退出未成功，请重试。', en: 'Sign out failed. Please try again.' }), 'error')
    }
  }
}
