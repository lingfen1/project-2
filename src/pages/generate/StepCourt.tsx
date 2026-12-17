import { useEffect, useMemo } from 'react'
import { clsx } from 'clsx'
import { MapPin, Phone, Clock, Globe, Hash, Check, Landmark, FileText, AlertTriangle } from 'lucide-react'
import { useT } from '../../i18n'
import { Field, Select, Badge, Callout } from '../../components/ui'
import {
  provinces,
  children,
  recommendCourt,
  courtById,
  specForCourt,
  levelThreshold,
} from '../../lib/jurisdiction'
import { fmtMoney } from '../../lib/calc'
import type { CaseType, Draft } from '../../types'

export function StepCourt({
  draft,
  patch,
  caseType,
}: {
  draft: Draft
  patch: (p: Partial<Draft>) => void
  caseType?: CaseType
}) {
  const { t, b } = useT()
  const { province, city, district } = draft.region
  const cities = useMemo(() => (province ? children(province) : []), [province])
  const districts = useMemo(() => (city ? children(city) : []), [city])
  const rec = useMemo(
    () => (province ? recommendCourt(province, city, district, draft.amount) : null),
    [province, city, district, draft.amount],
  )
  const court = courtById(draft.courtId)
  const spec = specForCourt(court)

  useEffect(() => {
    if (rec?.court && !draft.courtId) patch({ courtId: rec.court.id })
  }, [rec, draft.courtId, patch])

  const setRegion = (level: 'province' | 'city' | 'district', code: string) => {
    const r =
      level === 'province'
        ? { province: code, city: '', district: '' }
        : level === 'city'
          ? { province, city: code, district: '' }
          : { province, city, district: code }
    if (level === 'province') {
      const next = children(code)
      if (next.length === 1) r.city = next[0].code
    }
    patch({ region: r, courtId: '' })
  }
  const options = rec
    ? ([rec.court, ...rec.alternatives].filter(Boolean) as NonNullable<typeof rec.court>[])
    : []

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="space-y-8">
        <section>
          <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold">
            <span className="h-5 w-1 rounded-full bg-gold-500" />
            {t('gen.region')}
          </h2>
          <p className="mb-4 text-[13px] text-ink-500">{t('gen.courtHint')}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={t('common.province')} required>
              <Select value={province} onChange={(e) => setRegion('province', e.target.value)}>
                <option value="">{t('common.selectRegion')}</option>
                {provinces.map((p) => (
                  <option key={p.code} value={p.code}>
                    {b(p.name)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('common.city')}>
              <Select
                value={city}
                onChange={(e) => setRegion('city', e.target.value)}
                disabled={!cities.length}
              >
                <option value="">{t('common.selectRegion')}</option>
                {cities.map((p) => (
                  <option key={p.code} value={p.code}>
                    {b(p.name)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('common.district')}>
              <Select
                value={district}
                onChange={(e) => setRegion('district', e.target.value)}
                disabled={!districts.length}
              >
                <option value="">{t('common.selectRegion')}</option>
                {districts.map((p) => (
                  <option key={p.code} value={p.code}>
                    {b(p.name)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          {caseType && (
            <div className="mt-3">
              <Callout tone="info" title={t('gen.jurisdiction')}>
                {b(caseType.jurisdictionRule)}
              </Callout>
            </div>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <span className="h-5 w-1 rounded-full bg-gold-500" />
              {t('gen.courtSelect')}
            </h2>
            {rec && <span className="text-[12px] text-ink-400">{t('gen.courtAuto')}</span>}
          </div>
          {!province ? (
            <div className="rounded-2xl border border-dashed hairline p-8 text-center text-sm text-ink-400">
              {t('common.selectRegion')}
            </div>
          ) : (
            <div className="space-y-2.5">
              {options.map((c, i) => {
                const active = c.id === draft.courtId
                return (
                  <button
                    key={c.id}
                    onClick={() => patch({ courtId: c.id })}
                    className={clsx(
                      'flex w-full items-center gap-3 rounded-2xl border bg-white p-4 text-left transition',
                      active ? 'border-ink-900 ring-2 ring-ink-900/10' : 'hairline hover:border-ink-400',
                    )}
                  >
                    <span
                      className={clsx(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                        active ? 'bg-ink-900 text-gold-400' : 'bg-paper-200 text-ink-700',
                      )}
                    >
                      <Landmark size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold">{b(c.name)}</span>
                        {i === 0 && <Badge tone="gold">{t('common.recommended')}</Badge>}
                        <Badge tone="outline">{t(`gen.${c.level}` as 'gen.basic')}</Badge>
                        {c.tags?.map((tag) => (
                          <Badge key={tag} tone="ai">
                            {t(`courts.${tag}` as 'courts.internet')}
                          </Badge>
                        ))}
                      </span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-ink-400">{b(c.address)}</span>
                    </span>
                    {active && <Check size={18} className="shrink-0 text-gold-600" />}
                  </button>
                )
              })}
            </div>
          )}
          {rec && draft.amount > 0 && (
            <div className="mt-3">
              <Callout tone={rec.level === 'intermediate' ? 'warning' : 'success'} title={t('gen.levelHint')}>
                {rec.level === 'intermediate'
                  ? b({
                      zh: `诉讼标的额 ${fmtMoney(draft.amount)} 元已达到本辖区中级人民法院一审标准（${fmtMoney(levelThreshold(province))} 元），建议向中级人民法院起诉。`,
                      en: `The amount in dispute (CNY ${fmtMoney(draft.amount)}) reaches the intermediate-court first-instance threshold for this region (CNY ${fmtMoney(levelThreshold(province))}); file with the Intermediate People's Court.`,
                    })
                  : b({
                      zh: `诉讼标的额 ${fmtMoney(draft.amount)} 元低于中级人民法院一审标准（${fmtMoney(levelThreshold(province))} 元），由基层人民法院管辖。`,
                      en: `The amount in dispute (CNY ${fmtMoney(draft.amount)}) is below the intermediate-court threshold (CNY ${fmtMoney(levelThreshold(province))}); the basic court has jurisdiction.`,
                    })}
              </Callout>
            </div>
          )}
        </section>

        {court && (
          <section className="card p-5">
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-400">
              {t('gen.courtInfo')}
            </h3>
            <div className="text-lg font-semibold">{b(court.name)}</div>
            <dl className="mt-3 grid gap-2.5 text-[13.5px] sm:grid-cols-2">
              <div className="flex gap-2">
                <MapPin size={15} className="mt-0.5 shrink-0 text-gold-600" />
                <span>
                  {b(court.address)}
                  <span className="text-ink-400"> · {court.postcode}</span>
                </span>
              </div>
              <div className="flex gap-2">
                <Phone size={15} className="mt-0.5 shrink-0 text-gold-600" />
                <span>{court.phone}</span>
              </div>
              <div className="flex gap-2">
                <Clock size={15} className="mt-0.5 shrink-0 text-gold-600" />
                <span>{b(court.filingHours)}</span>
              </div>
              <div className="flex gap-2">
                <Globe size={15} className="mt-0.5 shrink-0 text-gold-600" />
                <span>{b(court.onlinePlatform)}</span>
              </div>
              <div className="flex gap-2">
                <Hash size={15} className="mt-0.5 shrink-0 text-gold-600" />
                <span>
                  {t('gen.caseNoPrefix')}：（{new Date().getFullYear()}）{court.caseNoPrefix}民初____号
                </span>
              </div>
            </dl>
          </section>
        )}
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        {spec ? (
          <div className="overflow-hidden rounded-2xl border hairline bg-white shadow-card">
            <div className="bg-ink-900 p-5 text-white">
              <div className="eyebrow-light mb-1 flex items-center gap-2">
                <FileText size={12} />
                {t('gen.specTitle')}
              </div>
              <div className="text-[16px] font-semibold">{b(spec.name)}</div>
              <div className="mt-1 text-[12px] text-ink-300">
                {t('gen.specBasedOn')}：{b(spec.basedOn)}
              </div>
              <div className="mt-1 text-[11.5px] text-warning-500">{t('gen.specCaveat')}</div>
            </div>
            <dl className="divide-y hairline text-[13px]">
              {[
                [t('gen.paper'), b(spec.paper)],
                [t('gen.titleFont'), b(spec.titleFont)],
                [t('gen.bodyFont'), b(spec.bodyFont)],
                [t('gen.margins'), b(spec.margins)],
                [t('gen.lineSpacing'), b(spec.lineSpacing)],
                [t('gen.copies'), b(spec.copies)],
                [t('gen.signature'), b(spec.signature)],
                [t('gen.onlinePlatform'), b(spec.onlinePlatform)],
                [t('gen.feePayment'), b(spec.feePayment)],
                [
                  t('gen.serviceAddressForm'),
                  spec.serviceAddressForm ? t('gen.requiredDoc') : t('gen.notRequiredDoc'),
                ],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[96px_1fr] gap-3 px-5 py-2.5">
                  <dt className="text-ink-400">{k}</dt>
                  <dd className="text-ink-800">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t hairline p-5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                {t('gen.materials')}
              </div>
              <ul className="mt-2 space-y-1.5 text-[13px]">
                {spec.materials.map((m, i) => (
                  <li key={i} className="flex gap-2">
                    <Check size={14} className="mt-0.5 shrink-0 text-success-500" />
                    {b(m)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t hairline bg-paper-50 p-5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-warning-500">
                <AlertTriangle size={12} />
                {t('gen.notes')}
              </div>
              <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-ink-600">
                {spec.notes.map((n, i) => (
                  <li key={i}>· {b(n)}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed hairline p-8 text-center text-sm text-ink-400">
            {t('gen.specTitle')}
          </div>
        )}
      </aside>
    </div>
  )
}
