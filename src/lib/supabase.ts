import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim() || ''
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || ''

// A partial cloud configuration must never turn into an apparently successful local login.
export const authEnabled = Boolean(url || key)
export const configError =
  authEnabled &&
  (!/^https?:\/\/[^/\s]+\/?$/.test(url) || !URL.canParse(url) || !key || key.startsWith('sb_secret_'))
export const supabase: SupabaseClient | null =
  authEnabled && !configError
    ? createClient(url, key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
    : null
