import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Draft, Lang, Party } from '../types'

interface Toast {
  id: number
  message: string
  kind: 'success' | 'info' | 'error'
}

interface AppState {
  lang: Lang
  setLang: (l: Lang) => void
  toggleLang: () => void
  toasts: Toast[]
  toast: (message: string, kind?: Toast['kind']) => void
  dismissToast: (id: number) => void
}

/** Only the language preference survives a reload. Auth and case records live in their own scopes. */
export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      lang: 'zh',
      setLang: (lang) => {
        set({ lang })
        document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
      },
      toggleLang: () => get().setLang(get().lang === 'zh' ? 'en' : 'zh'),
      toasts: [],
      toast: (message, kind = 'success') => {
        const id = Date.now() + Math.random()
        set({ toasts: [{ id, message, kind }] })
        setTimeout(() => get().dismissToast(id), 2400)
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    { name: 'derun-ui-v2', partialize: (s) => ({ lang: s.lang }) },
  ),
)

export const uid = () => crypto.randomUUID()

export function newParty(role: Party['role'], kind: Party['kind'] = 'natural'): Party {
  return { id: uid(), role, kind, name: '', address: '' }
}

export function newDraft(caseTypeId = ''): Draft {
  const now = new Date().toISOString()
  return {
    id: uid(),
    title: '',
    caseTypeId,
    parties: [newParty('plaintiff'), newParty('defendant')],
    region: { province: '', city: '', district: '' },
    courtId: '',
    claims: [],
    amount: 0,
    facts: '',
    timeline: [],
    evidence: [],
    statuteIds: [],
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    step: 0,
  }
}
