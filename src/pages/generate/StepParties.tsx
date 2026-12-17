import { clsx } from 'clsx'
import { Plus, Trash2, User, Building2, Wand2 } from 'lucide-react'
import { useT } from '../../i18n'
import { idInfo } from '../../lib/calc'
import { demoMode } from '../../lib/demo'
import { newParty, uid } from '../../store'
import { Button, Field, Input, Select, Callout } from '../../components/ui'
import type { Draft, Party, PartyRole } from '../../types'

const demo: Record<PartyRole, Party[]> = {
  plaintiff: [
    {
      id: '',
      role: 'plaintiff',
      kind: 'natural',
      name: '王建国',
      gender: '男',
      birthDate: '1978-06-15',
      ethnicity: '汉族',
      idNumber: '110105197806151234',
      address: '北京市朝阳区建国路 88 号院 3 号楼 1201 室',
      phone: '138 0101 2345',
    },
  ],
  defendant: [
    {
      id: '',
      role: 'defendant',
      kind: 'natural',
      name: '李明',
      gender: '男',
      birthDate: '1985-11-02',
      ethnicity: '汉族',
      idNumber: '110108198511025678',
      address: '北京市朝阳区望京西园四区 415 号楼 2 单元 801 室',
      phone: '139 0100 8765',
    },
  ],
  third: [],
}

export function PartyCard({
  p,
  onChange,
  onRemove,
  canRemove,
}: {
  p: Party
  onChange: (p: Party) => void
  onRemove: () => void
  canRemove: boolean
}) {
  const { t } = useT()
  const set = (k: keyof Party, v: string) => onChange({ ...p, [k]: v })
  return (
    <div className="card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex rounded-xl bg-paper-200 p-1">
          {(['natural', 'legal'] as const).map((k) => (
            <button
              key={k}
              onClick={() => onChange({ ...p, kind: k })}
              className={clsx(
                'flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium transition',
                p.kind === k ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500',
              )}
            >
              {k === 'natural' ? <User size={13} /> : <Building2 size={13} />}
              {t(k === 'natural' ? 'gen.natural' : 'gen.legal')}
            </button>
          ))}
        </div>
        {canRemove && (
          <button
            onClick={onRemove}
            className="rounded-lg p-2 text-ink-400 hover:bg-seal-500/10 hover:text-seal-500"
            aria-label="remove"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
      {p.kind === 'natural' ? (
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label={t('gen.fullName')} required>
            <Input value={p.name} onChange={(e) => set('name', e.target.value)} placeholder="张三" />
          </Field>
          <div className="grid grid-cols-2 gap-3.5">
            <Field label={t('gen.gender')}>
              <Select
                value={p.gender ?? ''}
                onChange={(e) => onChange({ ...p, gender: (e.target.value || undefined) as Party['gender'] })}
              >
                <option value="">—</option>
                <option value="男">{t('gen.male')}</option>
                <option value="女">{t('gen.female')}</option>
              </Select>
            </Field>
            <Field label={t('gen.ethnicity')}>
              <Input
                value={p.ethnicity ?? ''}
                onChange={(e) => set('ethnicity', e.target.value)}
                placeholder="汉族"
              />
            </Field>
          </div>
          <Field label={t('gen.birthDate')}>
            <Input type="date" value={p.birthDate ?? ''} onChange={(e) => set('birthDate', e.target.value)} />
          </Field>
          <Field label={t('gen.idNumber')}>
            <Input
              value={p.idNumber ?? ''}
              onChange={(e) => {
                const v = e.target.value
                const info = idInfo(v)
                onChange({
                  ...p,
                  idNumber: v,
                  gender: p.gender ?? info.gender,
                  birthDate: p.birthDate || info.birthDate,
                })
              }}
              placeholder="110105XXXXXXXXXXXX"
              inputMode="numeric"
            />
          </Field>
          <Field label={t('gen.address')} required className="sm:col-span-2">
            <Input
              value={p.address}
              onChange={(e) => set('address', e.target.value)}
              placeholder="北京市朝阳区……"
            />
          </Field>
          <Field label={t('gen.serviceAddress')} className="sm:col-span-2">
            <Input
              value={p.serviceAddress ?? ''}
              onChange={(e) => set('serviceAddress', e.target.value)}
              placeholder="与住所地不同时填写"
            />
          </Field>
          <Field label={t('gen.phone')}>
            <Input
              value={p.phone ?? ''}
              onChange={(e) => set('phone', e.target.value)}
              placeholder="138 0000 0000"
              inputMode="tel"
            />
          </Field>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label={t('gen.orgName')} required className="sm:col-span-2">
            <Input
              value={p.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="某某科技有限公司"
            />
          </Field>
          <Field label={t('gen.address')} required className="sm:col-span-2">
            <Input value={p.address} onChange={(e) => set('address', e.target.value)} placeholder="住所地" />
          </Field>
          <Field label={t('gen.serviceAddress')} className="sm:col-span-2">
            <Input
              value={p.serviceAddress ?? ''}
              onChange={(e) => set('serviceAddress', e.target.value)}
              placeholder="与住所地不同时填写"
            />
          </Field>
          <Field label={t('gen.creditCode')}>
            <Input
              value={p.creditCode ?? ''}
              onChange={(e) => set('creditCode', e.target.value)}
              placeholder="91110000XXXXXXXXXX"
            />
          </Field>
          <Field label={t('gen.phone')}>
            <Input value={p.phone ?? ''} onChange={(e) => set('phone', e.target.value)} />
          </Field>
          <Field label={t('gen.legalRep')}>
            <Input value={p.legalRep ?? ''} onChange={(e) => set('legalRep', e.target.value)} />
          </Field>
          <Field label={t('gen.position')}>
            <Input
              value={p.position ?? ''}
              onChange={(e) => set('position', e.target.value)}
              placeholder="执行董事 / 总经理"
            />
          </Field>
        </div>
      )}
    </div>
  )
}

export function StepParties({ draft, patch }: { draft: Draft; patch: (p: Partial<Draft>) => void }) {
  const { t } = useT()
  const groups: { role: PartyRole; label: string; add: string }[] = [
    { role: 'plaintiff', label: t('gen.plaintiff'), add: t('gen.addPlaintiff') },
    { role: 'defendant', label: t('gen.defendant'), add: t('gen.addDefendant') },
    { role: 'third', label: t('gen.third'), add: t('gen.addThird') },
  ]
  const setParties = (parties: Party[]) => patch({ parties })
  const fillDemo = () => setParties([...demo.plaintiff, ...demo.defendant].map((p) => ({ ...p, id: uid() })))

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="space-y-8">
        {demoMode && (
          <div className="lg:hidden">
            <Button variant="ai" className="w-full" onClick={fillDemo}>
              <Wand2 size={15} />
              {t('gen.fillDemo')}
            </Button>
          </div>
        )}
        {groups.map((g) => {
          const list = draft.parties.filter((p) => p.role === g.role)
          return (
            <section key={g.role}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <span className="h-5 w-1 rounded-full bg-gold-500" />
                  {g.label}
                  {list.length > 1 && (
                    <span className="text-sm font-normal text-ink-400">× {list.length}</span>
                  )}
                </h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setParties([...draft.parties, newParty(g.role)])}
                >
                  <Plus size={14} />
                  {g.add}
                </Button>
              </div>
              <div className="space-y-4">
                {list.map((p) => (
                  <PartyCard
                    key={p.id}
                    p={p}
                    canRemove={g.role === 'third' || list.length > 1}
                    onChange={(np) => setParties(draft.parties.map((x) => (x.id === np.id ? np : x)))}
                    onRemove={() => setParties(draft.parties.filter((x) => x.id !== p.id))}
                  />
                ))}
                {!list.length && (
                  <div className="rounded-2xl border border-dashed hairline p-5 text-center text-[13px] text-ink-400">
                    {t('common.optional')}
                  </div>
                )}
              </div>
            </section>
          )
        })}
        <div className="lg:hidden">
          <Callout tone="info" title={t('common.tip')}>
            {t('gen.partyHint')}
          </Callout>
        </div>
      </div>
      <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block lg:self-start">
        <Callout tone="info" title={t('common.tip')}>
          {t('gen.partyHint')}
        </Callout>
        {demoMode && (
          <Button variant="ai" className="w-full" onClick={fillDemo}>
            <Wand2 size={15} />
            {t('gen.fillDemo')}
          </Button>
        )}
      </aside>
    </div>
  )
}
