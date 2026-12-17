import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { clsx } from 'clsx'
import { Plus, FolderOpen, Calculator, Clock3, Percent, BookOpen } from 'lucide-react'
import { useT } from '../i18n'
import { useAuth } from '../lib/auth'
import { useDraftStore, useWorkspace } from '../workspace/context'
import { guides } from '../data/guides'
import { PageHeader, Button, EmptyState, Modal } from '../components/ui'
import { DraftCard } from '../components/workspace/DraftCard'
import type { DraftStatus } from '../types'

/** Calculate status counters once per changed list. Filter changes never touch the database. */
export default function Dashboard() {
  const { t, b } = useT()
  const nav = useNavigate()
  const { user } = useAuth()
  const drafts = useDraftStore((s) => s.drafts)
  const { store, flush } = useWorkspace()
  const { create, update, duplicate, remove } = store.getState()
  const [del, setDel] = useState<string | null>(null)
  const [filter, setFilter] = useState<DraftStatus | 'all'>('all')
  const summary = useMemo(() => {
    const counts = { all: drafts.length, draft: 0, ready: 0, filed: 0, closed: 0 }
    for (const d of drafts) counts[d.status]++
    return { counts, sorted: [...drafts].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)) }
  }, [drafts])
  const visible = summary.sorted.filter((d) => filter === 'all' || d.status === filter)
  const start = () => nav('/generate/' + create().id)
  const links = [
    { to: '/tools/fee', Icon: Calculator, label: t('tools.fee') },
    { to: '/tools/limitation', Icon: Clock3, label: t('tools.limitation') },
    { to: '/tools/interest', Icon: Percent, label: t('tools.interest') },
  ]
  return (
    <>
      <PageHeader eyebrow={user?.name} title={t('dashboard.title')} desc={t('dashboard.subtitle')}>
        <Button variant="gold" onClick={start}>
          <Plus size={16} />
          {t('dashboard.newCase')}
        </Button>
      </PageHeader>
      <div className="container-x grid gap-8 py-8 sm:py-12 lg:grid-cols-[1fr_290px]">
        <section>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {(['all', 'draft', 'ready', 'filed', 'closed'] as const).map((status) => (
              <button
                key={status}
                aria-pressed={filter === status}
                onClick={() => setFilter(status)}
                className={clsx(
                  'card p-4 text-left transition',
                  filter === status && 'border-ink-900 ring-2 ring-ink-900/10',
                )}
              >
                <span className="block text-xs text-ink-500">
                  {status === 'all' ? t('dashboard.stats.total') : t(`dashboard.status.${status}`)}
                </span>
                <span className="mt-1 block font-display text-3xl font-semibold">
                  {summary.counts[status]}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-6 space-y-3">
            {!visible.length && (
              <EmptyState
                icon={<FolderOpen size={24} />}
                title={filter === 'all' ? t('dashboard.empty') : t('common.noResults')}
                action={
                  filter === 'all' ? (
                    <Button onClick={start}>{t('dashboard.newCase')}</Button>
                  ) : (
                    <Button onClick={() => setFilter('all')}>{t('common.viewAll')}</Button>
                  )
                }
              />
            )}
            {visible.map((d) => (
              <DraftCard
                key={d.id}
                draft={d}
                onStatus={(status) => update(d.id, { status })}
                remove={() => setDel(d.id)}
                copy={() => {
                  duplicate(d.id)
                  setFilter('all')
                  void flush()
                }}
              />
            ))}
          </div>
        </section>
        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="text-xs font-semibold text-ink-500">{t('dashboard.quickTools')}</h2>
            {links.map(({ to, Icon, label }) => (
              <Link key={to} to={to} className="mt-3 flex items-center gap-3 text-sm hover:text-gold-700">
                <Icon size={15} />
                {label}
              </Link>
            ))}
          </div>
          <div className="card p-5">
            <h2 className="text-xs font-semibold text-ink-500">{t('dashboard.recentGuides')}</h2>
            {guides.slice(0, 4).map((g) => (
              <Link
                key={g.id}
                to={'/guides/' + g.id}
                className="mt-3 flex items-start gap-2 text-sm hover:text-gold-700"
              >
                <BookOpen size={14} className="mt-1 shrink-0 text-gold-600" />
                {b(g.title)}
              </Link>
            ))}
          </div>
        </aside>
      </div>
      <Modal open={!!del} onClose={() => setDel(null)} title={t('common.delete')}>
        <p>{t('dashboard.deleteConfirm')}</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDel(null)}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (del) remove(del)
              setDel(null)
              void flush()
            }}
          >
            {t('common.delete')}
          </Button>
        </div>
      </Modal>
    </>
  )
}
