import { useMemo, useState, type FormEvent } from 'react'
import { MapPin, Star } from 'lucide-react'
import { useT } from '../i18n'
import { useAppStore } from '../store'
import {
  PageHeader,
  Field,
  Input,
  Select,
  Textarea,
  Button,
  Badge,
  AIBadge,
  Pill,
  Modal,
} from '../components/ui'
import { lawyers } from '../data/lawyers'
import type { Lawyer } from '../types'

const caseTypeKeys = ['contract', 'lending', 'labor', 'family', 'tort', 'property'] as const

export default function Lawyers() {
  const { t, b } = useT()
  const toast = useAppStore((s) => s.toast)
  const [city, setCity] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [target, setTarget] = useState<Lawyer | 'general' | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [caseType, setCaseType] = useState<(typeof caseTypeKeys)[number]>(caseTypeKeys[0])
  const [message, setMessage] = useState('')

  const cities = useMemo(() => {
    const m = new Map<string, Lawyer['city']>()
    lawyers.forEach((l) => {
      if (!m.has(l.city.zh)) m.set(l.city.zh, l.city)
    })
    return Array.from(m.values())
  }, [])
  const specialties = useMemo(() => {
    const m = new Map<string, Lawyer['specialties'][number]>()
    lawyers.forEach((l) =>
      l.specialties.forEach((s) => {
        if (!m.has(s.zh)) m.set(s.zh, s)
      }),
    )
    return Array.from(m.values())
  }, [])
  const filtered = lawyers.filter(
    (l) => (!city || l.city.zh === city) && (!specialty || l.specialties.some((s) => s.zh === specialty)),
  )

  function closeModal() {
    setTarget(null)
    setName('')
    setPhone('')
    setCaseType(caseTypeKeys[0])
    setMessage('')
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    toast(
      b({ zh: '演示已完成，未向律师发出预约。', en: 'Form preview complete. No booking was made.' }),
      'info',
    )
    closeModal()
  }

  return (
    <div>
      <PageHeader eyebrow={t('nav.lawyers')} title={t('lawyers.title')} desc={t('lawyers.subtitle')} />
      <div className="container-x py-8 sm:py-12">
        <div className="card grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <AIBadge />
            <h2 className="mt-3 text-xl font-semibold sm:text-2xl">{t('lawyers.review')}</h2>
            <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-ink-500">
              {t('lawyers.reviewDesc')}
            </p>
          </div>
          <Button variant="gold" onClick={() => setTarget('general')}>
            {t('lawyers.review')}
          </Button>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-2">
          <Pill active={!city} onClick={() => setCity('')}>
            {t('common.all')}
          </Pill>
          {cities.map((c) => (
            <Pill key={c.zh} active={city === c.zh} onClick={() => setCity(c.zh)}>
              {b(c)}
            </Pill>
          ))}
          <div className="ml-auto w-full sm:w-56">
            <Select value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
              <option value="">{t('lawyers.specialties')}</option>
              {specialties.map((s) => (
                <option key={s.zh} value={s.zh}>
                  {b(s)}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((l) => (
            <div key={l.id} className="card p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink-900 font-serif text-[15px] font-bold text-gold-400">
                  {l.avatar}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-semibold">{b(l.name)}</div>
                  <div className="truncate text-[12.5px] text-ink-400">
                    {b(l.title)} · {b(l.firm)}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-[12.5px] text-ink-500">
                <MapPin size={13} />
                {b(l.city)}
              </div>
              <div className="mt-3 flex items-center gap-4 text-[12.5px] text-ink-600">
                <span>
                  {l.years} {t('lawyers.years')}
                </span>
                <span>
                  {l.cases} {t('lawyers.cases')}
                </span>
                <span className="flex items-center gap-1">
                  <Star size={13} className="fill-gold-500 text-gold-500" />
                  {l.rating}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {l.specialties.map((s) => (
                  <Badge key={s.zh} tone="outline">
                    {b(s)}
                  </Badge>
                ))}
              </div>
              <div className="mt-2 text-[12px] text-ink-400">{l.languages.join(' / ')}</div>
              <Button variant="outline" className="mt-4 w-full" onClick={() => setTarget(l)}>
                {t('lawyers.book')}
              </Button>
            </div>
          ))}
        </div>
      </div>

      <Modal
        open={target !== null}
        onClose={closeModal}
        title={target === 'general' ? t('lawyers.review') : target ? b(target.name) : ''}
      >
        <form className="space-y-4" onSubmit={submit}>
          <p className="text-sm text-seal-600">
            {b({
              zh: '演示表单，请勿输入真实联系方式。',
              en: 'Form preview. Use fictional contact details.',
            })}
          </p>
          <Field label={t('gen.fullName')} required>
            <Input required value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label={t('gen.phone')} required>
            <Input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Field label={t('tools.caseType')}>
            <Select
              value={caseType}
              onChange={(e) => setCaseType(e.target.value as (typeof caseTypeKeys)[number])}
            >
              {caseTypeKeys.map((k) => (
                <option key={k} value={k}>
                  {t(`gen.cat.${k}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t('about.message')}>
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} />
          </Field>
          <Button type="submit" className="w-full">
            {t('lawyers.book')}
          </Button>
        </form>
      </Modal>
    </div>
  )
}
