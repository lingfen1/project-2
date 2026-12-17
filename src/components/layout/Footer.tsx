import { Link } from 'react-router'
import { useT } from '../../i18n'
import { Logo } from '../ui'

export function Footer() {
  const { t, b } = useT()
  const cols = [
    {
      title: t('footer.product'),
      links: [
        ['/generate', t('nav.generate')],
        ['/templates', t('nav.templates')],
        ['/tools', t('nav.tools')],
        ['/assistant', t('nav.assistant')],
        ['/pricing', t('nav.pricing')],
      ],
    },
    {
      title: t('footer.resources'),
      links: [
        ['/cases', t('nav.cases')],
        ['/laws', t('nav.laws')],
        ['/courts', t('nav.courts')],
        ['/guides', t('nav.guides')],
      ],
    },
    {
      title: t('footer.company'),
      links: [
        ['/about', t('nav.about')],
        ['/lawyers', t('nav.lawyers')],
        ['/dashboard', t('nav.dashboard')],
        ['/login', t('nav.login')],
      ],
    },
    {
      title: t('footer.legal'),
      links: [
        ['/about', t('footer.privacy')],
        ['/about', t('footer.terms')],
        ['/about', t('footer.disclaimer')],
      ],
    },
  ]
  return (
    <footer className="relative mt-auto overflow-hidden bg-ink-950 pb-24 pt-14 text-ink-300 lg:pb-14">
      <div className="absolute inset-0 grid-bg opacity-40" />
      <div className="container-x relative">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo light />
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-ink-400">{t('footer.desc')}</p>
            <p className="mt-4 text-[12px] text-ink-500">{t('home.disclaimer')}</p>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <h4 className="mb-3 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-400">
                {c.title}
              </h4>
              <ul className="space-y-2">
                {c.links.map(([to, label]) => (
                  <li key={to + label}>
                    <Link to={to} className="text-[13.5px] text-ink-300 transition hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-[12px] text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            © {new Date().getFullYear()} {t('footer.copyright')}
          </span>
          <span>{b({ zh: '课程演示 · 仅供练习', en: 'Course demonstration · Sample materials' })}</span>
        </div>
      </div>
    </footer>
  )
}
