import { NavLink, Outlet } from 'react-router'
import { CloudCheck, CloudOff, FolderOpen, UserRound } from 'lucide-react'
import { useDraftStore, useWorkspace } from '../../workspace/context'
import { useT } from '../../i18n'
import { authEnabled } from '../../lib/supabase'
import { Button } from '../ui'

/** Child routes never render an empty list while the first remote page is still loading. */
export function WorkspaceLayout() {
  const { t, b } = useT()
  const sync = useDraftStore((s) => s.sync)
  const workspace = useWorkspace()
  if (sync === 'loading')
    return (
      <div className="route-loading" role="status">
        {t('common.loading')}
      </div>
    )
  if (sync === 'load-error')
    return (
      <section className="container-x py-24 text-center" role="alert">
        <p className="mb-5">
          {b({
            zh: '无法读取案件，请检查连接和数据库配置。',
            en: 'Cases could not be loaded. Check your connection and database setup.',
          })}
        </p>
        <Button onClick={workspace.load}>{b({ zh: '重试', en: 'Retry' })}</Button>
      </section>
    )
  const failed = sync === 'error' || sync === 'conflict'
  const link = ({ isActive }: { isActive: boolean }) =>
    'inline-flex items-center gap-1.5 py-2 ' + (isActive ? 'font-semibold text-seal-600' : 'text-ink-600')
  return (
    <>
      <div className="border-b hairline bg-white print:hidden">
        <div className="container-x flex flex-wrap items-center justify-between gap-2 py-2 text-[13px]">
          <nav className="flex gap-5">
            <NavLink className={link} to="/dashboard">
              <FolderOpen size={15} />
              {t('nav.dashboard')}
            </NavLink>
            <NavLink className={link} to="/profile">
              <UserRound size={15} />
              {b({ zh: '个人资料', en: 'Profile' })}
            </NavLink>
          </nav>
          <span role="status" className="flex items-center gap-1.5 text-ink-500">
            {authEnabled ? <CloudCheck size={15} /> : <CloudOff size={15} />}
            {authEnabled
              ? 'Supabase'
              : b({ zh: '本机演示 · 请用虚构资料', en: 'Local preview · Fictional data only' })}
            {' · '}
            {sync === 'saved'
              ? t('common.saved')
              : failed
                ? b({ zh: '尚未保存', en: 'Unsaved' })
                : b({ zh: '保存中…', en: 'Saving…' })}
          </span>
        </div>
        {failed && (
          <div
            className="container-x flex flex-wrap items-center gap-3 pb-3 text-sm text-seal-600"
            role="alert"
          >
            {sync === 'error' ? (
              <>
                {b({
                  zh: '保存失败，修改仍在本页。请先重试再关闭。',
                  en: 'Save failed. Your changes are still in this tab. Retry before closing.',
                })}
                <Button size="sm" onClick={workspace.flush}>
                  {b({ zh: '重试保存', en: 'Retry save' })}
                </Button>
              </>
            ) : (
              <>
                {b({
                  zh: '其他窗口已修改或删除此案件。请先复制想保留的内容。',
                  en: 'This case changed elsewhere. Copy any unsaved text before reloading.',
                })}
                <Button
                  size="sm"
                  onClick={() => {
                    if (
                      confirm(
                        b({
                          zh: '放弃本页未保存的修改并重新读取？',
                          en: 'Discard unsaved changes in this tab and reload cases?',
                        }),
                      )
                    )
                      void workspace.load()
                  }}
                >
                  {b({ zh: '重新读取', en: 'Reload cases' })}
                </Button>
              </>
            )}
          </div>
        )}
      </div>
      <Outlet />
    </>
  )
}

/** Nested editor routes share a stable landmark for intake, creation and a saved id. */
export function DraftLayout() {
  const { t } = useT()
  return (
    <section aria-label={t('nav.generate')}>
      <Outlet />
    </section>
  )
}
