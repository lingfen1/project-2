import { Link } from 'react-router'
import { ArrowRight, Copy, Trash2 } from 'lucide-react'
import { useT } from '../../i18n'
import { caseTypes } from '../../data/caseTypes'
import { draftProgress, autoTitle } from '../../lib/compose'
import { courtById } from '../../lib/jurisdiction'
import { fmtDate } from '../../lib/calc'
import type { Draft, DraftStatus } from '../../types'
import { Badge, Button, LinkButton } from '../ui'

const tones = { draft: 'neutral', ready: 'gold', filed: 'success', closed: 'outline' } as const
interface Props {
  draft: Draft
  copy: () => void
  remove: () => void
  onStatus: (status: DraftStatus) => void
}

/** The card reports intent to its parent. It never accesses another user's cache. */
export function DraftCard({ draft, copy, remove, onStatus }: Props) {
  const { t, b, lang } = useT()
  const type = caseTypes.find((c) => c.id === draft.caseTypeId)
  const court = courtById(draft.courtId)
  const pct = draftProgress(draft)
  const path = '/generate/' + draft.id
  const title = draft.title || autoTitle(draft, type)
  return (
    <article className="card p-4 sm:p-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={path} className="break-all font-semibold hover:text-gold-700">
              {title}
            </Link>
            <Badge tone={tones[draft.status]}>{t(`dashboard.status.${draft.status}`)}</Badge>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-ink-500">
            {type && <span>{b(type.cause)}</span>}
            {court && <span>{b(court.name)}</span>}
            <span>
              {t('dashboard.lastEdit')} {fmtDate(draft.updatedAt, lang)}
            </span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <progress
              value={pct}
              max={100}
              className="h-1.5 min-w-0 flex-1 accent-gold-600"
              aria-label={t('dashboard.progress')}
            />
            <span className="text-xs tabular-nums text-ink-500">{pct}%</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label={t('common.status') + ' · ' + title}
            value={draft.status}
            className="h-9 rounded-lg border hairline px-2 text-xs"
            onChange={(e) => onStatus(e.target.value as DraftStatus)}
          >
            {(['draft', 'ready', 'filed', 'closed'] as const).map((status) => (
              <option key={status} value={status}>
                {t(`dashboard.status.${status}`)}
              </option>
            ))}
          </select>
          <LinkButton to={path} size="sm">
            {t('dashboard.continueEdit')}
            <ArrowRight size={14} />
          </LinkButton>
          <Button size="sm" variant="ghost" onClick={copy} aria-label={t('dashboard.duplicate')}>
            <Copy size={15} />
          </Button>
          <Button size="sm" variant="ghost" onClick={remove} aria-label={t('common.delete')}>
            <Trash2 size={15} className="text-seal-500" />
          </Button>
        </div>
      </div>
    </article>
  )
}
