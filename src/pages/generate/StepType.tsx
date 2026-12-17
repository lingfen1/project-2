import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { clsx } from 'clsx'
import { CaseIcon } from '../../components/CaseIcon'
import { Search, Check, Clock3, Scale, Sparkles } from 'lucide-react'
import { useT } from '../../i18n'
import { caseTypes } from '../../data/caseTypes'
import { Badge, Input, Pill } from '../../components/ui'
import type { CaseCategory, Draft } from '../../types'

const cats: CaseCategory[] = [
  'lending',
  'contract',
  'labor',
  'family',
  'tort',
  'property',
  'company',
  'ip',
  'consumer',
]

export function StepType({ draft, patch }: { draft: Draft; patch: (p: Partial<Draft>) => void }) {
  const { t, b } = useT()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<CaseCategory | 'all'>('all')
  const list = useMemo(
    () =>
      caseTypes.filter(
        (c) =>
          (cat === 'all' || c.category === cat) &&
          (!q ||
            [c.name.zh, c.name.en, c.cause.zh, c.cause.en, c.description.zh].some((s) =>
              s.toLowerCase().includes(q.toLowerCase()),
            )),
      ),
    [q, cat],
  )
  const selected = caseTypes.find((c) => c.id === draft.caseTypeId)
  const choose = (id: string) => {
    const ct = caseTypes.find((c) => c.id === id)!
    const changed = id !== draft.caseTypeId
    patch({
      caseTypeId: id,
      claims: changed || !draft.claims.length ? ct.defaultClaims.map((c) => c.zh) : draft.claims,
      statuteIds: changed || !draft.statuteIds.length ? ct.statuteIds : draft.statuteIds,
      facts: changed ? '' : draft.facts,
    })
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div>
        {!draft.intake && (
          <Link
            to="/generate/intake"
            className="mb-5 flex flex-col gap-1 rounded-2xl border border-ai-500/25 bg-ai-500/5 px-4 py-3 text-[13.5px] text-ink-700 transition hover:border-ai-500/50 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
          >
            <span className="flex items-center gap-2">
              <Sparkles size={15} className="shrink-0 text-ai-600" />
              {t('intake.banner')}
            </span>
            <span className="shrink-0 font-semibold text-ai-600">{t('intake.bannerCta')} →</span>
          </Link>
        )}
        <p className="text-[14px] text-ink-500">{t('gen.typeHint')}</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-300" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('gen.searchType')}
              className="pl-10"
            />
          </div>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <Pill active={cat === 'all'} onClick={() => setCat('all')}>
            {t('gen.categoryAll')}
          </Pill>
          {cats.map((c) => (
            <Pill key={c} active={cat === c} onClick={() => setCat(c)}>
              {t(`gen.cat.${c}`)}
            </Pill>
          ))}
        </div>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {list.map((c) => {
            const active = c.id === draft.caseTypeId
            return (
              <button
                key={c.id}
                onClick={() => choose(c.id)}
                className={clsx(
                  'group relative flex items-start gap-3 rounded-2xl border bg-white p-4 text-left transition hover:shadow-card',
                  active ? 'border-ink-900 ring-2 ring-ink-900/10' : 'hairline hover:border-ink-400',
                )}
              >
                <span
                  className={clsx(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition',
                    active
                      ? 'bg-ink-900 text-gold-400'
                      : 'bg-paper-200 text-ink-700 group-hover:bg-ink-900 group-hover:text-gold-400',
                  )}
                >
                  <CaseIcon name={c.icon} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="text-[15px] font-semibold">{b(c.name)}</span>
                    {c.popular && <Badge tone="seal">{t('common.popular')}</Badge>}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-ink-400">{b(c.cause)}</span>
                  <span className="mt-1.5 line-clamp-2 block text-[12.5px] leading-relaxed text-ink-500">
                    {b(c.description)}
                  </span>
                </span>
                {active && (
                  <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-gold-500 text-ink-950">
                    <Check size={12} />
                  </span>
                )}
              </button>
            )
          })}
          {!list.length && (
            <div className="col-span-full py-10 text-center text-sm text-ink-400">
              {t('common.noResults')}
            </div>
          )}
        </div>
      </div>
      <aside className="lg:sticky lg:top-24 lg:self-start">
        {selected ? (
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">{b(selected.name)}</h3>
              {selected.hasModelText && <Badge tone="gold">{t('home.modelText')}</Badge>}
            </div>
            <p className="mt-1 text-[12.5px] text-ink-400">{b(selected.cause)}</p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-ink-600">{b(selected.description)}</p>
            <dl className="mt-4 space-y-3 border-t hairline pt-4 text-[13px]">
              <div className="flex gap-2">
                <Clock3 size={15} className="mt-0.5 shrink-0 text-gold-600" />
                <div>
                  <dt className="text-ink-400">{t('gen.limitation')}</dt>
                  <dd className="font-medium">
                    {selected.limitationYears} {t('gen.years')}
                  </dd>
                </div>
              </div>
              <div className="flex gap-2">
                <Scale size={15} className="mt-0.5 shrink-0 text-gold-600" />
                <div>
                  <dt className="text-ink-400">{t('gen.jurisdiction')}</dt>
                  <dd className="leading-relaxed">{b(selected.jurisdictionRule)}</dd>
                </div>
              </div>
            </dl>
            <div className="mt-4 border-t hairline pt-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                {t('gen.claims')}
              </div>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-ink-600">
                {selected.defaultClaims.map((c, i) => (
                  <li key={i}>{b(c)}</li>
                ))}
              </ol>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed hairline p-6 text-center text-sm text-ink-400">
            {t('gen.chooseType')}
          </div>
        )}
      </aside>
    </div>
  )
}
