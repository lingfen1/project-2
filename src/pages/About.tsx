import { useState, type FormEvent } from 'react'
import { ShieldCheck, Scale, Lock, Smartphone, MapPin, Mail, Phone, Clock } from 'lucide-react'
import { useT } from '../i18n'
import { useAppStore } from '../store'
import { PageHeader, SectionHeading, Field, Input, Textarea, Button } from '../components/ui'

const values = [
  { icon: ShieldCheck, titleKey: 'about.v1', descKey: 'about.v1d' },
  { icon: Scale, titleKey: 'about.v2', descKey: 'about.v2d' },
  { icon: Lock, titleKey: 'about.v3', descKey: 'about.v3d' },
  { icon: Smartphone, titleKey: 'about.v4', descKey: 'about.v4d' },
] as const

const milestones = [
  { year: '2019', zh: '德润律师事务所成立', en: 'Derun Law Firm founded' },
  { year: '2022', zh: '诉讼文书模板库上线', en: 'Litigation document template library launched' },
  { year: '2023', zh: 'AI 起草引擎立项', en: 'AI drafting engine project initiated' },
  {
    year: '2024',
    zh: '接入最高法示范文本与 31 省格式规范',
    en: 'Integrated SPC model texts and formatting rules for all 31 provinces',
  },
  { year: '2025', zh: '德润智诉正式发布', en: 'Derun Legal AI officially launched' },
]

export default function About() {
  const { t, b } = useT()
  const toast = useAppStore((s) => s.toast)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    toast(b({ zh: '演示已完成，信息未发送。', en: 'Form preview complete. No message was sent.' }), 'info')
    setName('')
    setEmail('')
    setMessage('')
  }

  return (
    <div>
      <PageHeader eyebrow={t('nav.about')} title={t('about.title')} desc={t('about.subtitle')} />

      <section className="container-x py-16 sm:py-20">
        <SectionHeading align="left" title={t('about.mission')} />
        <p className="mt-6 max-w-3xl font-serif text-[22px] leading-relaxed text-ink-800 sm:text-[26px]">
          {t('about.missionText')}
        </p>
      </section>

      <section className="bg-paper-50 py-16 sm:py-20">
        <div className="container-x">
          <SectionHeading title={t('about.values')} />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v) => (
              <div key={v.titleKey} className="rounded-2xl border hairline bg-white p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-900 text-gold-400">
                  <v.icon size={20} />
                </div>
                <h3 className="mt-4 text-[16px] font-semibold">{t(v.titleKey)}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">{t(v.descKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-16 sm:py-20">
        <SectionHeading title={t('about.timeline')} />
        <div className="mx-auto mt-12 max-w-2xl">
          {milestones.map((m, i) => (
            <div key={m.year} className="relative flex gap-5 pb-9 last:pb-0">
              {i < milestones.length - 1 && (
                <span className="absolute left-[15px] top-8 bottom-0 w-px bg-paper-300" />
              )}
              <span className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-gold-500 bg-white font-display text-[11px] font-semibold text-ink-900">
                {m.year.slice(2)}
              </span>
              <p className="pt-1.5 text-[14.5px] font-medium text-ink-800">{b({ zh: m.zh, en: m.en })}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-paper-50 py-16 sm:py-20">
        <div className="container-x">
          <SectionHeading title={t('about.contact')} desc={t('about.contactDesc')} />
          <div className="mt-12 grid gap-5 lg:grid-cols-2">
            <div className="card space-y-5 p-6 sm:p-7">
              <div className="flex gap-3">
                <MapPin size={17} className="mt-0.5 shrink-0 text-gold-600" />
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-ink-400">
                    {t('about.addressLabel')}
                  </div>
                  <div className="mt-0.5 text-[14px] leading-relaxed">{t('about.address')}</div>
                </div>
              </div>
              <div className="flex gap-3">
                <Mail size={17} className="mt-0.5 shrink-0 text-gold-600" />
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-ink-400">
                    {t('about.emailLabel')}
                  </div>
                  <div className="mt-0.5 text-[14px]">contact@derun-legal.cn</div>
                </div>
              </div>
              <div className="flex gap-3">
                <Phone size={17} className="mt-0.5 shrink-0 text-gold-600" />
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-ink-400">
                    {t('about.phoneLabel')}
                  </div>
                  <div className="mt-0.5 text-[14px]">010-8588 6688</div>
                </div>
              </div>
              <div className="flex gap-3">
                <Clock size={17} className="mt-0.5 shrink-0 text-gold-600" />
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-ink-400">
                    {t('about.hoursLabel')}
                  </div>
                  <div className="mt-0.5 text-[14px]">{t('about.hours')}</div>
                </div>
              </div>
            </div>
            <form className="card space-y-4 p-6 sm:p-7" onSubmit={submit}>
              <p className="text-sm text-seal-600">
                {b({
                  zh: '表单演示，请勿输入真实联系方式。',
                  en: 'Form preview. Use fictional contact details.',
                })}
              </p>
              <Field label={t('about.yourName')} required>
                <Input required value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label={t('about.yourEmail')} required>
                <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Field label={t('about.message')} required>
                <Textarea required value={message} onChange={(e) => setMessage(e.target.value)} />
              </Field>
              <Button type="submit" className="w-full">
                {t('about.sendMessage')}
              </Button>
            </form>
          </div>
        </div>
      </section>

      <section className="container-x py-16 sm:py-20">
        <div className="grid gap-8 border-t hairline pt-10 text-[13px] text-ink-500 sm:grid-cols-3">
          <div>
            <h4 className="text-[13.5px] font-semibold text-ink-800">{t('footer.privacy')}</h4>
            <p className="mt-2 leading-relaxed">
              {b({
                zh: '云端账户将草稿保存在 Supabase，本机演示将草稿保存在此浏览器。上传合同会向起草服务发送文件及案情，启用模型时还会发送给 Anthropic。请使用虚构资料。',
                en: 'Drafts are saved in Supabase for cloud accounts and in this browser for the local preview. Contract uploads go to the drafting service and, in live mode, to Anthropic. Use fictional materials only.',
              })}
            </p>
          </div>
          <div>
            <h4 className="text-[13.5px] font-semibold text-ink-800">{t('footer.terms')}</h4>
            <p className="mt-2 leading-relaxed">
              {b({
                zh: '使用本平台即表示您同意仅将生成的文书用于合法用途，并自行核实内容的准确性。德润智诉保留随时更新服务条款的权利。',
                en: 'By using this platform you agree to use generated documents for lawful purposes and to verify their accuracy yourself. Derun Legal AI may update these terms at any time.',
              })}
            </p>
          </div>
          <div>
            <h4 className="text-[13.5px] font-semibold text-ink-800">{t('footer.disclaimer')}</h4>
            <p className="mt-2 leading-relaxed">{t('home.disclaimer')}</p>
          </div>
        </div>
      </section>
    </div>
  )
}
