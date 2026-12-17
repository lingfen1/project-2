import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { clsx } from 'clsx'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  FileSearch,
  KeyRound,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react'
import { useT } from '../../i18n'
import { newParty, useAppStore } from '../../store'
import { useDraftStore } from '../../workspace/context'
import { useAuth } from '../../lib/auth'
import { authEnabled } from '../../lib/supabase'
import { AIBadge, Button, Callout, Field, FileDrop, Input, Select, Textarea } from '../../components/ui'
import { PartyCard } from './StepParties'
import {
  ACCEPT_ATTR,
  ApiError,
  MAX_FILES,
  deleteUploads,
  draftComplaint,
  extractContract,
  getConfig,
  mediaTypeOf,
  prepareFiles,
  type PreparedFile,
  type ServiceConfig,
  type Usage,
} from '../../lib/api'
import { applyProposal } from '../../lib/intake'
import { clauseRefs, type QuoteCheck, type QuoteStatus } from '../../lib/quotes'
import { partialStringArray } from '../../lib/stream'
import { DOCUMENT_KINDS, type ClauseRef, type ContractFacts, type DocumentKind } from '../../lib/schema'
import type { Party, PartyRole } from '../../types'

type Phase = 'idle' | 'preparing' | 'extracting' | 'review' | 'drafting'
const today = () => new Date().toISOString().slice(0, 10)

function Section({
  n,
  title,
  hint,
  children,
}: {
  n: number
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <section>
      <div className="mb-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink-900 text-[11px] font-bold text-gold-400">
            {n}
          </span>
          {title}
        </h2>
        {hint && <p className="mt-1 text-[12.5px] text-ink-400">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function QuoteBadge({ status }: { status: QuoteStatus }) {
  const { t } = useT()
  const label =
    status === 'verified'
      ? t('intake.quoteVerified')
      : status === 'edited'
        ? t('intake.quoteEdited')
        : status === 'noText'
          ? t('intake.quoteNoText')
          : t('intake.quoteUnverified')
  const tone =
    status === 'verified'
      ? 'bg-success-500/10 text-success-500'
      : status === 'edited'
        ? 'bg-paper-200 text-ink-500'
        : 'bg-warning-500/10 text-warning-500'
  const Icon = status === 'verified' ? Check : status === 'edited' ? Pencil : AlertTriangle
  return (
    <span
      className={clsx(
        'ml-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
        tone,
      )}
    >
      <Icon size={11} />
      {label}
    </span>
  )
}

function ClauseEditor({
  label,
  clause,
  check,
  onChange,
}: {
  label: string
  clause: ClauseRef | null
  check?: QuoteCheck
  onChange: (c: ClauseRef) => void
}) {
  const { t } = useT()
  if (!clause)
    return (
      <Field label={label}>
        <div className="rounded-xl bg-paper-200 px-4 py-3 text-[13px] text-ink-400">
          {t('intake.noValue')}
        </div>
      </Field>
    )
  const where = [
    clause.page != null ? t('intake.page', { n: clause.page }) : null,
    t('intake.file', { n: clause.fileIndex + 1 }),
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <Field
      label={label}
      hint={
        <>
          {t('intake.quote')} · {where}
          {check && <QuoteBadge status={check.status} />}
        </>
      }
    >
      <Textarea
        rows={3}
        className="font-doc text-[14px] leading-relaxed"
        value={clause.quote}
        onChange={(e) => onChange({ ...clause, quote: e.target.value })}
      />
    </Field>
  )
}

/** The facts paragraphs as the model writes them, read out of the partial JSON of the draft stream. */
function LiveFacts({ json }: { json: string }) {
  const { t } = useT()
  const { items, complete } = partialStringArray(json, 'factsParagraphs')
  if (!items.length) return null
  return (
    <div className="card p-4 sm:p-5">
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ai-600">
        {t('intake.liveFacts')}
      </div>
      <div className="font-doc space-y-3 text-[14px] leading-relaxed text-ink-800">
        {items.map((p, i) => (
          <p key={i}>
            {p}
            {!complete && i === items.length - 1 && (
              <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-ai-600 animate-pulse-soft" />
            )}
          </p>
        ))}
      </div>
    </div>
  )
}

function Progress({ label, eta, onCancel }: { label: string; eta: string; onCancel: () => void }) {
  const { t } = useT()
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-ai-500/25 bg-ai-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="flex gap-1.5">
          <span className="h-2 w-2 rounded-full bg-ai-600 animate-pulse-soft" />
          <span className="h-2 w-2 rounded-full bg-ai-600 animate-pulse-soft [animation-delay:.2s]" />
          <span className="h-2 w-2 rounded-full bg-ai-600 animate-pulse-soft [animation-delay:.4s]" />
        </span>
        <span>
          <span className="block text-[14px] font-semibold text-ink-800">{label}</span>
          <span className="block text-[12px] text-ink-400">{eta}</span>
        </span>
      </div>
      <Button variant="ghost" size="sm" onClick={onCancel}>
        <X size={14} />
        {t('intake.cancel')}
      </Button>
    </div>
  )
}

/** Extract, let the user review the result, then create one editable draft from a complete stream. */
export default function Intake() {
  const { t, b } = useT()
  const nav = useNavigate()
  const toast = useAppStore((s) => s.toast)
  const { user } = useAuth()
  const createDraft = useDraftStore((s) => s.create)
  const [config, setConfig] = useState<ServiceConfig | null | undefined>()
  const [files, setFiles] = useState<File[]>([])
  const [kinds, setKinds] = useState<Record<string, DocumentKind>>({})
  const [parties, setParties] = useState<Party[]>(() => [newParty('plaintiff'), newParty('defendant')])
  const [description, setDescription] = useState('')
  const [cutoffDate, setCutoffDate] = useState(today)
  const [accessCode, setAccessCode] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [facts, setFacts] = useState<ContractFacts | null>(null)
  const [extracted, setExtracted] = useState<ContractFacts | null>(null)
  const [checks, setChecks] = useState<QuoteCheck[]>([])
  const [liveJson, setLiveJson] = useState('')
  const [usage, setUsage] = useState<Usage | null>(null)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const uploadedRef = useRef<PreparedFile[]>([])
  const reviewRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    getConfig()
      .then(setConfig)
      .catch(() => setConfig(null))
  }, [])
  useEffect(() => () => abortRef.current?.abort(), [])

  const fileKey = (f: File) => `${f.name}-${f.size}`
  /** The user's type for each file; the first file defaults to the contract, the rest to other material. */
  const kindOf = (f: File, i: number): DocumentKind => kinds[fileKey(f)] ?? (i === 0 ? 'contract' : 'other')
  const fileKinds = () => files.map(kindOf)
  const busy = phase === 'preparing' || phase === 'extracting' || phase === 'drafting'
  const hasName = (role: PartyRole) => parties.some((p) => p.role === role && p.name.trim())
  const showAccessCode = config ? config.authMode === 'accessCode' : !authEnabled
  const needSignIn = authEnabled && !user

  const validate = (): string | null => {
    if (!files.length) return t('intake.needFiles')
    if (!hasName('plaintiff') || !hasName('defendant')) return t('intake.needParties')
    if (!description.trim()) return t('intake.needDescription')
    if (needSignIn) return t('auth.signInRequired')
    if (config?.authMode === 'accessCode' && config.accessCodeRequired && !accessCode.trim())
      return t('intake.needAccessCode')
    return null
  }
  const fail = (e: unknown) => {
    if (e instanceof DOMException && e.name === 'AbortError') return
    const msg =
      e instanceof ApiError
        ? e.detail
          ? `${e.message}：${e.detail}`
          : e.message
        : e instanceof Error
          ? e.message
          : String(e)
    setError(msg)
    toast(msg, 'error')
  }
  const setFact = (fn: (f: ContractFacts) => void) =>
    setFacts((f) => {
      if (!f) return f
      const next = structuredClone(f)
      fn(next)
      return next
    })
  /** The server's checks, with quotes the user has changed since extraction marked as edited. */
  const currentChecks = (): QuoteCheck[] => {
    if (!facts || !extracted) return checks
    const original = new Map(clauseRefs(extracted).map((r) => [r.path, r.clause.quote]))
    const current = new Map(clauseRefs(facts).map((r) => [r.path, r.clause.quote]))
    return checks.map((c) =>
      original.has(c.path) && current.get(c.path) !== original.get(c.path) ? { ...c, status: 'edited' } : c,
    )
  }
  const checkFor = (path: string) => currentChecks().find((c) => c.path === path)

  const runExtract = async () => {
    const err = validate()
    if (err) {
      setError(err)
      toast(err, 'error')
      return
    }
    setError(null)
    const ctrl = new AbortController()
    abortRef.current = ctrl
    try {
      setPhase('preparing')
      const cfg = config ?? (await getConfig())
      const prepared = await prepareFiles(files, fileKinds(), cfg, accessCode)
      uploadedRef.current = prepared
      setPhase('extracting')
      const res = await extractContract(prepared, description, accessCode, ctrl.signal)
      uploadedRef.current = []
      setFacts(res.facts)
      setExtracted(res.facts)
      setChecks(res.quoteChecks ?? [])
      if (ctrl.signal.aborted) return
      setUsage(res.usage)
      setPhase('review')
      requestAnimationFrame(() => reviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    } catch (e) {
      fail(e)
      setPhase(facts ? 'review' : 'idle')
      void deleteUploads(uploadedRef.current, accessCode)
      uploadedRef.current = []
    }
  }

  const runDraft = async () => {
    if (!facts) return
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setError(null)
    setPhase('drafting')
    setLiveJson('')
    try {
      const res = await draftComplaint(
        { facts, parties, description, cutoffDate },
        accessCode,
        ctrl.signal,
        setLiveJson,
      )
      if (ctrl.signal.aborted) return
      setUsage(res.usage)
      const patch = applyProposal(facts, res.proposal, {
        files: files.map((f, i) => ({
          name: f.name,
          size: f.size,
          mediaType: mediaTypeOf(f),
          kind: kindOf(f, i),
        })),
        description,
        cutoffDate,
        parties,
        model: res.usage.model,
        quoteChecks: currentChecks(),
      })
      const draft = createDraft(patch.caseTypeId, patch)
      toast(t('intake.done'))
      nav(`/generate/${draft.id}`)
    } catch (e) {
      fail(e)
      setPhase('review')
    } finally {
      setLiveJson('')
    }
  }
  const cancel = () => {
    abortRef.current?.abort()
    setPhase(facts ? 'review' : 'idle')
  }

  const groups: { role: PartyRole; label: string; add: string }[] = [
    { role: 'plaintiff', label: t('gen.plaintiff'), add: t('gen.addPlaintiff') },
    { role: 'defendant', label: t('gen.defendant'), add: t('gen.addDefendant') },
  ]
  const fileLimit = config?.blobUploads
    ? t('intake.fileLimitBlob')
    : t('intake.fileLimit', { mb: Math.round((config?.maxInlineFileBytes ?? 3 * 1024 * 1024) / 1024 / 1024) })
  const num = (v: number | null) => (v ?? '') as number | ''
  const parseNum = (v: string) => (v === '' ? null : Number(v))

  return (
    <div className="pb-16">
      <div className="border-b hairline bg-paper-50">
        <div className="container-x py-5 sm:py-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow mb-1.5">{t('intake.eyebrow')}</p>
              <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-3xl">
                {t('intake.title')}
                <AIBadge />
              </h1>
              <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-ink-500">
                {t('intake.subtitle')}
              </p>
            </div>
            <Link to="/generate" className="text-[13px] font-medium text-ink-500 hover:text-ink-900">
              {t('intake.manual')} →
            </Link>
          </div>
        </div>
      </div>

      <div className="container-x grid gap-8 py-6 sm:py-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-10">
          {config?.mockModel && (
            <Callout tone="warning">
              {b({
                zh: '模拟起草已开启。此模式返回固定样例，不分析您上传的合同。',
                en: 'Fixture mode returns a preset case. It does not analyze your contract.',
              })}
            </Callout>
          )}
          <Section n={1} title={t('intake.files')}>
            <FileDrop
              files={files}
              onChange={setFiles}
              accept={ACCEPT_ATTR}
              maxFiles={MAX_FILES}
              title={t('intake.dropTitle')}
              hint={`${t('intake.dropHint', { max: MAX_FILES })} ${fileLimit}`}
              disabled={busy}
              renderMeta={(f, i) => (
                <Select
                  aria-label={t('intake.kind')}
                  className="w-auto shrink-0 py-1 text-[12.5px]"
                  value={kindOf(f, i)}
                  disabled={busy}
                  onChange={(e) => setKinds({ ...kinds, [fileKey(f)]: e.target.value as DocumentKind })}
                >
                  {DOCUMENT_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {t(`intake.kinds.${k}`)}
                    </option>
                  ))}
                </Select>
              )}
            />
          </Section>

          <Section n={2} title={t('intake.parties')} hint={t('gen.partyHint')}>
            <div className="space-y-6">
              {groups.map((g) => {
                const list = parties.filter((p) => p.role === g.role)
                return (
                  <div key={g.role}>
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-[14px] font-semibold text-ink-700">
                        {g.label}
                        {list.length > 1 && (
                          <span className="ml-1 font-normal text-ink-400">× {list.length}</span>
                        )}
                      </h3>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => setParties([...parties, newParty(g.role)])}
                      >
                        <Plus size={14} />
                        {g.add}
                      </Button>
                    </div>
                    <div className="space-y-3">
                      {list.map((p) => (
                        <PartyCard
                          key={p.id}
                          p={p}
                          canRemove={list.length > 1}
                          onChange={(np) => setParties(parties.map((x) => (x.id === np.id ? np : x)))}
                          onRemove={() => setParties(parties.filter((x) => x.id !== p.id))}
                        />
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </Section>

          <Section n={3} title={t('intake.describe')} hint={t('intake.describeHint')}>
            <Textarea
              rows={6}
              className="min-h-40 text-[14px] leading-relaxed"
              value={description}
              placeholder={t('intake.describePlaceholder')}
              disabled={busy}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label={t('intake.cutoff')} hint={t('intake.cutoffHint')}>
                <Input
                  type="date"
                  value={cutoffDate}
                  disabled={busy}
                  onChange={(e) => setCutoffDate(e.target.value)}
                />
              </Field>
              {showAccessCode && (
                <Field
                  label={t('intake.accessCode')}
                  hint={t('intake.accessCodeHint')}
                  required={config?.accessCodeRequired}
                >
                  <div className="relative">
                    <KeyRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-300" />
                    <Input
                      className="pl-10"
                      type="password"
                      autoComplete="off"
                      value={accessCode}
                      disabled={busy}
                      onChange={(e) => setAccessCode(e.target.value)}
                    />
                  </div>
                </Field>
              )}
            </div>
            {config !== undefined && !config?.modelConfigured && (
              <div className="mt-3">
                <Callout tone="warning" title={t('common.warning')}>
                  {b({
                    zh: '当前未连接合同起草服务。仍可使用手动向导创建和导出文书。',
                    en: 'Contract drafting is offline. The manual wizard can still create and export documents.',
                  })}
                  <Link className="ml-2 underline" to="/generate">
                    {t('intake.manual')}
                  </Link>
                </Callout>
              </div>
            )}
            {needSignIn && (
              <div className="mt-3">
                <Callout tone="info" title={t('nav.login')}>
                  {t('auth.signInRequired')}{' '}
                  <Link to="/login" className="font-semibold text-gold-700 hover:underline">
                    {t('nav.login')} →
                  </Link>
                </Callout>
              </div>
            )}
            <div className="mt-5">
              {phase === 'preparing' || phase === 'extracting' ? (
                <Progress label={t('intake.extracting')} eta={t('intake.extractEta')} onCancel={cancel} />
              ) : (
                <Button
                  variant="ai"
                  size="lg"
                  disabled={busy || needSignIn || !config?.modelConfigured}
                  onClick={runExtract}
                >
                  <FileSearch size={17} />
                  {facts ? t('intake.reExtract') : t('intake.extract')}
                </Button>
              )}
            </div>
            {error && !busy && (
              <div className="mt-3">
                <Callout tone="warning" title={t('common.warning')}>
                  {error}
                </Callout>
              </div>
            )}
          </Section>

          {facts && (
            <div ref={reviewRef} className="scroll-mt-24">
              <Section n={4} title={t('intake.review')} hint={t('intake.reviewHint')}>
                <div className="card space-y-5 p-4 sm:p-5">
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <Field label={t('intake.fields.contractTitle')}>
                      <Input
                        value={facts.contractTitle ?? ''}
                        onChange={(e) =>
                          setFact((f) => {
                            f.contractTitle = e.target.value
                          })
                        }
                      />
                    </Field>
                    <Field label={t('intake.fields.signedOn')}>
                      <Input
                        type="date"
                        value={facts.signedOn ?? ''}
                        onChange={(e) =>
                          setFact((f) => {
                            f.signedOn = e.target.value
                          })
                        }
                      />
                    </Field>
                    <Field label={t('intake.fields.propertyAddress')} className="sm:col-span-2">
                      <Input
                        value={facts.property.address ?? ''}
                        onChange={(e) =>
                          setFact((f) => {
                            f.property.address = e.target.value
                          })
                        }
                      />
                    </Field>
                    <Field label={t('intake.fields.area')}>
                      <Input
                        value={facts.property.area ?? ''}
                        onChange={(e) =>
                          setFact((f) => {
                            f.property.area = e.target.value
                          })
                        }
                      />
                    </Field>
                    <Field label={t('intake.fields.certificateNo')}>
                      <Input
                        value={facts.property.certificateNo ?? ''}
                        onChange={(e) =>
                          setFact((f) => {
                            f.property.certificateNo = e.target.value
                          })
                        }
                      />
                    </Field>
                    <Field label={t('intake.fields.total')}>
                      <Input
                        type="number"
                        inputMode="decimal"
                        value={num(facts.price.total)}
                        onChange={(e) =>
                          setFact((f) => {
                            f.price.total = parseNum(e.target.value)
                          })
                        }
                      />
                    </Field>
                    <Field label={t('intake.fields.paidAmount')}>
                      <Input
                        type="number"
                        inputMode="decimal"
                        value={num(facts.price.paidAmount)}
                        onChange={(e) =>
                          setFact((f) => {
                            f.price.paidAmount = parseNum(e.target.value)
                          })
                        }
                      />
                    </Field>
                    <Field label={t('intake.fields.paymentTerms')} className="sm:col-span-2">
                      <Input
                        value={facts.price.paymentTerms ?? ''}
                        onChange={(e) =>
                          setFact((f) => {
                            f.price.paymentTerms = e.target.value
                          })
                        }
                      />
                    </Field>
                  </div>

                  <div className="grid gap-3.5 border-t hairline pt-5">
                    <ClauseEditor
                      label={t('intake.fields.delivery')}
                      clause={facts.delivery.clause}
                      check={checkFor('delivery')}
                      onChange={(c) =>
                        setFact((f) => {
                          f.delivery.clause = c
                        })
                      }
                    />
                    <ClauseEditor
                      label={t('intake.fields.transfer')}
                      clause={facts.transfer.clause}
                      check={checkFor('transfer')}
                      onChange={(c) =>
                        setFact((f) => {
                          f.transfer.clause = c
                        })
                      }
                    />
                    <ClauseEditor
                      label={t('intake.fields.penalty')}
                      clause={facts.penalty.clause}
                      check={checkFor('penalty')}
                      onChange={(c) =>
                        setFact((f) => {
                          f.penalty.clause = c
                        })
                      }
                    />
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <Field label={t('intake.fields.penaltyRate')}>
                        <div className="relative">
                          <Input
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            className="pr-8"
                            value={
                              facts.penalty.rate != null ? Math.round(facts.penalty.rate * 10000) / 100 : ''
                            }
                            onChange={(e) =>
                              setFact((f) => {
                                f.penalty.rate = e.target.value === '' ? null : Number(e.target.value) / 100
                              })
                            }
                          />
                          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-400">
                            %
                          </span>
                        </div>
                      </Field>
                      <Field label={t('intake.fields.trigger')}>
                        <Input
                          value={facts.penalty.trigger ?? ''}
                          onChange={(e) =>
                            setFact((f) => {
                              f.penalty.trigger = e.target.value
                            })
                          }
                        />
                      </Field>
                    </div>
                    <ClauseEditor
                      label={t('intake.fields.disputeResolution')}
                      clause={facts.disputeResolution.clause}
                      check={checkFor('disputeResolution')}
                      onChange={(c) =>
                        setFact((f) => {
                          f.disputeResolution.clause = c
                        })
                      }
                    />
                    <Field label={t('intake.fields.agreedCourt')}>
                      <Input
                        value={facts.disputeResolution.agreedCourt ?? ''}
                        onChange={(e) =>
                          setFact((f) => {
                            f.disputeResolution.agreedCourt = e.target.value
                          })
                        }
                      />
                    </Field>
                  </div>

                  <div className="border-t hairline pt-5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                      {t('intake.fields.contractParties')}
                    </div>
                    <ul className="mt-2 space-y-1.5 text-[13px]">
                      {facts.parties.map((p, i) => (
                        <li key={i} className="flex flex-wrap gap-x-2 text-ink-700">
                          <span className="font-medium">
                            {t(`intake.fields.${p.role}`)}
                            {p.label ? `（${p.label}）` : ''}：
                          </span>
                          <span>{p.name}</span>
                          {p.idNumber && <span className="text-ink-400">{p.idNumber}</span>}
                          {p.address && <span className="text-ink-400">{p.address}</span>}
                        </li>
                      ))}
                      {!facts.parties.length && <li className="text-ink-400">{t('intake.noValue')}</li>}
                    </ul>
                  </div>

                  {facts.documents.length > 0 && (
                    <div className="border-t hairline pt-5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                        {t('intake.documents')}
                      </div>
                      <ul className="mt-2 space-y-2 text-[13px]">
                        {facts.documents.map((d, i) => (
                          <li key={i} className="text-ink-700">
                            <div className="flex flex-wrap items-center gap-x-2">
                              <span className="rounded-md bg-paper-200 px-1.5 py-0.5 text-[11px] font-medium text-ink-600">
                                {t(`intake.kinds.${d.kind}`)}
                              </span>
                              <span className="font-medium">{d.title}</span>
                              <span className="text-ink-400">
                                {t('intake.file', { n: d.fileIndex + 1 })}
                                {d.date ? ` · ${d.date}` : ''}
                                {d.amount != null ? ` · ${d.amount.toLocaleString('zh-CN')} 元` : ''}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-500">{d.summary}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {facts.otherClauses.length > 0 && (
                    <div className="border-t hairline pt-5 space-y-3">
                      {facts.otherClauses.map((c, i) => (
                        <ClauseEditor
                          key={i}
                          label={c.title}
                          clause={c.clause}
                          check={checkFor(`otherClauses.${i}`)}
                          onChange={(cl) =>
                            setFact((f) => {
                              f.otherClauses[i].clause = cl
                            })
                          }
                        />
                      ))}
                    </div>
                  )}

                  <div
                    className={clsx(
                      'rounded-2xl p-4',
                      facts.uncertainties.length
                        ? 'border border-warning-500/30 bg-warning-500/6'
                        : 'bg-success-500/6',
                    )}
                  >
                    <div
                      className={clsx(
                        'flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider',
                        facts.uncertainties.length ? 'text-warning-500' : 'text-success-500',
                      )}
                    >
                      {facts.uncertainties.length ? <AlertTriangle size={13} /> : <Check size={13} />}
                      {t('intake.uncertainties')}
                    </div>
                    {facts.uncertainties.length ? (
                      <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-ink-700">
                        {facts.uncertainties.map((u, i) => (
                          <li key={i} className="flex gap-2">
                            <button
                              type="button"
                              aria-label="dismiss"
                              className="mt-0.5 text-ink-300 hover:text-seal-500"
                              onClick={() =>
                                setFact((f) => {
                                  f.uncertainties.splice(i, 1)
                                })
                              }
                            >
                              <X size={12} />
                            </button>
                            <span>{u}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-[12.5px] text-ink-500">{t('intake.noUncertainties')}</p>
                    )}
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  {phase === 'drafting' ? (
                    <>
                      <Progress label={t('intake.drafting')} eta={t('intake.draftEta')} onCancel={cancel} />
                      <LiveFacts json={liveJson} />
                    </>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      <Button variant="gold" size="lg" disabled={busy} onClick={runDraft}>
                        <Wand2 size={17} />
                        {t('intake.draft')}
                        <ArrowRight size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => {
                          setFacts(null)
                          setExtracted(null)
                          setChecks([])
                          setPhase('idle')
                        }}
                      >
                        <RotateCcw size={13} />
                        {t('common.reset')}
                      </Button>
                    </div>
                  )}
                  {usage && (
                    <p className="text-[12px] text-ink-400">
                      {t('intake.usage', {
                        in: usage.inputTokens + usage.cacheReadTokens + usage.cacheWriteTokens,
                        out: usage.outputTokens,
                      })}{' '}
                      · {usage.model}
                    </p>
                  )}
                </div>
              </Section>
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
              {t('intake.howTitle')}
            </div>
            <ol className="mt-3 space-y-2.5 text-[13px] text-ink-700">
              {[t('intake.how1'), t('intake.how2'), t('intake.how3'), t('intake.how4')].map((s, i) => (
                <li key={i} className="flex gap-2.5">
                  <span
                    className={clsx(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                      (i === 0 && !facts) ||
                        (i === 1 && !!facts && phase !== 'drafting') ||
                        (i === 2 && phase === 'drafting')
                        ? 'bg-gold-500 text-ink-950'
                        : 'bg-paper-200 text-ink-500',
                    )}
                  >
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-2xl border border-ai-500/25 bg-ai-500/5 p-5 text-[12.5px] leading-relaxed text-ink-700">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-ai-600">
              <Sparkles size={14} />
              {t('common.ai')}
            </div>
            {t('intake.privacy')}
          </div>
        </aside>
      </div>
    </div>
  )
}
