import { useEffect, useState, type ReactNode } from 'react'
import { accountOf, AuthContext, type Auth } from '../lib/auth'
import { closePreview, openPreview, renamePreview, restorePreview, type Account } from '../lib/localPreview'
import { configError, supabase } from '../lib/supabase'

const redirect = new URLSearchParams(globalThis.location?.hash.slice(1))
const resetting = ['recovery', 'invite'].includes(redirect.get('type') ?? '')

/**
 * INITIAL_SESSION and subsequent events share one subscription. A second, late
 * getSession() promise could otherwise restore an identity after sign-out.
 */
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Account | null>(null)
  const [loading, setLoading] = useState(true)
  const [recovery, setRecovery] = useState(resetting)
  const [failure, setFailure] = useState('')

  useEffect(() => {
    if (configError) return
    if (!supabase) {
      // A microtask also makes development StrictMode cleanup deterministic.
      let active = true
      queueMicrotask(() => {
        if (!active) return
        try {
          setUser(restorePreview())
        } catch {
          setFailure('Browser storage is unavailable. Allow site storage and reload.')
        }
        setLoading(false)
      })
      return () => {
        active = false
      }
    }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session ? accountOf(session.user) : null)
      if (!session) setRecovery(false)
      else if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      setLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (configError || failure)
    return (
      <main role="alert" style={{ margin: '10vh auto', maxWidth: 560, padding: 24 }}>
        <h1>Setup required</h1>
        <p>
          {failure ||
            'Set both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local and restart Vite. See PROJECT.md.'}
        </p>
      </main>
    )

  const auth: Auth = {
    user,
    loading,
    recovery,
    async signIn(email, password) {
      if (!supabase) return setUser(await openPreview(email, password))
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
    },
    async signUp(email, password, name) {
      if (!supabase) {
        setUser(await openPreview(email, password, name))
        return true
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: name }, emailRedirectTo: window.location.origin + '/login' },
      })
      if (error) throw error
      return Boolean(data.session)
    },
    async signOut() {
      if (supabase) {
        const { error } = await supabase.auth.signOut({ scope: 'local' })
        if (error) throw error
      } else closePreview()
      setUser(null)
      setRecovery(false)
    },
    async rename(name) {
      if (!user || !name.trim()) throw new Error('Enter a display name.')
      if (!supabase) return setUser(renamePreview(user, name.trim()))
      const { error } = await supabase.auth.updateUser({ data: { display_name: name.trim() } })
      if (error) throw error
    },
    async setPassword(password) {
      if (!supabase) throw new Error('Password recovery requires Supabase.')
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      setRecovery(false)
    },
  }
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
}
