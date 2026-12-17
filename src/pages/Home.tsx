import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { clsx } from 'clsx'
import { CaseIcon } from '../components/CaseIcon'
import {
  ArrowRight,
  Sparkles,
  Check,
  ChevronDown,
  Scale,
  MapPin,
  FileCheck2,
  Clock3,
  ListChecks,
  BookOpenCheck,
  ShieldCheck,
  Bot,
  Landmark,
  Send,
  Upload,
} from 'lucide-react'
import { useT } from '../i18n'
import { LinkButton, SectionHeading, Badge, AIBadge, Card } from '../components/ui'
import { caseTypes } from '../data/caseTypes'
import { regionSpecs } from '../data/specs'
import { faqs, testimonials, pricingPlans } from '../data/site'
import { demoMode } from '../lib/demo'
import { regions } from '../data/regions'

const demoFacts =
  '2023年3月10日，被告因资金周转需要向原告借款，双方签订《借款协议》，约定借款人民币300,000元，借期一年，年利率6%。2023年3月12日，原告通过银行转账向被告支付借款并由被告出具收条。借款到期后，被告仅支付利息至2023年12月，本金分文未还。原告多次催告，被告承认欠款但以资金困难为由拖延。原告认为，原、被告之间的借贷关系合法有效，被告未按约定期限返还借款，已构成违约……'

function useTyping(text: string, speed = 28) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let i = 0
    const id = setInterval(() => {
      i += 1
      setN(i)
      if (i >= text.length) {
        clearInterval(id)
      }
    }, speed)
    return () => clearInterval(id)
  }, [text, speed])
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? text : text.slice(0, n)
}

function HeroDemo() {
  const { t } = useT()
  const typed = useTyping(demoFacts)
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-seal-500/15 via-gold-500/10 to-transparent blur-2xl" />
      <div className="relative card overflow-hidden border-ink-900/10 bg-white shadow-lift ring-1 ring-ink-900/5">
        <div className="flex items-center justify-between border-b hairline px-4 py-2.5 text-[11px] text-ink-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-seal-400" />
            <span className="h-2 w-2 rounded-full bg-gold-400" />
            <span className="h-2 w-2 rounded-full bg-success-500" />
          </span>
          <span className="font-medium">{t('home.demoTitle')} · 民事起诉状.docx</span>
          <AIBadge />
        </div>
        <div className="doc-page !max-w-none !p-6 !text-[12px] !leading-[1.9] !shadow-none sm:!p-8">
          <div className="doc-title !mb-3 !text-[20px]">民事起诉状</div>
          <p className="noindent">
            <b>原告：</b>
            王建国，男，1978年6月15日出生，汉族，住北京市朝阳区建国路88号院，联系电话138****2345。
          </p>
          <p className="noindent">
            <b>被告：</b>李明，男，1985年11月2日出生，汉族，住北京市朝阳区望京西园四区。
          </p>
          <div className="doc-h !text-[13px]">诉讼请求：</div>
          <p className="noindent">1. 判令被告偿还借款本金人民币300,000元（大写：叁拾万元整）；</p>
          <p className="noindent">2. 判令被告支付逾期利息（按一年期 LPR 计算）；</p>
          <p className="noindent">3. 本案诉讼费用由被告承担。</p>
          <div className="doc-h !text-[13px]">事实与理由：</div>
          <p className="min-h-[7.5em]">
            {typed}
            <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-ai-500 animate-blink" />
          </p>
          <div className="doc-seal !bottom-4 !right-4 !h-16 !w-16 !text-[9px]">
            德润智诉
            <br />
            AI 校验
          </div>
        </div>
      </div>
      <div className="absolute -left-3 top-16 hidden animate-float rounded-xl border hairline bg-white/95 px-3 py-2 text-[12px] shadow-card backdrop-blur sm:block">
        <div className="flex items-center gap-2">
          <MapPin size={14} className="text-seal-600" />
          <span className="font-semibold">北京市朝阳区人民法院</span>
        </div>
        <div className="mt-0.5 text-ink-400">案号前缀 京0105 · 网上立案支持</div>
      </div>
      <div className="absolute -right-3 bottom-24 hidden animate-float rounded-xl border hairline bg-white/95 px-3 py-2 text-[12px] shadow-card backdrop-blur [animation-delay:1.2s] sm:block">
        <div className="flex items-center gap-2">
          <FileCheck2 size={14} className="text-success-500" />
          <span className="font-semibold">格式规范已应用</span>
        </div>
        <div className="mt-0.5 text-ink-400">仿宋三号 · A4 · 副本 2 份</div>
      </div>
    </div>
  )
}

export default function Home() {
  const { t, b, lang } = useT()
  const [spec, setSpec] = useState(0)
  const [faqOpen, setFaqOpen] = useState<string | null>(null)
  const provinces = regions.filter((r) => r.level === 'province')
  const featured = useMemo(
    () =>
      ['110000', '310000', '440000', '330000', '320000', '510000']
        .map((c) => regionSpecs.find((s) => s.regionCode === c))
        .filter(Boolean) as typeof regionSpecs,
    [],
  )
  const current = featured[spec] ?? regionSpecs[0]
  const types = caseTypes
    .filter((c) => c.popular)
    .concat(caseTypes.filter((c) => !c.popular))
    .slice(0, 12)
  const features = [
    { icon: Scale, title: t('home.f1'), desc: t('home.f1d') },
    { icon: FileCheck2, title: t('home.f2'), desc: t('home.f2d') },
    { icon: Clock3, title: t('home.f3'), desc: t('home.f3d') },
    { icon: BookOpenCheck, title: t('home.f4'), desc: t('home.f4d') },
    { icon: ListChecks, title: t('home.f5'), desc: t('home.f5d') },
    { icon: ShieldCheck, title: t('home.f6'), desc: t('home.f6d') },
  ]
  const ticker = [
    ...caseTypes.map((c) => b(c.cause)),
    ...provinces.slice(0, 12).map((p) => b(p.name) + (lang === 'zh' ? '法院' : ' Courts')),
  ]

  return (
    <div>
      {/* HERO — 朱印公牍 Vermillion Seal */}
      <section className="relative overflow-hidden border-b hairline bg-paper-50 text-ink-900">
        <div className="absolute inset-0 grid-bg-dark opacity-60" />
        <div className="absolute left-1/2 top-0 h-[500px] w-[820px] -translate-x-1/2 rounded-full bg-seal-500/10 blur-[120px]" />
        <div className="absolute -right-40 bottom-0 h-[380px] w-[380px] rounded-full bg-gold-500/10 blur-[100px]" />
        <div className="container-x relative flex items-center justify-between border-b hairline py-2.5 text-[11px] text-ink-500">
          <span>{b({ zh: '民事诉讼 · 文书工作台', en: 'Civil litigation · Draft workspace' })}</span>
          <span className="hidden sm:inline">
            {b({ zh: '教学演示 · 资料仅供练习', en: 'Course project · Sample reference material' })}
          </span>
        </div>
        <div className="container-x relative grid items-start gap-12 pb-20 pt-14 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:pb-28">
          <div className="animate-fade-up">
            <p className="eyebrow mb-5 inline-flex items-center gap-2 rounded-full bg-seal-500/10 px-3 py-1 text-seal-600">
              <span className="h-1.5 w-1.5 rounded-full bg-seal-500" />
              {t('home.heroEyebrow')}
            </p>
            <h1 className="font-serif text-[2.4rem] font-bold leading-[1.22] sm:text-5xl lg:text-[3.5rem]">
              {t('home.heroTitle1')}
              <br />
              <span className="border-b-[5px] border-gold-400 pb-0.5 text-seal-600">
                {t('home.heroTitle2')}
              </span>
            </h1>
            <p className="mt-6 max-w-xl border-l-2 border-seal-500 pl-5 text-[15.5px] leading-loose text-ink-600 sm:text-lg">
              {t('home.heroDesc')}
            </p>
            <div className="mt-8 flex flex-col flex-wrap gap-3 sm:flex-row">
              <LinkButton to="/generate" variant="danger" size="lg">
                <Sparkles size={18} />
                {t('home.ctaPrimary')}
              </LinkButton>
              <LinkButton to="/generate/intake" variant="ai" size="lg">
                <Upload size={18} />
                {t('intake.bannerCta')}
              </LinkButton>
              <LinkButton
                to="/cases"
                variant="outline"
                size="lg"
                className="!border-ink-900/30 !text-ink-900"
              >
                {t('home.ctaSecondary')}
                <ArrowRight size={16} />
              </LinkButton>
            </div>
            <p className="mt-6 flex items-start gap-2 text-[12.5px] text-ink-500">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-seal-500" />
              {t('home.trust')}
            </p>
          </div>
          <div className="animate-fade-up [animation-delay:.15s]">
            <HeroDemo />
          </div>
        </div>
      </section>

      {/* TICKER */}
      <div className="overflow-hidden border-b hairline bg-paper-50 py-3">
        <div className="flex w-max animate-ticker gap-8 whitespace-nowrap text-[12.5px] font-medium text-ink-500">
          {[...ticker, ...ticker].map((s, i) => (
            <span key={i} className="flex items-center gap-8">
              <span>{s}</span>
              <span className="h-1 w-1 rounded-full bg-seal-500" />
            </span>
          ))}
        </div>
      </div>

      {/* HOW */}
      <section className="container-x py-20 sm:py-28">
        <SectionHeading eyebrow={t('home.howEyebrow')} title={t('home.howTitle')} desc={t('home.howDesc')} />
        <div className="relative mt-14 grid gap-6 lg:grid-cols-3">
          <div className="absolute left-0 right-0 top-10 hidden h-px bg-gradient-to-r from-transparent via-seal-500/50 to-transparent lg:block" />
          {[
            [t('home.step1'), t('home.step1d')],
            [t('home.step2'), t('home.step2d')],
            [t('home.step3'), t('home.step3d')],
          ].map(([title, desc], i) => (
            <Card key={i} className="relative p-7" hover>
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-seal-500 bg-paper-50 font-display text-xl font-semibold text-ink-900">
                {String(i + 1).padStart(2, '0')}
              </div>
              <h3 className="text-xl font-semibold">{title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-500">{desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="bg-paper-50 py-20 sm:py-28">
        <div className="container-x">
          <SectionHeading eyebrow={t('home.featEyebrow')} title={t('home.featTitle')} />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.title}
                className="group rounded-2xl border hairline bg-white p-6 transition hover:border-seal-500/40 hover:shadow-lift"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border-2 border-seal-500 text-seal-600 transition group-hover:bg-seal-500 group-hover:text-white">
                  <f.icon size={20} />
                </div>
                <h3 className="text-[17px] font-semibold">{f.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CASE TYPES */}
      <section className="container-x py-20 sm:py-28">
        <SectionHeading
          eyebrow={t('home.typesEyebrow')}
          title={t('home.typesTitle')}
          desc={t('home.typesDesc')}
        />
        <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {types.map((c) => (
            <Link
              key={c.id}
              to={`/generate?type=${c.id}`}
              className="group rounded-2xl border hairline bg-white p-4 transition hover:-translate-y-0.5 hover:border-seal-500 hover:shadow-lift sm:p-5"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-paper-200 text-ink-800 transition group-hover:bg-seal-500 group-hover:text-white">
                  <CaseIcon name={c.icon} size={18} />
                </div>
                {c.hasModelText && <Badge tone="seal">{t('home.modelText')}</Badge>}
              </div>
              <div className="mt-4 text-[15px] font-semibold leading-snug">{b(c.name)}</div>
              <div className="mt-1 line-clamp-2 text-[12px] text-ink-400">{b(c.description)}</div>
            </Link>
          ))}
        </div>
        <div className="mt-8 text-center">
          <LinkButton to="/generate" variant="outline">
            {t('common.viewAll')}
            <ArrowRight size={15} />
          </LinkButton>
        </div>
      </section>

      {/* REGION SPECS */}
      <section className="relative overflow-hidden bg-ink-900 py-20 text-white sm:py-28">
        <div className="absolute inset-0 grid-bg opacity-70" />
        <div className="container-x relative">
          <SectionHeading
            dark
            eyebrow={t('home.regionEyebrow')}
            title={t('home.regionTitle')}
            desc={t('home.regionDesc')}
          />
          <div className="mt-12 flex gap-2 overflow-x-auto pb-2 scrollbar-none sm:justify-center">
            {featured.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setSpec(i)}
                className={clsx(
                  'h-10 shrink-0 rounded-full border px-4 text-[13px] font-medium transition',
                  spec === i
                    ? 'border-seal-400 bg-seal-500 text-white'
                    : 'border-white/15 text-ink-200 hover:bg-white/10',
                )}
              >
                {b(provinces.find((p) => p.code === s.regionCode)?.name)}
              </button>
            ))}
          </div>
          <div className="mt-8 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
            <div className="card-dark p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-semibold">{b(current.name)}</h3>
                <Badge tone="seal">
                  <Landmark size={11} />
                  {b(current.onlinePlatform).split(' / ')[0]}
                </Badge>
              </div>
              <p className="mt-2 text-[12.5px] text-ink-300">{b(current.basedOn)}</p>
              <dl className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {[
                  [t('gen.paper'), b(current.paper)],
                  [t('gen.titleFont'), b(current.titleFont)],
                  [t('gen.bodyFont'), b(current.bodyFont)],
                  [t('gen.margins'), b(current.margins)],
                  [t('gen.lineSpacing'), b(current.lineSpacing)],
                  [t('gen.copies'), b(current.copies)],
                ].map(([k, v]) => (
                  <div key={k} className="border-l-2 border-seal-400/60 pl-3">
                    <dt className="text-[11px] uppercase tracking-wider text-ink-400">{k}</dt>
                    <dd className="mt-0.5 text-[13.5px] text-white">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="card-dark p-6 sm:p-8">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-seal-400">
                {t('gen.materials')}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {current.materials.map((m, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[13.5px] text-ink-100">
                    <Check size={15} className="mt-0.5 shrink-0 text-seal-400" />
                    {b(m)}
                  </li>
                ))}
              </ul>
              <div className="mt-6 border-t border-white/10 pt-4 text-[12.5px] text-ink-300">
                {b(current.notes[0])}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI ASSISTANT */}
      <section className="container-x grid items-center gap-12 py-20 sm:py-28 lg:grid-cols-2">
        <div>
          <SectionHeading
            align="left"
            eyebrow={t('home.aiEyebrow')}
            title={t('home.aiTitle')}
            desc={t('home.aiDesc')}
          />
          <div className="mt-8">
            <LinkButton to="/assistant" variant="ai" size="lg">
              <Bot size={18} />
              {t('home.aiCta')}
            </LinkButton>
          </div>
        </div>
        <div className="card relative overflow-hidden p-5 sm:p-6">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-ai-500/10 blur-3xl" />
          <div className="space-y-4">
            <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-ink-900 px-4 py-3 text-[13.5px] text-white">
              {lang === 'zh'
                ? '民间借贷纠纷，被告在上海，我在北京，可以在北京起诉吗？'
                : 'Private loan dispute: the borrower is in Shanghai and I am in Beijing. Can I sue in Beijing?'}
            </div>
            <div className="flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full ai-gradient text-white">
                <Sparkles size={14} />
              </div>
              <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-paper-100 px-4 py-3 text-[13.5px] leading-relaxed text-ink-800">
                {lang === 'zh'
                  ? '可以。根据《民事诉讼法》第二十四条，合同纠纷可由合同履行地法院管辖；民间借贷中接收货币一方所在地为合同履行地，您作为出借人所在地的北京法院有管辖权。建议向您住所地基层人民法院起诉，并在起诉状中明确管辖依据。'
                  : 'Yes. Under Article 24 of the Civil Procedure Law, contract disputes may be heard where the contract is performed; in private lending, the place where the money is received counts as the place of performance, so your Beijing court has jurisdiction. File with the basic court of your domicile and cite the basis in the complaint.'}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone="outline">民事诉讼法 §24</Badge>
                  <Badge tone="outline">民间借贷规定 §2</Badge>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-2 rounded-xl border hairline bg-white px-3 py-2 text-[13px] text-ink-300">
            <span className="flex-1">{t('assistant.placeholder')}</span>
            <Send size={15} />
          </div>
        </div>
      </section>

      {demoMode && (
        <>
          {/* TESTIMONIALS */}
          <section className="bg-paper-50 py-20 sm:py-28">
            <div className="container-x">
              <SectionHeading eyebrow={t('home.testiEyebrow')} title={t('home.testiTitle')} />
              <div className="mt-12 flex snap-x gap-5 overflow-x-auto pb-4 scrollbar-none lg:grid lg:grid-cols-4">
                {testimonials.slice(0, 4).map((x) => (
                  <figure key={x.id} className="card w-[80%] shrink-0 snap-center p-6 sm:w-[46%] lg:w-auto">
                    <div className="mb-3 font-display text-4xl leading-none text-seal-500">“</div>
                    <blockquote className="text-[14px] leading-relaxed text-ink-700">{b(x.quote)}</blockquote>
                    <figcaption className="mt-5 flex items-center gap-3 border-t hairline pt-4">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-900 text-[12px] font-bold text-gold-300">
                        {b(x.name).slice(0, 1)}
                      </span>
                      <span>
                        <span className="block text-[13.5px] font-semibold">{b(x.name)}</span>
                        <span className="block text-[12px] text-ink-400">
                          {b(x.role)} · {b(x.city)}
                        </span>
                      </span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>

          {/* PRICING */}
          <section className="container-x py-20 sm:py-28">
            <SectionHeading eyebrow={t('home.pricingEyebrow')} title={t('home.pricingTitle')} />
            <div className="mt-12 grid gap-5 lg:grid-cols-3">
              {pricingPlans.map((p) => (
                <div
                  key={p.id}
                  className={clsx(
                    'relative rounded-3xl border p-7',
                    p.highlighted ? 'border-ink-900 bg-ink-900 text-white shadow-lift' : 'hairline bg-white',
                  )}
                >
                  {p.highlighted && (
                    <span className="absolute -top-3 left-6 rounded-full bg-seal-500 px-3 py-1 text-[11px] font-semibold text-white">
                      {t('pricing.mostPopular')}
                    </span>
                  )}
                  <div className="text-[13px] font-semibold uppercase tracking-wider opacity-70">
                    {b(p.name)}
                  </div>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="font-display text-5xl font-semibold">¥{p.price}</span>
                    <span className="text-sm opacity-60">{b(p.period)}</span>
                  </div>
                  <p className={clsx('mt-3 text-[13.5px]', p.highlighted ? 'text-ink-200' : 'text-ink-500')}>
                    {b(p.description)}
                  </p>
                  <ul className="mt-6 space-y-2.5">
                    {p.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2 text-[13.5px]">
                        <Check
                          size={15}
                          className={clsx(
                            'mt-0.5 shrink-0',
                            p.highlighted ? 'text-seal-400' : 'text-success-500',
                          )}
                        />
                        {b(f)}
                      </li>
                    ))}
                  </ul>
                  <LinkButton
                    to="/pricing"
                    variant={p.highlighted ? 'danger' : 'outline'}
                    className="mt-7 w-full"
                  >
                    {b(p.cta)}
                  </LinkButton>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* FAQ */}
      <section className="bg-paper-50 py-20 sm:py-28">
        <div className="container-x max-w-3xl">
          <SectionHeading eyebrow={t('home.faqEyebrow')} title={t('home.faqTitle')} />
          <div className="mt-10 divide-y hairline rounded-2xl border hairline bg-white">
            {faqs.slice(0, 6).map((f) => (
              <div key={f.id}>
                <button
                  onClick={() => setFaqOpen(faqOpen === f.id ? null : f.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-medium"
                >
                  {b(f.q)}
                  <ChevronDown
                    size={18}
                    className={clsx('shrink-0 text-ink-400 transition', faqOpen === f.id && 'rotate-180')}
                  />
                </button>
                {faqOpen === f.id && (
                  <div className="px-5 pb-5 text-[14px] leading-relaxed text-ink-500 animate-fade-in">
                    {b(f.a)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-x pb-24 pt-8 sm:pb-32">
        <div className="relative overflow-hidden rounded-[2rem] bg-seal-600 px-6 py-14 text-center text-white sm:px-12 sm:py-20">
          <div className="absolute inset-0 grid-bg opacity-40" />
          <div className="absolute left-1/2 top-1/2 h-72 w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/10 blur-[90px]" />
          <div className="relative">
            <h2 className="font-serif text-3xl font-semibold sm:text-5xl">{t('home.ctaTitle')}</h2>
            <p className="mx-auto mt-4 max-w-xl text-[15px] text-white/80">{t('home.ctaDesc')}</p>
            <div className="mt-8">
              <LinkButton to="/generate" size="lg" className="!bg-white !text-seal-600 hover:!bg-paper-100">
                <Sparkles size={18} />
                {t('home.ctaButton')}
              </LinkButton>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
