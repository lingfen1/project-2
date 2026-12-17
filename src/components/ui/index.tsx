import { clsx } from 'clsx'
import { useRef, useState } from 'react'
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { Link } from 'react-router'
import { Sparkles, X, CheckCircle2, Info, AlertCircle, Upload, FileText } from 'lucide-react'
import { useAppStore } from '../../store'

/* ---------- Button ---------- */
type Variant = 'primary' | 'gold' | 'ai' | 'outline' | 'ghost' | 'light' | 'danger'
type Size = 'sm' | 'md' | 'lg'
const variants: Record<Variant, string> = {
  primary: 'bg-ink-900 text-white hover:bg-ink-800 shadow-sm',
  gold: 'bg-gold-500 text-ink-950 hover:bg-gold-400 shadow-sm',
  ai: 'ai-gradient text-white hover:brightness-110 shadow-[0_8px_24px_-8px_rgba(91,108,255,.6)]',
  outline: 'border hairline bg-transparent text-ink-900 hover:bg-ink-900/5',
  ghost: 'bg-transparent text-ink-700 hover:bg-ink-900/5',
  light: 'bg-white/10 text-white border border-white/15 hover:bg-white/15 backdrop-blur',
  danger: 'bg-seal-500 text-white hover:bg-seal-600',
}
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5 rounded-lg',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-13 px-7 text-[15px] gap-2.5 rounded-xl',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center font-medium whitespace-nowrap transition-all duration-200 active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
export function LinkButton({
  to,
  variant = 'primary',
  size = 'md',
  className,
  children,
}: {
  to: string
  variant?: Variant
  size?: Size
  className?: string
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      className={clsx(
        'inline-flex items-center justify-center font-medium whitespace-nowrap transition-all duration-200 active:scale-[.98]',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {children}
    </Link>
  )
}

/* ---------- Badge ---------- */
export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: 'neutral' | 'gold' | 'ai' | 'success' | 'warning' | 'seal' | 'dark' | 'outline'
  className?: string
}) {
  const tones = {
    neutral: 'bg-ink-900/6 text-ink-700',
    gold: 'bg-gold-500/15 text-gold-700',
    ai: 'ai-gradient text-white',
    success: 'bg-success-500/12 text-success-500',
    warning: 'bg-warning-500/12 text-warning-500',
    seal: 'bg-seal-500/10 text-seal-600',
    dark: 'bg-ink-900 text-white',
    outline: 'border hairline text-ink-600',
  }
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
export function AIBadge({ label }: { label?: string }) {
  return (
    <Badge tone="ai" className="pl-2">
      <Sparkles size={11} />
      {label ?? 'AI'}
    </Badge>
  )
}

/* ---------- Form ---------- */
export function Field({
  label,
  hint,
  required,
  children,
  className,
}: {
  label: ReactNode
  hint?: ReactNode
  required?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <label className={clsx('block', className)}>
      <span className="mb-1.5 flex items-center gap-1 text-[13px] font-medium text-ink-700">
        {label}
        {required && <span className="text-seal-500">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
    </label>
  )
}
const inputBase =
  'w-full rounded-xl border hairline bg-white px-3.5 text-[15px] text-ink-900 placeholder:text-ink-300 transition focus:border-gold-500 focus:ring-4 focus:ring-gold-500/15 disabled:bg-paper-100'
export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={clsx(inputBase, 'h-11', className)} {...rest} />
}
export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={clsx(inputBase, 'min-h-28 py-2.5 leading-relaxed', className)} {...rest} />
}
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={clsx(inputBase, 'h-11 appearance-none pr-9', className)} {...rest}>
        {children}
      </select>
      <svg
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-400"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  )
}
export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label?: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-center gap-3 text-sm text-ink-700"
    >
      <span
        className={clsx('relative h-6 w-11 rounded-full transition', checked ? 'bg-ink-900' : 'bg-ink-200')}
      >
        <span
          className={clsx(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition',
            checked ? 'left-[22px]' : 'left-0.5',
          )}
        />
      </span>
      {label}
    </button>
  )
}

/* ---------- Layout bits ---------- */
export function SectionHeading({
  eyebrow,
  title,
  desc,
  align = 'center',
  dark = false,
  className,
}: {
  eyebrow?: string
  title: string
  desc?: string
  align?: 'center' | 'left'
  dark?: boolean
  className?: string
}) {
  return (
    <div className={clsx('max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow && <p className={clsx('mb-3', dark ? 'eyebrow-light' : 'eyebrow')}>{eyebrow}</p>}
      <h2
        className={clsx(
          'text-3xl font-semibold leading-[1.15] sm:text-4xl lg:text-[2.75rem]',
          dark ? 'text-white' : 'text-ink-900',
        )}
      >
        {title}
      </h2>
      {desc && (
        <p
          className={clsx(
            'mt-4 text-[15px] leading-relaxed sm:text-base',
            dark ? 'text-ink-200' : 'text-ink-500',
          )}
        >
          {desc}
        </p>
      )}
    </div>
  )
}
export function PageHeader({
  eyebrow,
  title,
  desc,
  children,
}: {
  eyebrow?: string
  title: string
  desc?: string
  children?: ReactNode
}) {
  return (
    <div className="relative overflow-hidden bg-ink-900 text-white">
      <div className="absolute inset-0 grid-bg opacity-60" />
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold-500/10 blur-3xl" />
      <div className="container-x relative py-12 sm:py-16">
        {eyebrow && <p className="eyebrow-light mb-3">{eyebrow}</p>}
        <h1 className="text-3xl font-semibold sm:text-4xl lg:text-5xl">{title}</h1>
        {desc && <p className="mt-3 max-w-2xl text-[15px] text-ink-200 sm:text-base">{desc}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  )
}
export function Card({
  children,
  className,
  hover = false,
}: {
  children: ReactNode
  className?: string
  hover?: boolean
}) {
  return (
    <div
      className={clsx(
        'card',
        hover && 'transition duration-300 hover:-translate-y-0.5 hover:shadow-lift',
        className,
      )}
    >
      {children}
    </div>
  )
}
export function Stat({ value, label, dark = false }: { value: string; label: string; dark?: boolean }) {
  return (
    <div>
      <div
        className={clsx(
          'font-display text-4xl font-semibold tabular-nums sm:text-5xl',
          dark ? 'gold-text' : 'text-ink-900',
        )}
      >
        {value}
      </div>
      <div className={clsx('mt-1 text-[13px]', dark ? 'text-ink-300' : 'text-ink-500')}>{label}</div>
    </div>
  )
}
export function EmptyState({
  icon,
  title,
  desc,
  action,
}: {
  icon?: ReactNode
  title: string
  desc?: string
  action?: ReactNode
}) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      {icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-paper-200 text-ink-500">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-semibold">{title}</h3>
      {desc && <p className="mt-1 max-w-sm text-sm text-ink-500">{desc}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
export function Pill({
  active,
  children,
  onClick,
}: {
  active?: boolean
  children: ReactNode
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        'h-9 shrink-0 rounded-full border px-4 text-[13px] font-medium transition',
        active ? 'border-ink-900 bg-ink-900 text-white' : 'hairline bg-white text-ink-600 hover:bg-paper-200',
      )}
    >
      {children}
    </button>
  )
}
export function Callout({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'info' | 'warning' | 'success'
  title?: string
  children: ReactNode
}) {
  const map = {
    info: [
      'bg-ai-500/6 border-ai-500/20 text-ink-800',
      <Info key="info" size={16} className="text-ai-500" />,
    ],
    warning: [
      'bg-warning-500/8 border-warning-500/25 text-ink-800',
      <AlertCircle key="warning" size={16} className="text-warning-500" />,
    ],
    success: [
      'bg-success-500/8 border-success-500/25 text-ink-800',
      <CheckCircle2 key="success" size={16} className="text-success-500" />,
    ],
  } as const
  return (
    <div className={clsx('flex gap-3 rounded-xl border p-3.5 text-[13px] leading-relaxed', map[tone][0])}>
      <span className="mt-0.5 shrink-0">{map[tone][1]}</span>
      <div>
        {title && <div className="mb-0.5 font-semibold">{title}</div>}
        {children}
      </div>
    </div>
  )
}

/* ---------- Modal / Sheet ---------- */
export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  wide?: boolean
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center"
      role="dialog"
      aria-label={title}
      aria-modal
    >
      <div className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div
        className={clsx(
          'relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-lift animate-fade-up sm:rounded-3xl sm:p-7',
          wide ? 'sm:max-w-3xl' : 'sm:max-w-lg',
        )}
      >
        <div className="mb-4 flex items-center justify-between">
          {title && <h3 className="text-lg font-semibold">{title}</h3>}
          <button
            onClick={onClose}
            className="ml-auto rounded-full p-2 text-ink-400 hover:bg-paper-200"
            aria-label="close"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

/* ---------- Toasts ---------- */
export function Toaster() {
  const toasts = useAppStore((s) => s.toasts)
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[90] flex flex-col items-center gap-2 px-4 sm:bottom-6">
      {toasts.map((t) => (
        <div
          role={t.kind === 'error' ? 'alert' : 'status'}
          key={t.id}
          className="pointer-events-auto flex items-center gap-2 rounded-full bg-ink-900 px-4 py-2.5 text-sm text-white shadow-lift animate-fade-up"
        >
          {t.kind === 'success' ? (
            <CheckCircle2 size={16} className="text-gold-400" />
          ) : t.kind === 'error' ? (
            <AlertCircle size={16} className="text-seal-400" />
          ) : (
            <Info size={16} className="text-ai-400" />
          )}
          {t.message}
        </div>
      ))}
    </div>
  )
}

/* ---------- Logo ---------- */
export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  const lang = useAppStore((s) => s.lang)
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={clsx(
          'relative flex h-9 w-9 items-center justify-center rounded-full border-2 font-serif text-[15px] font-bold',
          light ? 'border-gold-400 text-gold-300' : 'border-ink-900 text-ink-900',
        )}
      >
        <span
          className={clsx(
            'absolute inset-[3px] rounded-full border',
            light ? 'border-gold-400/60' : 'border-ink-900/50',
          )}
        />
        德
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={clsx(
              'font-serif text-[17px] font-bold tracking-wide',
              light ? 'text-white' : 'text-ink-900',
            )}
          >
            {lang === 'zh' ? '德润智诉' : 'Derun Legal'}
          </span>
          <span
            className={clsx(
              'mt-1 font-display text-[10px] font-semibold uppercase tracking-[0.28em]',
              light ? 'text-gold-400' : 'text-gold-600',
            )}
          >
            {lang === 'zh' ? 'Derun Legal AI' : '德润智诉 · AI'}
          </span>
        </span>
      )}
    </span>
  )
}

export function FileDrop({
  files,
  onChange,
  accept,
  maxFiles,
  title,
  hint,
  disabled,
  renderMeta,
}: {
  files: File[]
  onChange: (files: File[]) => void
  accept: string
  maxFiles: number
  title: string
  hint: string
  disabled?: boolean
  /** Extra controls per listed file, e.g. a document-type selector. */ renderMeta?: (
    file: File,
    index: number,
  ) => ReactNode
}) {
  const [over, setOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const add = (list: FileList | null) => {
    if (!list) return
    const next = [...files]
    for (const f of Array.from(list))
      if (!next.some((x) => x.name === f.name && x.size === f.size)) next.push(f)
    onChange(next.slice(0, maxFiles))
  }
  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          if (!disabled) add(e.dataTransfer.files)
        }}
        className={clsx(
          'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition',
          over ? 'border-gold-500 bg-gold-500/5' : 'hairline bg-white hover:border-ink-400',
          disabled && 'pointer-events-none opacity-60',
        )}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-paper-200 text-ink-700">
          <Upload size={20} />
        </span>
        <span className="mt-3 text-[14px] font-semibold">{title}</span>
        <span className="mt-1 max-w-md text-[12.5px] leading-relaxed text-ink-400">{hint}</span>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple
          className="hidden"
          onChange={(e) => {
            add(e.target.files)
            e.target.value = ''
          }}
        />
      </div>
      {files.length > 0 && (
        <ul className="mt-3 divide-y hairline rounded-2xl border hairline bg-white">
          {files.map((f, i) => (
            <li key={`${f.name}-${f.size}`} className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
              <FileText size={16} className="shrink-0 text-gold-600" />
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="shrink-0 text-ink-400">{(f.size / 1024 / 1024).toFixed(1)} MB</span>
              {renderMeta?.(f, i)}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => onChange(files.filter((_, j) => j !== i))}
                  className="rounded-lg p-1.5 text-ink-300 hover:bg-seal-500/10 hover:text-seal-500"
                  aria-label="remove"
                >
                  <X size={14} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
