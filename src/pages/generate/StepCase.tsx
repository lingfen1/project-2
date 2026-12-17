import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Trash2, Sparkles, ListPlus, X, Search, RotateCcw } from 'lucide-react'
import { useT } from '../../i18n'
import { uid } from '../../store'
import { statutes } from '../../data/statutes'
import { Button, Field, Input, Textarea, Badge } from '../../components/ui'
import { generateFacts } from '../../lib/compose'
import { courtById } from '../../lib/jurisdiction'
import { acceptanceFee, fmtMoney } from '../../lib/calc'
import type { CaseType, Draft } from '../../types'

function SectionTitle({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <span className="h-5 w-1 rounded-full bg-gold-500" />
          {title}
        </h2>
        {hint && <p className="mt-1 text-[12.5px] text-ink-400">{hint}</p>}
      </div>
      {action}
    </div>
  )
}

export function StepCase({
  draft,
  patch,
  caseType,
}: {
  draft: Draft
  patch: (p: Partial<Draft>) => void
  caseType?: CaseType
}) {
  const { t, b, art } = useT()
  const [generating, setGenerating] = useState(false)
  const [typed, setTyped] = useState<string | null>(null)
  const [statuteQ, setStatuteQ] = useState('')
  const timer = useRef<number | null>(null)
  // Commit the complete text once. The visual typing effect can be cancelled safely.
  useEffect(
    () => () => {
      if (timer.current) window.clearInterval(timer.current)
    },
    [],
  )
  const court = courtById(draft.courtId)
  const fee = acceptanceFee(draft.amount)
  const selectedStatutes = draft.statuteIds
    .map((id) => statutes.find((s) => s.id === id))
    .filter(Boolean) as typeof statutes
  const statuteResults = useMemo(
    () =>
      statuteQ
        ? statutes
            .filter(
              (s) =>
                !draft.statuteIds.includes(s.id) &&
                [s.lawShort.zh, s.lawShort.en, s.article, s.title.zh, s.title.en, String(s.articleNo)].some(
                  (x) => x.toLowerCase().includes(statuteQ.toLowerCase()),
                ),
            )
            .slice(0, 8)
        : [],
    [statuteQ, draft.statuteIds],
  )

  const runAI = () => {
    if (draft.facts.trim() && !window.confirm(t('gen.confirmOverwriteFacts'))) return
    const full = generateFacts(draft, caseType, court)
    patch({ facts: full })
    setGenerating(true)
    const started = Date.now()
    if (timer.current) window.clearInterval(timer.current)
    setTyped('')
    timer.current = window.setInterval(() => {
      const i = Math.floor((Date.now() - started) * 0.35)
      setTyped(full.slice(0, i))
      if (i >= full.length) {
        window.clearInterval(timer.current!)
        setTyped(null)
        setGenerating(false)
      }
    }, 24)
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="space-y-10">
        <section>
          <SectionTitle title={t('gen.amount')} hint={t('gen.amountHint')} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('gen.amount')} required={caseType?.requiredFields.includes('amount')}>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-400">¥</span>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  className="pl-8"
                  value={draft.amount || ''}
                  onChange={(e) => patch({ amount: Number(e.target.value) })}
                  placeholder="300000"
                />
              </div>
            </Field>
            <div className="rounded-xl bg-paper-200 px-4 py-3 text-[13px]">
              <div className="text-ink-400">{t('gen.feeEstimate')}</div>
              <div className="mt-0.5 text-lg font-semibold text-ink-900">¥{fmtMoney(fee.total)}</div>
            </div>
          </div>
        </section>

        <section>
          <SectionTitle
            title={t('gen.claims')}
            hint={t('gen.claimsHint')}
            action={
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => patch({ claims: caseType?.defaultClaims.map((c) => c.zh) ?? [] })}
                >
                  <RotateCcw size={13} />
                  {t('common.reset')}
                </Button>
                <Button size="sm" variant="outline" onClick={() => patch({ claims: [...draft.claims, ''] })}>
                  <Plus size={14} />
                  {t('gen.addClaim')}
                </Button>
              </div>
            }
          />
          <div className="space-y-2.5">
            {draft.claims.map((c, i) => (
              <div key={i} className="flex gap-2">
                <span className="mt-3 w-5 shrink-0 text-right text-[13px] font-semibold text-ink-400">
                  {i + 1}.
                </span>
                <Textarea
                  className="min-h-12"
                  rows={2}
                  value={c}
                  onChange={(e) =>
                    patch({ claims: draft.claims.map((x, j) => (j === i ? e.target.value : x)) })
                  }
                />
                <button
                  onClick={() => patch({ claims: draft.claims.filter((_, j) => j !== i) })}
                  className="mt-2 h-8 w-8 shrink-0 rounded-lg text-ink-300 hover:bg-seal-500/10 hover:text-seal-500"
                  aria-label="remove"
                >
                  <Trash2 size={15} className="mx-auto" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section>
          <SectionTitle
            title={t('gen.timeline')}
            hint={t('gen.timelineHint')}
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  patch({ timeline: [...draft.timeline, { id: uid(), date: '', title: '', detail: '' }] })
                }
              >
                <Plus size={14} />
                {t('gen.addEvent')}
              </Button>
            }
          />
          {caseType && (
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] text-ink-400">{t('gen.hints')}：</span>
              {caseType.timelineHints.map((h, i) => (
                <button
                  key={i}
                  onClick={() =>
                    patch({ timeline: [...draft.timeline, { id: uid(), date: '', title: h.zh, detail: '' }] })
                  }
                  className="rounded-full border hairline bg-white px-2.5 py-1 text-[12px] text-ink-600 hover:border-ink-900"
                >
                  + {b(h)}
                </button>
              ))}
            </div>
          )}
          <ol className="relative space-y-3 border-l-2 border-gold-500/40 pl-5">
            {draft.timeline.map((e, i) => (
              <li key={e.id} className="relative">
                <span className="absolute -left-[27px] top-4 flex h-4 w-4 items-center justify-center rounded-full border-2 border-gold-500 bg-white text-[9px] font-bold text-ink-700">
                  {i + 1}
                </span>
                <div className="card p-3.5 sm:p-4">
                  <div className="grid gap-2.5 sm:grid-cols-[150px_1fr_auto]">
                    <Input
                      type="date"
                      value={e.date}
                      onChange={(ev) =>
                        patch({
                          timeline: draft.timeline.map((x) =>
                            x.id === e.id ? { ...x, date: ev.target.value } : x,
                          ),
                        })
                      }
                    />
                    <Input
                      value={e.title}
                      placeholder={t('gen.eventTitle')}
                      onChange={(ev) =>
                        patch({
                          timeline: draft.timeline.map((x) =>
                            x.id === e.id ? { ...x, title: ev.target.value } : x,
                          ),
                        })
                      }
                    />
                    <button
                      onClick={() => patch({ timeline: draft.timeline.filter((x) => x.id !== e.id) })}
                      className="h-11 w-11 rounded-lg text-ink-300 hover:bg-seal-500/10 hover:text-seal-500"
                      aria-label="remove"
                    >
                      <Trash2 size={15} className="mx-auto" />
                    </button>
                  </div>
                  <Textarea
                    className="mt-2.5 min-h-16"
                    rows={2}
                    value={e.detail}
                    placeholder={t('gen.eventDetail')}
                    onChange={(ev) =>
                      patch({
                        timeline: draft.timeline.map((x) =>
                          x.id === e.id ? { ...x, detail: ev.target.value } : x,
                        ),
                      })
                    }
                  />
                </div>
              </li>
            ))}
            {!draft.timeline.length && (
              <li className="rounded-2xl border border-dashed hairline p-6 text-center text-[13px] text-ink-400">
                {t('gen.addEvent')}
              </li>
            )}
          </ol>
        </section>

        <section>
          <SectionTitle
            title={t('gen.facts')}
            hint={t('gen.factsHint')}
            action={
              <Button size="sm" variant="ai" onClick={runAI} disabled={generating}>
                <Sparkles size={14} />
                {generating ? t('gen.factsGenerating') : t('gen.factsGenerate')}
              </Button>
            }
          />
          <Textarea
            className="min-h-64 font-doc text-[15px] leading-[1.9]"
            value={typed ?? draft.facts}
            readOnly={generating}
            onChange={(e) => patch({ facts: e.target.value })}
            placeholder={t('gen.factsHint')}
          />
        </section>

        <section>
          <SectionTitle
            title={t('gen.evidence')}
            hint={t('gen.evidenceHint')}
            action={
              <div className="flex gap-2">
                {caseType && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      patch({
                        evidence: [
                          ...draft.evidence,
                          ...caseType.suggestedEvidence
                            .filter((s) => !draft.evidence.some((e) => e.name === s.zh))
                            .map((s) => ({ id: uid(), name: s.zh, source: '', purpose: '' })),
                        ],
                      })
                    }
                  >
                    <ListPlus size={14} />
                    {t('gen.useSuggested')}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    patch({ evidence: [...draft.evidence, { id: uid(), name: '', source: '', purpose: '' }] })
                  }
                >
                  <Plus size={14} />
                  {t('gen.addEvidence')}
                </Button>
              </div>
            }
          />
          <div className="space-y-2.5">
            {draft.evidence.map((e, i) => (
              <div
                key={e.id}
                className="card grid gap-2.5 p-3.5 sm:grid-cols-[auto_1fr_1fr_1.4fr_auto] sm:items-center"
              >
                <span className="text-[13px] font-semibold text-ink-400">{i + 1}.</span>
                <Input
                  value={e.name}
                  placeholder={t('gen.evName')}
                  onChange={(ev) =>
                    patch({
                      evidence: draft.evidence.map((x) =>
                        x.id === e.id ? { ...x, name: ev.target.value } : x,
                      ),
                    })
                  }
                />
                <Input
                  value={e.source}
                  placeholder={t('gen.evSource')}
                  onChange={(ev) =>
                    patch({
                      evidence: draft.evidence.map((x) =>
                        x.id === e.id ? { ...x, source: ev.target.value } : x,
                      ),
                    })
                  }
                />
                <Input
                  value={e.purpose}
                  placeholder={t('gen.evPurpose')}
                  onChange={(ev) =>
                    patch({
                      evidence: draft.evidence.map((x) =>
                        x.id === e.id ? { ...x, purpose: ev.target.value } : x,
                      ),
                    })
                  }
                />
                <button
                  onClick={() => patch({ evidence: draft.evidence.filter((x) => x.id !== e.id) })}
                  className="h-9 w-9 rounded-lg text-ink-300 hover:bg-seal-500/10 hover:text-seal-500"
                  aria-label="remove"
                >
                  <Trash2 size={15} className="mx-auto" />
                </button>
              </div>
            ))}
            {!draft.evidence.length && (
              <div className="rounded-2xl border border-dashed hairline p-6 text-center text-[13px] text-ink-400">
                {t('gen.addEvidence')}
              </div>
            )}
          </div>
        </section>

        <section>
          <SectionTitle title={t('gen.statutes')} hint={t('gen.statutesHint')} />
          <div className="flex flex-wrap gap-2">
            {selectedStatutes.map((s) => (
              <span
                key={s.id}
                className="inline-flex items-center gap-1.5 rounded-full border hairline bg-white py-1.5 pl-3 pr-1.5 text-[12.5px]"
              >
                <span className="font-medium">
                  《{b(s.lawShort)}》{art(s)}
                </span>
                <span className="hidden text-ink-400 sm:inline">· {b(s.title)}</span>
                <button
                  onClick={() => patch({ statuteIds: draft.statuteIds.filter((x) => x !== s.id) })}
                  className="rounded-full p-1 text-ink-300 hover:bg-seal-500/10 hover:text-seal-500"
                  aria-label="remove"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
          <div className="relative mt-3">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-300" />
            <Input
              className="pl-10"
              value={statuteQ}
              onChange={(e) => setStatuteQ(e.target.value)}
              placeholder={t('gen.searchStatute')}
            />
            {statuteResults.length > 0 && (
              <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border hairline bg-white shadow-lift">
                {statuteResults.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      patch({ statuteIds: [...draft.statuteIds, s.id] })
                      setStatuteQ('')
                    }}
                    className="flex w-full items-start gap-2 px-4 py-2.5 text-left text-[13px] hover:bg-paper-100"
                  >
                    <Badge tone="outline">{b(s.lawShort)}</Badge>
                    <span>
                      <b>{art(s)}</b> <span className="text-ink-500">{b(s.title)}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        {caseType && (
          <div className="card p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
              {b(caseType.cause)}
            </div>
            <div className="mt-3 text-[12.5px] text-ink-500">{t('gen.suggestedEvidence')}</div>
            <ul className="mt-2 space-y-1.5 text-[13px] text-ink-700">
              {caseType.suggestedEvidence.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-gold-600">•</span>
                  {b(s)}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="rounded-2xl border border-ai-500/25 bg-ai-500/5 p-5 text-[13px] leading-relaxed text-ink-700">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-ai-600">
            <Sparkles size={14} />
            {t('common.ai')}
          </div>
          {b({
            zh: '录入案件过程后点击“AI 生成事实与理由”，系统会按照示范文本的叙事结构串联时间线、填充当事人与金额，并补充法律论证段落。',
            en: 'After entering the timeline, click “Generate facts & reasons”. The engine narrates the events in the model-text structure, fills in parties and amounts, and appends the legal argument.',
          })}
        </div>
      </aside>
    </div>
  )
}
