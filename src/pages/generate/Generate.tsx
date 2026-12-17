import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { clsx } from 'clsx'
import { ArrowLeft, ArrowRight, Check, RotateCcw, Save } from 'lucide-react'
import { useT } from '../../i18n'
import { useAppStore } from '../../store'
import { useDraftStore, useWorkspace } from '../../workspace/context'
import NotFound from '../NotFound'
import { caseTypes } from '../../data/caseTypes'
import { Button } from '../../components/ui'
import { autoTitle } from '../../lib/compose'
import { courtById } from '../../lib/jurisdiction'
import type { Draft } from '../../types'
import { StepType } from './StepType'
import { StepParties } from './StepParties'
import { StepCourt } from './StepCourt'
import { StepCase } from './StepCase'
import { StepPreview } from './StepPreview'

/** Resolve a deep link once. A missing id must never create a replacement document. */
export default function Generate() {
  const { t, b } = useT()
  const { flush } = useWorkspace()
  const [saving, setSaving] = useState(false)
  const nav = useNavigate()
  const { id } = useParams()
  const [params] = useSearchParams()
  const drafts = useDraftStore((s) => s.drafts)
  const create = useDraftStore((s) => s.create)
  const update = useDraftStore((s) => s.update)
  const toast = useAppStore((s) => s.toast)
  const [error, setError] = useState<string | null>(null)
  const creating = useRef(false)

  useEffect(() => {
    if (!id && !creating.current) {
      creating.current = true
      const type = caseTypes.find((c) => c.id === params.get('type'))?.id ?? ''
      const courtParam = params.get('court')
      const empty =
        !type && !params.get('court')
          ? drafts.find((x) => !x.caseTypeId && x.parties.every((p) => !p.name) && !x.courtId)
          : undefined
      if (empty) {
        nav(`/generate/${empty.id}`, { replace: true })
        return
      }
      const d = create(type)
      if (type) {
        const ct = caseTypes.find((c) => c.id === type)
        if (ct)
          update(d.id, { claims: ct.defaultClaims.map((c) => c.zh), statuteIds: ct.statuteIds, step: 1 })
      }
      if (courtParam) {
        const court = courtById(courtParam)
        if (court)
          update(d.id, {
            region: { province: court.province, city: court.city, district: court.district ?? '' },
            courtId: court.id,
          })
      }
      nav(`/generate/${d.id}`, { replace: true })
    }
  }, [id, params, create, update, nav, drafts])

  const draft = useMemo(() => drafts.find((d) => d.id === id), [drafts, id])
  const caseType = useMemo(() => caseTypes.find((c) => c.id === draft?.caseTypeId), [draft?.caseTypeId])
  if (!draft && id) return <NotFound />
  if (!draft) return <div className="container-x py-24 text-center text-ink-400">{t('common.loading')}</div>

  const step = draft.step
  const patch = (p: Partial<Draft>) => update(draft.id, p)
  const steps = t('gen.steps')
  const titles = t('gen.stepTitles')

  const validate = (): string | null => {
    if (step === 0 && !draft.caseTypeId) return t('gen.validation.needType')
    if (step === 1) {
      const ps = draft.parties.filter((p) => p.role === 'plaintiff'),
        ds = draft.parties.filter((p) => p.role === 'defendant')
      if (!ps.length || !ds.length) return t('gen.validation.needParties')
      if ([...ps, ...ds].some((p) => !p.name.trim())) return t('gen.validation.needName')
      if ([...ps, ...ds].some((p) => !p.address.trim())) return t('gen.validation.needAddress')
    }
    if (step === 2 && !draft.courtId) return t('gen.validation.needCourt')
    if (step === 3) {
      if (
        !Number.isFinite(draft.amount) ||
        draft.amount < 0 ||
        (caseType?.requiredFields.includes('amount') && !draft.amount)
      )
        return b({ zh: '请填写有效的诉讼金额。', en: 'Enter a valid claim amount.' })
      if (!draft.claims.some((c) => c.trim()))
        return b({ zh: '请至少填写一项诉讼请求。', en: 'Enter at least one claim.' })
    }
    return null
  }
  /** Save explicitly before leaving the last step, even inside the debounce window. */
  const save = async (leave = false) => {
    if (saving) return
    setSaving(true)
    if (!draft.title.trim()) patch({ title: autoTitle(draft, caseType) })
    const ok = await flush()
    setSaving(false)
    if (!ok) {
      toast(
        b({ zh: '保存失败，请在页面顶部重试。', en: 'Save failed. Retry at the top of the page.' }),
        'error',
      )
      return
    }
    toast(t('gen.draftSaved'))
    if (leave) nav('/dashboard')
  }
  const next = () => {
    const err = validate()
    if (err) {
      setError(err)
      toast(err, 'error')
      return
    }
    setError(null)
    const p: Partial<Draft> = { step: Math.min(4, step + 1) }
    if (step === 3 && !draft.title) p.title = autoTitle(draft, caseType)
    if (step === 3) p.status = draft.status === 'draft' ? 'ready' : draft.status
    patch(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const back = () => {
    setError(null)
    patch({ step: Math.max(0, step - 1) })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const goto = (i: number) => {
    if (i === step + 1) {
      next()
      return
    }
    if (i < step) {
      patch({ step: i })
      window.scrollTo({ top: 0 })
    }
  }

  return (
    <div className="pb-[calc(9rem+env(safe-area-inset-bottom))] lg:pb-28">
      <div className="border-b hairline bg-paper-50">
        <div className="container-x py-5 sm:py-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow mb-1.5">{t('gen.title')}</p>
              <h1 className="text-2xl font-semibold sm:text-3xl">{titles[step]}</h1>
            </div>
            <div className="flex items-center gap-2 text-[12.5px] text-ink-400">
              <span>
                {t('common.step', { n: step + 1 })} {t('common.of', { n: 5 })}
              </span>
              {caseType && (
                <span className="rounded-full bg-ink-900/6 px-2.5 py-1 font-medium text-ink-700">
                  {caseType.cause.zh}
                </span>
              )}
            </div>
          </div>
          <ol className="mt-5 flex items-center gap-2 overflow-x-auto scrollbar-none">
            {steps.map((s, i) => (
              <li key={s} className="flex shrink-0 items-center gap-2">
                <button
                  onClick={() => goto(i)}
                  className={clsx(
                    'flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-[12.5px] font-medium transition',
                    i === step
                      ? 'bg-ink-900 text-white'
                      : i < step
                        ? 'bg-gold-500/15 text-gold-700'
                        : 'text-ink-400',
                  )}
                >
                  <span
                    className={clsx(
                      'flex h-6 w-6 items-center justify-center rounded-full text-[11px]',
                      i === step
                        ? 'bg-gold-500 text-ink-950'
                        : i < step
                          ? 'bg-gold-500 text-ink-950'
                          : 'bg-ink-900/8',
                    )}
                  >
                    {i < step ? <Check size={12} /> : i + 1}
                  </span>
                  {s}
                </button>
                {i < steps.length - 1 && (
                  <span className={clsx('h-px w-5 sm:w-8', i < step ? 'bg-gold-500' : 'bg-ink-200')} />
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="container-x py-6 sm:py-10">
        {error && (
          <div className="mb-5 rounded-xl border border-seal-500/30 bg-seal-500/8 px-4 py-3 text-[13.5px] text-seal-600">
            {error}
          </div>
        )}
        {step === 0 && <StepType draft={draft} patch={patch} />}
        {step === 1 && <StepParties draft={draft} patch={patch} />}
        {step === 2 && <StepCourt draft={draft} patch={patch} caseType={caseType} />}
        {step === 3 && <StepCase draft={draft} patch={patch} caseType={caseType} />}
        {step === 4 && <StepPreview draft={draft} patch={patch} caseType={caseType} />}
      </div>

      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t hairline bg-paper-50/95 backdrop-blur-xl lg:bottom-0 print:hidden">
        <div className="container-x flex items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={back} disabled={step === 0}>
              <ArrowLeft size={16} />
              {t('common.back')}
            </Button>
            <span className="hidden sm:contents">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  patch({ step: 0 })
                  window.scrollTo({ top: 0 })
                }}
              >
                <RotateCcw size={14} />
                {t('gen.restart')}
              </Button>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="contents">
              <Button
                variant="outline"
                size="sm"
                aria-label={t('gen.saveDraft')}
                onClick={() => save()}
                disabled={saving}
              >
                <Save size={15} />
                <span className="hidden sm:inline">{t('gen.saveDraft')}</span>
              </Button>
            </span>
            {step < 4 ? (
              <Button variant="primary" onClick={next}>
                {t('common.next')}
                <ArrowRight size={16} />
              </Button>
            ) : (
              <Button variant="gold" onClick={() => save(true)} disabled={saving}>
                <Check size={16} />
                {t('common.done')}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
