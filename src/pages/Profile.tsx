import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useT } from '../i18n'
import { useAuth } from '../lib/auth'
import { authEnabled } from '../lib/supabase'
import { autoTitle } from '../lib/compose'
import { caseTypes } from '../data/caseTypes'
import { useDraftStore, useLogout } from '../workspace/context'
import { Button, Field, Input, PageHeader } from '../components/ui'

/** Identity comes from Auth. Case counts are projections of the same owner-scoped cache as My Cases. */
export default function Profile() {
  const { b, t, lang } = useT()
  const { user, rename } = useAuth()
  const logout = useLogout()
  const rows = useDraftStore((s) => s.drafts)
  const latest = rows.reduce<(typeof rows)[number] | undefined>(
    (result, d) => (!result || Date.parse(d.updatedAt) > Date.parse(result.updatedAt) ? d : result),
    undefined,
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setSaved(false)
    try {
      await rename(String(new FormData(e.currentTarget).get('name') ?? ''))
      setSaved(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }
  if (!user) return null
  return (
    <>
      <PageHeader
        eyebrow={authEnabled ? 'Supabase' : b({ zh: '本机演示', en: 'Local preview' })}
        title={b({ zh: '个人资料', en: 'Profile' })}
        desc={user.email}
      />
      <div className="container-x my-10 grid items-start gap-6 lg:grid-cols-2">
        <form className="card space-y-5 p-6" onSubmit={save}>
          <Field label={b({ zh: '显示名称', en: 'Display name' })}>
            <Input
              key={user.name}
              name="name"
              maxLength={48}
              required
              defaultValue={user.name}
              onChange={() => setSaved(false)}
            />
          </Field>
          {error && (
            <p role="alert" className="text-sm text-seal-600">
              {error}
            </p>
          )}
          {saved && <p role="status">{t('common.saved')}</p>}
          <div className="flex flex-wrap gap-3">
            <Button disabled={busy} type="submit">
              {t('common.save')}
            </Button>
            <Button disabled={busy} type="button" variant="outline" onClick={logout}>
              {t('nav.logout')}
            </Button>
          </div>
        </form>
        <section className="card space-y-4 p-6">
          <h2 className="text-lg font-semibold">
            {t('nav.dashboard')} · {rows.length}
          </h2>
          {latest ? (
            <>
              <p className="text-sm text-ink-500">
                {t('dashboard.lastEdit')} ·{' '}
                {new Date(latest.updatedAt).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-CA')}
              </p>
              <Link className="block break-words text-gold-700 underline" to={'/generate/' + latest.id}>
                {latest.title ||
                  autoTitle(
                    latest,
                    caseTypes.find((c) => c.id === latest.caseTypeId),
                  )}
              </Link>
            </>
          ) : (
            <p>{t('dashboard.empty')}</p>
          )}
        </section>
      </div>
    </>
  )
}
