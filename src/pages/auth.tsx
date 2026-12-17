import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import AuthLayout from '../layouts/AuthLayout'
import { returnPath, sendPasswordReset, useAuth } from '../lib/auth'
import { authEnabled } from '../lib/supabase'

/** Let the session event drive the redirect. Email confirmation alone must never open a private page. */
export default function AuthPage() {
  const auth = useAuth()
  const location = useLocation()
  const [register, setRegister] = useState(false)
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState(() =>
    new URLSearchParams(location.hash.slice(1)).get('error_description'),
  )
  if (auth.loading)
    return (
      <p role="status" className="route-loading">
        Restoring your session…
      </p>
    )
  if (auth.user && !auth.recovery) return <Navigate replace to={returnPath(location.state)} />

  function switchTab(next: boolean) {
    setRegister(next)
    setMessage('')
    setError(null)
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const fields = new FormData(e.currentTarget)
    const password = String(fields.get('password'))
    setBusy(true)
    setError(null)
    setMessage('')
    try {
      if (auth.recovery) await auth.setPassword(password)
      else if (register) {
        const name = String(fields.get('name')).trim()
        if (!name) throw new Error('Please enter a display name.')
        if (!(await auth.signUp(email.trim(), password, name))) {
          setRegister(false)
          setMessage('Confirm the link in your email, then sign in.')
        }
      } else await auth.signIn(email.trim(), password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function reset() {
    setBusy(true)
    setMessage('')
    setError(null)
    try {
      if (!email.trim()) throw new Error('Enter your email address first.')
      await sendPasswordReset(email.trim())
      setMessage('Check your inbox for a recovery link.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }
  const action = auth.recovery ? 'Set new password' : register ? 'Create Account' : 'Sign In'
  return (
    <AuthLayout>
      <section className="auth-page">
        <div className="auth-shell">
          <div className="auth-left-panel">
            <div className="auth-brand">
              <div className="auth-brand-icon">✦</div>StudySession
            </div>
            <div className="auth-hero">
              <h1>Make time for one goal.</h1>
              <p>Plan a study block, run the focus timer and keep your notes beside your checklist.</p>
            </div>
            <div className="auth-progress-card">
              <p className="progress-label">{authEnabled ? 'Account storage' : 'Local preview'}</p>
              <p>
                {authEnabled
                  ? 'Your sessions follow your account across devices.'
                  : 'Register a test account in this browser. Use fictional details and a unique test password. Cloud sync and email are off.'}
              </p>
            </div>
          </div>
          <div className="auth-right-panel">
            <div className="auth-form-wrap">
              {!auth.recovery && (
                <div className="auth-tabs">
                  <button
                    disabled={busy}
                    className={!register ? 'active' : ''}
                    onClick={() => switchTab(false)}
                  >
                    Log In
                  </button>
                  <button
                    disabled={busy}
                    className={register ? 'active' : ''}
                    onClick={() => switchTab(true)}
                  >
                    Register
                  </button>
                </div>
              )}
              <div className="auth-heading">
                <h2>{auth.recovery ? action : register ? 'Create an account' : 'Welcome back'}</h2>
                <p>
                  {authEnabled
                    ? 'Use your email and password.'
                    : 'Local preview · Register first on a new device.'}
                </p>
              </div>
              <form className="auth-form" onSubmit={submit} key={action}>
                {register && !auth.recovery && (
                  <div className="auth-field">
                    <label htmlFor="name">Display name</label>
                    <div className="input-shell">
                      <input name="name" id="name" required maxLength={60} autoComplete="name" />
                    </div>
                  </div>
                )}
                {!auth.recovery && (
                  <div className="auth-field">
                    <label htmlFor="email">Email address</label>
                    <div className="input-shell">
                      <input
                        id="email"
                        autoComplete="email"
                        required
                        type="email"
                        placeholder="name@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </div>
                )}
                <div className="auth-field">
                  <label htmlFor="password">Password</label>
                  <div className="input-shell">
                    <input
                      id="password"
                      name="password"
                      required
                      type="password"
                      minLength={register || auth.recovery ? 8 : 1}
                      autoComplete={register || auth.recovery ? 'new-password' : 'current-password'}
                      placeholder={register ? 'At least 8 characters' : 'Password'}
                    />
                  </div>
                </div>
                {error && (
                  <p className="error" role="alert">
                    {error}
                  </p>
                )}
                {message && <p role="status">{message}</p>}
                <button className="auth-submit-btn" disabled={busy}>
                  {busy ? 'Please wait…' : action}
                </button>
                {authEnabled && !register && !auth.recovery && (
                  <button type="button" className="text-link" disabled={busy} onClick={reset}>
                    Forgot password?
                  </button>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>
    </AuthLayout>
  )
}
