import { NavLink } from 'react-router'
import { clsx } from 'clsx'
import { Home, Sparkles, Library, Wrench, FolderOpen } from 'lucide-react'
import { useT } from '../../i18n'

export function MobileNav() {
  const { t } = useT()
  const items = [
    { to: '/', icon: Home, label: t('nav.home'), end: true },
    { to: '/cases', icon: Library, label: t('nav.cases') },
    { to: '/generate', icon: Sparkles, label: t('common.generate'), primary: true },
    { to: '/tools', icon: Wrench, label: t('nav.tools') },
    { to: '/dashboard', icon: FolderOpen, label: t('nav.me') },
  ]
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t hairline bg-paper-50/95 backdrop-blur-xl safe-bottom lg:hidden print:hidden">
      <div className="grid h-16 grid-cols-5">
        {items.map((it) => (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.end}
            className={({ isActive }) =>
              clsx(
                'flex flex-col items-center justify-center gap-1 text-[10.5px] font-medium',
                isActive ? 'text-ink-900' : 'text-ink-400',
              )
            }
          >
            {({ isActive }) =>
              it.primary ? (
                <>
                  <span
                    className={clsx(
                      '-mt-6 flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lift ring-4 ring-paper-50',
                      isActive ? 'bg-ink-900' : 'ai-gradient',
                    )}
                  >
                    <it.icon size={20} />
                  </span>
                  <span>{it.label}</span>
                </>
              ) : (
                <>
                  <it.icon size={20} strokeWidth={isActive ? 2.4 : 1.8} />
                  <span>{it.label}</span>
                </>
              )
            }
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
