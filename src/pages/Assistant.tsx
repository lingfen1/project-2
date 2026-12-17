import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Sparkles, Send } from 'lucide-react'
import { useT } from '../i18n'
import { uid } from '../store'
import { AIBadge, Button, Input, Pill } from '../components/ui'
import { answer } from '../lib/ai'
import { statutes } from '../data/statutes'

interface ChatMsg {
  id: string
  role: 'user' | 'ai'
  text: string
  phase?: 'thinking' | 'streaming' | 'done'
  sources?: string[]
}

function greeting() {
  return {
    zh: '您好，我是德润智诉 AI 法律助手，可以解答管辖、诉讼时效、诉讼费、证据规则等问题。请问有什么可以帮您？',
    en: "Hello, I'm the Derun Legal AI assistant. I can help with jurisdiction, limitation periods, court fees, evidence rules and more. What would you like to know?",
  }
}

export default function Assistant() {
  const { t, b, lang, art } = useT()
  const [messages, setMessages] = useState<ChatMsg[]>(() => [
    { id: 'greet', role: 'ai', text: '', phase: 'done' },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const greetText = b(greeting())
  const task = useRef<number | undefined>(undefined)
  const stream = useRef<number | undefined>(undefined)
  useEffect(
    () => () => {
      window.clearTimeout(task.current)
      window.clearInterval(stream.current)
    },
    [],
  )

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function send(question: string) {
    const q = question.trim()
    if (!q || busy) return
    const aiId = uid()
    setMessages((m) => [
      ...m,
      { id: uid(), role: 'user', text: q },
      { id: aiId, role: 'ai', text: '', phase: 'thinking' },
    ])
    setInput('')
    setBusy(true)
    task.current = window.setTimeout(() => {
      const { text, sources } = answer(q, lang)
      setMessages((m) => m.map((x) => (x.id === aiId ? { ...x, phase: 'streaming' } : x)))
      const started = Date.now()
      stream.current = window.setInterval(() => {
        const i = Math.floor((Date.now() - started) * 0.25)
        const done = i >= text.length
        setMessages((m) =>
          m.map((x) =>
            x.id === aiId
              ? {
                  ...x,
                  text: done ? text : text.slice(0, i),
                  phase: done ? 'done' : 'streaming',
                  sources: done ? sources : x.sources,
                }
              : x,
          ),
        )
        if (done) {
          window.clearInterval(stream.current)
          setBusy(false)
        }
      }, 40)
    }, 700)
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    send(input)
  }

  return (
    <div className="flex flex-col">
      <div className="relative overflow-hidden bg-ink-900 text-white">
        <div className="absolute inset-0 grid-bg opacity-60" />
        <div className="container-x relative flex flex-wrap items-center justify-between gap-4 py-6 sm:py-7">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold sm:text-2xl">{t('assistant.title')}</h1>
              <AIBadge label={b({ zh: '本地规则演示', en: 'Rule-based demo' })} />
            </div>
            <p className="mt-1 text-[13px] text-ink-300">{t('assistant.subtitle')}</p>
          </div>
          <Button
            variant="light"
            size="sm"
            disabled={busy}
            onClick={() => setMessages([{ id: 'greet', role: 'ai', text: '', phase: 'done' }])}
          >
            {t('assistant.newChat')}
          </Button>
        </div>
      </div>

      <div className="container-x max-w-3xl flex-1 py-8">
        <div className="min-h-[60vh] space-y-5">
          {messages.map((m) => {
            if (m.role === 'user') {
              return (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-ink-900 px-4 py-3 text-[13.5px] text-white">
                    {m.text}
                  </div>
                </div>
              )
            }
            const isGreet = m.id === 'greet'
            return (
              <div key={m.id}>
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full ai-gradient text-white">
                    <Sparkles size={14} />
                  </div>
                  <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-paper-100 px-4 py-3 text-[13.5px] leading-relaxed text-ink-800">
                    {m.phase === 'thinking' ? (
                      <div className="flex gap-1.5 py-1">
                        <span className="h-2 w-2 rounded-full bg-ink-400 animate-pulse-soft" />
                        <span className="h-2 w-2 rounded-full bg-ink-400 animate-pulse-soft [animation-delay:.2s]" />
                        <span className="h-2 w-2 rounded-full bg-ink-400 animate-pulse-soft [animation-delay:.4s]" />
                      </div>
                    ) : (
                      <>
                        {isGreet ? greetText : m.text}
                        {m.phase === 'done' && !!m.sources?.length && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {m.sources.map((sid) => {
                              const s = statutes.find((x) => x.id === sid)
                              if (!s) return null
                              return (
                                <Link
                                  key={sid}
                                  to={`/laws/${sid}`}
                                  className="rounded-full border hairline bg-white px-2.5 py-1 text-[11px] font-medium text-ink-600 hover:border-gold-500 hover:text-gold-700"
                                >
                                  《{b(s.lawShort)}》{art(s)}
                                </Link>
                              )
                            })}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
                {isGreet && messages.length === 1 && (
                  <div className="mt-4 flex flex-wrap gap-2 pl-11">
                    {t('assistant.suggestions').map((s) => (
                      <Pill key={s} onClick={() => send(s)}>
                        {s}
                      </Pill>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 border-t hairline bg-white/85 backdrop-blur lg:bottom-0">
        <div className="container-x max-w-3xl py-3">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('assistant.placeholder')}
              disabled={busy}
            />
            <Button
              type="submit"
              variant="ai"
              disabled={busy || !input.trim()}
              aria-label={t('assistant.send')}
            >
              <Send size={16} />
            </Button>
          </form>
          <p className="mt-2 text-center text-[11.5px] text-ink-400">{t('assistant.disclaimer')}</p>
        </div>
      </div>
    </div>
  )
}
