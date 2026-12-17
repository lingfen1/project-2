import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { clsx } from 'clsx'
import { Check, X, FileDown, Printer, Copy, Scale, AlertTriangle, ArrowUpRight } from 'lucide-react'
import { useT } from '../../i18n'
import { useAppStore } from '../../store'
import { statutes } from '../../data/statutes'
import { lawCases } from '../../data/cases'
import { Button, Field, Input, Badge } from '../../components/ui'
import { composeDocument, docToText, autoTitle } from '../../lib/compose'
import { courtById, specForCourt } from '../../lib/jurisdiction'
import { acceptanceFee, claimTextHasAmount, fmtMoney, verifyClaim } from '../../lib/calc'
import { demoMode } from '../../lib/demo'
import { DocPreview } from './DocPreview'
import type { CaseType, Draft } from '../../types'

export function StepPreview({
  draft,
  patch,
  caseType,
}: {
  draft: Draft
  patch: (p: Partial<Draft>) => void
  caseType?: CaseType
}) {
  const { t, b } = useT()
  const toast = useAppStore((s) => s.toast)
  const [busy, setBusy] = useState(false)
  const court = courtById(draft.courtId)
  const spec = specForCourt(court)
  const selected = useMemo(
    () => draft.statuteIds.map((id) => statutes.find((s) => s.id === id)).filter(Boolean) as typeof statutes,
    [draft.statuteIds],
  )
  const doc = composeDocument(draft, caseType, court, selected)
  const fee = acceptanceFee(draft.amount)
  const related = demoMode ? lawCases.filter((c) => c.caseTypeId === draft.caseTypeId).slice(0, 3) : []
  const checks: [string, boolean][] = [
    [
      t('gen.complianceItems.parties'),
      draft.parties.filter((p) => p.role !== 'third').every((p) => p.name && p.address),
    ],
    [t('gen.complianceItems.court'), !!court],
    [t('gen.complianceItems.claims'), doc.claims.length > 0],
    [t('gen.complianceItems.timeline'), draft.timeline.length >= 2],
    [t('gen.complianceItems.facts'), !!draft.facts],
    [t('gen.complianceItems.evidence'), draft.evidence.length > 0],
    [t('gen.complianceItems.statutes'), selected.length > 0],
    ...(draft.intake
      ? [
          [
            t('gen.complianceItems.amounts'),
            draft.intake.proposal.claims.every(
              (c) =>
                !verifyClaim(c).warning &&
                (c.amount == null || draft.claims.some((text) => claimTextHasAmount(text, c.amount!))),
            ),
          ] as [string, boolean],
        ]
      : []),
  ]
  const passed = checks.filter((c) => c[1]).length
  const filename = (draft.title || autoTitle(draft, caseType)) + '-民事起诉状'

  const onDocx = async () => {
    setBusy(true)
    try {
      const { exportDocx } = await import('../../lib/docx')
      await exportDocx(doc, filename)
      toast(t('gen.generated'))
    } catch {
      toast(b({ zh: '导出失败，请重试', en: 'Export failed. Please retry.' }), 'error')
    } finally {
      setBusy(false)
    }
  }
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(docToText(doc))
      toast(t('common.copied'))
    } catch {
      toast(b({ zh: '请允许浏览器写入剪贴板', en: 'Allow clipboard access to copy.' }), 'error')
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <Field label={t('common.name')} className="flex-1">
            <Input
              value={draft.title}
              placeholder={autoTitle(draft, caseType)}
              onChange={(e) => patch({ title: e.target.value })}
            />
          </Field>
          <div className="flex gap-2">
            <Button variant="gold" onClick={onDocx} disabled={busy}>
              <FileDown size={16} />
              {t('gen.exportDocx')}
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer size={16} />
              <span className="hidden sm:inline">{t('gen.exportPrint')}</span>
            </Button>
            <Button variant="outline" onClick={onCopy}>
              <Copy size={16} />
              <span className="hidden sm:inline">{t('gen.copyText')}</span>
            </Button>
          </div>
        </div>
        <div className="doc-frame overflow-x-auto rounded-2xl bg-paper-300/60 p-2 sm:p-8" id="print-root">
          <DocPreview doc={doc} />
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">{t('gen.complianceTitle')}</h3>
            <Badge tone={passed === checks.length ? 'success' : 'warning'}>
              {passed}/{checks.length}{' '}
              {passed === checks.length ? t('gen.compliancePass') : t('gen.complianceWarn')}
            </Badge>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-200">
            <div
              className="h-full rounded-full bg-gold-500 transition-all"
              style={{ width: `${(passed / checks.length) * 100}%` }}
            />
          </div>
          <ul className="mt-4 space-y-2 text-[13px]">
            {checks.map(([label, ok]) => (
              <li
                key={label}
                className={clsx('flex items-center gap-2', ok ? 'text-ink-700' : 'text-ink-400')}
              >
                {ok ? (
                  <Check size={15} className="text-success-500" />
                ) : (
                  <X size={15} className="text-seal-400" />
                )}
                {label}
              </li>
            ))}
          </ul>
        </div>

        {!!draft.intake?.warnings.length && (
          <div className="rounded-2xl border border-ai-500/25 bg-ai-500/5 p-5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ai-600">
              <AlertTriangle size={13} />
              {t('intake.warnings')}
            </div>
            <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-ink-700">
              {draft.intake.warnings.map((w, i) => (
                <li key={i}>· {w}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="card p-5">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
            <Scale size={13} />
            {t('gen.feeEstimate')}
          </div>
          <div className="mt-1 font-display text-3xl font-semibold">¥{fmtMoney(fee.total)}</div>
          <p className="mt-1 text-[12px] text-ink-400">{t('gen.feeNote')}</p>
          <Link
            to="/tools/fee"
            className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-gold-700"
          >
            {t('tools.fee')}
            <ArrowUpRight size={13} />
          </Link>
        </div>

        {spec && court && (
          <div className="rounded-2xl border border-warning-500/30 bg-warning-500/6 p-5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-warning-500">
              <AlertTriangle size={13} />
              {t('gen.regionalReminder')}
            </div>
            <div className="mt-2 text-[13.5px] font-semibold">{b(court.name)}</div>
            <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-ink-700">
              <li>· {b(spec.copies)}</li>
              <li>· {b(spec.bodyFont)}</li>
              <li>· {b(spec.signature)}</li>
              {spec.serviceAddressForm && (
                <li>
                  · {t('gen.serviceAddressForm')}：{t('gen.requiredDoc')}
                </li>
              )}
              <li>· {b(spec.onlinePlatform)}</li>
            </ul>
          </div>
        )}

        {related.length > 0 && (
          <div className="card p-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
              {t('gen.relatedCases')}
            </h3>
            <ul className="mt-3 divide-y hairline">
              {related.map((c) => (
                <li key={c.id} className="py-2.5">
                  <Link to={`/cases/${c.id}`} className="block text-[13.5px] font-medium hover:text-gold-700">
                    {b(c.title)}
                  </Link>
                  <div className="mt-0.5 text-[12px] text-ink-400">
                    {c.caseNo} · {t(`cases.outcomes.${c.outcome}`)}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  )
}
