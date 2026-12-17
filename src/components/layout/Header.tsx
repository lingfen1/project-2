import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useLocation } from 'react-router'
import { clsx } from 'clsx'
import { Menu, X, Languages, ChevronDown, Sparkles, LogOut, User as UserIcon } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { useLogout } from '../../workspace/context'
import { useAppStore } from '../../store'
import { useT } from '../../i18n'
import { demoMode } from '../../lib/demo'
import { Logo, Button, LinkButton } from '../ui'

export function Header() {
  const { t, b, lang } = useT()
  const toggleLang = useAppStore((s) => s.toggleLang)
  const { user } = useAuth()
  const logout = useLogout()
  const loc = useLocation()
  const [menuAt, setMenuAt] = useState<string | null>(null)
  const open = menuAt === loc.key
  const setOpen = (show: boolean) => setMenuAt(show ? loc.key : null)
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const primary = [
    { to: '/generate', label: t('nav.generate'), ai: true },
    { to: '/cases', label: t('nav.cases') },
    { to: '/laws', label: t('nav.laws') },
    { to: '/courts', label: t('nav.courts') },
    { to: '/tools', label: t('nav.tools') },
  ]
  const more = [
    { to: '/templates', label: t('nav.templates') },
    { to: '/guides', label: t('nav.guides') },
    ...(demoMode ? [{ to: '/assistant', label: t('nav.assistant') }] : []),
    { to: '/lawyers', label: t('nav.lawyers') },
    ...(demoMode ? [{ to: '/pricing', label: t('nav.pricing') }] : []),
    { to: '/about', label: t('nav.about') },
  ]
  const linkCls = (active: boolean) =>
    clsx(
      'flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13.5px] font-medium transition',
      active ? 'text-ink-900 bg-ink-900/6' : 'text-ink-600 hover:text-ink-900 hover:bg-ink-900/5',
    )

  return (
    <header
      className={clsx(
        'fixed inset-x-0 top-0 z-50 transition-all duration-300',
        'border-b hairline bg-paper-100/85 backdrop-blur-xl',
      )}
    >
      <div className="container-x flex h-16 items-center justify-between gap-4 sm:h-[72px]">
        <Link to="/" aria-label="home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-0.5 lg:flex">
          {primary.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => linkCls(isActive)}>
              {l.ai && <Sparkles size={13} className="text-ai-500" />}
              {l.label}
            </NavLink>
          ))}
          <div className="group relative">
            <button className={linkCls(false)}>
              {t('nav.more')}
              <ChevronDown size={14} />
            </button>
            <div className="invisible absolute left-0 top-full pt-2 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
              <div className="card min-w-44 p-1.5">
                {more.map((l) => (
                  <NavLink
                    key={l.to}
                    to={l.to}
                    className={({ isActive }) =>
                      clsx(
                        'block rounded-lg px-3 py-2 text-[13.5px]',
                        isActive ? 'bg-ink-900/6 text-ink-900' : 'text-ink-600 hover:bg-ink-900/5',
                      )
                    }
                  >
                    {l.label}
                  </NavLink>
                ))}
              </div>
            </div>
          </div>
        </nav>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleLang}
            className={clsx(
              'flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold transition',
              'text-ink-700 hover:bg-ink-900/5',
            )}
            aria-label="language"
          >
            <Languages size={15} />
            {lang === 'zh' ? 'EN' : '中文'}
          </button>
          {user ? (
            <div className="group relative hidden lg:block">
              <button
                className={clsx(
                  'flex h-9 items-center gap-2 rounded-lg px-2.5 text-[13px] font-medium',
                  'text-ink-800 hover:bg-ink-900/5',
                )}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-500 text-[12px] font-bold text-ink-950">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-24 truncate">{user.name}</span>
              </button>
              <div className="invisible absolute right-0 top-full pt-2 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                <div className="card min-w-44 p-1.5">
                  <Link
                    to="/dashboard"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13.5px] text-ink-700 hover:bg-ink-900/5"
                  >
                    <UserIcon size={14} />
                    {t('nav.dashboard')}
                  </Link>
                  <Link
                    to="/profile"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13.5px] text-ink-700 hover:bg-ink-900/5"
                  >
                    <UserIcon size={14} />
                    {b({ zh: '个人资料', en: 'Profile' })}
                  </Link>
                  <button
                    onClick={logout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13.5px] text-ink-700 hover:bg-ink-900/5"
                  >
                    <LogOut size={14} />
                    {t('nav.logout')}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <Link
              to="/login"
              className={clsx(
                'hidden h-9 items-center rounded-lg px-3 text-[13px] font-medium lg:flex',
                'text-ink-700 hover:bg-ink-900/5',
              )}
            >
              {t('nav.login')}
            </Link>
          )}
          <span className="hidden sm:contents">
            <LinkButton to="/generate" variant="primary" size="sm">
              {t('nav.start')}
            </LinkButton>
          </span>
          <button
            onClick={() => setOpen(true)}
            className="rounded-lg p-2 text-ink-800 lg:hidden"
            aria-label="menu"
          >
            <Menu size={22} />
          </button>
        </div>
      </div>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[60] lg:hidden">
            <div
              className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm animate-fade-in"
              onClick={() => setOpen(false)}
            />
            <div className="absolute inset-y-0 right-0 w-[86%] max-w-sm overflow-y-auto bg-paper-50 p-5 shadow-lift animate-fade-in">
              <div className="mb-6 flex items-center justify-between">
                <Logo />
                <button
                  onClick={() => setOpen(false)}
                  className="rounded-full p-2 hover:bg-paper-200"
                  aria-label="close"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="flex flex-col gap-1">
                {[
                  { to: '/', label: t('nav.home') },
                  ...primary,
                  ...more,
                  { to: '/dashboard', label: t('nav.dashboard') },
                  { to: '/profile', label: b({ zh: '个人资料', en: 'Profile' }) },
                ].map((l) => (
                  <NavLink
                    key={l.to}
                    to={l.to}
                    end={l.to === '/'}
                    className={({ isActive }) =>
                      clsx(
                        'flex items-center gap-2 rounded-xl px-4 py-3 text-[15px] font-medium',
                        isActive ? 'bg-ink-900 text-white' : 'text-ink-700 hover:bg-paper-200',
                      )
                    }
                  >
                    {'ai' in l && l.ai && <Sparkles size={14} className="text-gold-500" />}
                    {l.label}
                  </NavLink>
                ))}
              </div>
              <div className="mt-6 flex flex-col gap-2 border-t hairline pt-5">
                {user ? (
                  <Button variant="outline" onClick={logout}>
                    <LogOut size={15} />
                    {t('nav.logout')}
                  </Button>
                ) : (
                  <LinkButton to="/login" variant="outline">
                    {t('nav.login')}
                  </LinkButton>
                )}
                <LinkButton to="/generate" variant="gold">
                  <Sparkles size={15} />
                  {t('nav.start')}
                </LinkButton>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </header>
  )
}
