import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { clsx } from 'clsx'
import { useT } from '../i18n'
import { useAppStore } from '../store'
import { authEnabled } from '../lib/supabase'
import { sendPasswordReset, useAuth, returnPath } from '../lib/auth'
import { Logo, Field, Input, Button, Callout } from '../components/ui'

type Tab = 'login' | 'register'

function Credentials() {
  const { t, b } = useT()
  const { recovery, signUp, signIn, setPassword: updatePassword } = useAuth()
  const toast = useAppStore((s) => s.toast)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [tab, setTab] = useState<Tab>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmSentTo, setConfirmSentTo] = useState('')
  const registering = !recovery && tab === 'register'
  // The password field is shared by both tabs and shows only dots, so switching tabs must not carry a half-typed value over.
  const switchTab = (next: Tab) => {
    setTab(next)
    setPassword('')
    setError('')
  }
  const newPassword = recovery || registering
  const failed = (err: unknown) => {
    const head = t(registering ? 'auth.registerFailed' : 'auth.signInFailed')
    setError(err instanceof Error ? head + ' · ' + err.message : head)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      if (recovery) {
        await updatePassword(password)
        toast(t('auth.passwordUpdated'))
      } else if (registering) {
        const live = await signUp(email.trim(), password, name.trim() || email.split('@')[0])
        if (!live) {
          setConfirmSentTo(email.trim())
          return
        }
        toast(t('auth.signedIn'))
      } else {
        await signIn(email.trim(), password)
        toast(t('auth.signedIn'))
      }
    } catch (err) {
      failed(err)
    } finally {
      setBusy(false)
    }
  }
  async function forgot() {
    if (!email.trim()) {
      toast(t('auth.enterEmailFirst'), 'error')
      return
    }
    setBusy(true)
    try {
      await sendPasswordReset(email.trim())
      toast(t('auth.resetSent'))
    } catch (err) {
      failed(err)
    } finally {
      setBusy(false)
    }
  }

  if (confirmSentTo) {
    return (
      <>
        <h1 className="text-2xl font-semibold">{t('auth.checkEmail')}</h1>
        <p className="mt-1.5 text-[14px] text-ink-500">{t('auth.confirmSent', { email: confirmSentTo })}</p>
        <div className="mt-6">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              setConfirmSentTo('')
              switchTab('login')
            }}
          >
            {t('auth.backToLogin')}
          </Button>
        </div>
      </>
    )
  }

  const tabClass = (active: boolean) =>
    clsx(
      'h-9 rounded-lg px-4 text-[13px] font-medium transition',
      active ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-paper-100',
    )
  return (
    <>
      <h1 className="text-2xl font-semibold">
        {recovery ? t('auth.setPassword') : registering ? t('auth.register') : t('auth.welcome')}
      </h1>
      <p className="mt-1.5 text-[14px] text-ink-500">
        {!authEnabled
          ? b({
              zh: '请先注册本机测试账号。仅使用虚构信息及独立测试密码。',
              en: 'Register a local account first. Use fictional details and a unique test password.',
            })
          : recovery
            ? t('auth.setPasswordDesc')
            : registering
              ? t('auth.registerDesc')
              : t('auth.welcomeDescReal')}
      </p>
      {!recovery && (
        <div className="mt-6 inline-flex rounded-xl border hairline p-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => switchTab('login')}
            className={tabClass(tab === 'login')}
          >
            {t('auth.login')}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => switchTab('register')}
            className={tabClass(tab === 'register')}
          >
            {t('auth.register')}
          </button>
        </div>
      )}
      <form className="mt-6 space-y-4" onSubmit={submit}>
        {registering && (
          <Field label={b({ zh: '显示名称', en: 'Display name' })}>
            <Input
              autoComplete="name"
              value={name}
              maxLength={48}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
        )}
        {!recovery && (
          <Field label={t('auth.email')} required>
            <Input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
        )}
        <Field
          label={recovery ? t('auth.newPassword') : t('auth.password')}
          required
          hint={newPassword ? t('auth.passwordHint') : undefined}
        >
          <Input
            required
            type="password"
            autoComplete={newPassword ? 'new-password' : 'current-password'}
            minLength={newPassword ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {error && (
          <div role="alert" className="text-sm text-seal-600">
            {error}
          </div>
        )}
        {authEnabled && !recovery && !registering && (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={forgot}
              className="text-[13px] font-medium text-gold-700 hover:underline"
            >
              {t('auth.forgot')}
            </button>
          </div>
        )}
        <Button type="submit" className="w-full" disabled={busy}>
          {recovery ? t('auth.setPassword') : registering ? t('auth.register') : t('auth.login')}
        </Button>
      </form>
      {!recovery && (
        <p className="mt-6 text-center text-[13px] text-ink-500">
          {registering ? t('auth.hasAccount') : t('auth.noAccount')}{' '}
          <button
            type="button"
            disabled={busy}
            onClick={() => switchTab(registering ? 'login' : 'register')}
            className="font-medium text-gold-700 hover:underline"
          >
            {registering ? t('auth.login') : t('auth.register')}
          </button>
        </p>
      )}
    </>
  )
}

/** Redirect only once Supabase confirms a session. Recovery links must first set a password. */
export default function Login() {
  const { b, t } = useT()
  const { user, recovery, loading } = useAuth()
  const location = useLocation()
  const error = new URLSearchParams(location.hash.slice(1)).get('error_description')
  if (loading)
    return (
      <div className="route-loading" role="status">
        {t('common.loading')}
      </div>
    )
  if (user && !recovery) return <Navigate to={returnPath(location.state)} replace />

  return (
    <div className="grid min-h-[70vh] lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-ink-950 p-16 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 grid-bg" />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative max-w-lg">
          <p className="eyebrow-light">01 — 05</p>
          <h2 className="mt-5 text-4xl leading-snug">
            {b({
              zh: '从案由到起诉状，每一步都可以回来继续。',
              en: 'Pick up your complaint where you left off.',
            })}
          </h2>
          <ol className="mt-10 divide-y divide-white/15">
            {t('gen.steps').map((step, i) => (
              <li className="flex gap-6 py-4" key={step}>
                <span className="text-gold-400">0{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </section>
      <div className="flex items-center justify-center px-5 py-14">
        <div className="w-full max-w-sm">
          {!authEnabled && (
            <div className="mb-6">
              <Callout title={b({ zh: '本机演示模式', en: 'Local preview' })}>
                {b({
                  zh: '账号和草稿只保存在此浏览器。连接 Supabase 后可使用云端账户。',
                  en: 'Accounts and drafts stay in this browser. Configure Supabase for cloud access.',
                })}
              </Callout>
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-seal-600">
              {error}
            </p>
          )}
          <Credentials />
        </div>
      </div>
    </div>
  )
}
