import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { AlertTriangle, Expand, Loader2, Send, Shrink, X } from 'lucide-react'
import brandMark from '../assets/vetzora-mark.png'
import { api, errorText } from '../lib/api'
import { useAuth } from '../context/AuthContext'

interface ChatMessage {
  id: number
  role: 'user' | 'assistant'
  text: string
}

const MAX_MESSAGE_CHARS = 1500
const MAX_SENT_HISTORY = 20
const LOGIN_PROMPT = 'Kindly create an account or login.'
const STARTERS = [
  'What can Vetzora do?',
  'How does the vaccination tracker work?',
  'How does the emergency QR tag work?',
]

export default function ChatWidget({ hidden = false }: { hidden?: boolean }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const nextId = useRef(1)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const hasUser = Boolean(user)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        setExpanded(false)
      }
    }
    window.addEventListener('keydown', onKey)
    const focus = window.setTimeout(() => inputRef.current?.focus(), 80)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.clearTimeout(focus)
    }
  }, [open])

  useEffect(() => {
    if (!open || !expanded) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open, expanded])

  useEffect(() => {
    if (!open) return
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [open, messages, loading, error])

  useEffect(() => {
    if (!hidden) return
    setOpen(false)
    setExpanded(false)
  }, [hidden])

  const request = async (history: ChatMessage[]) => {
    setLoading(true)
    setError('')
    try {
      const data = await api<{ reply: string }>('/ai/chat', 'POST', {
        messages: history.slice(-MAX_SENT_HISTORY).map((m) => ({ role: m.role, text: m.text })),
      })
      setMessages((previous) => [
        ...previous,
        { id: nextId.current++, role: 'assistant', text: data.reply },
      ])
    } catch (err) {
      setError(errorText(err))
    } finally {
      setLoading(false)
    }
  }

  const send = (raw?: string) => {
    if (loading) return
    const text = (raw ?? input).trim()
    if (!text) return
    if (!user) {
      setInput('')
      setError(LOGIN_PROMPT)
      inputRef.current?.focus()
      return
    }
    if (text.length > MAX_MESSAGE_CHARS) {
      setError(`Please keep your message under ${MAX_MESSAGE_CHARS.toLocaleString()} characters.`)
      return
    }
    const message: ChatMessage = { id: nextId.current++, role: 'user', text }
    const history = [...messages, message]
    setMessages(history)
    setInput('')
    setError('')
    inputRef.current?.focus()
    void request(history)
  }

  const retry = () => {
    if (loading || messages.length === 0) return
    if (messages[messages.length - 1].role !== 'user') return
    void request(messages)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    send()
  }

  const toggleOpen = () => {
    if (open) {
      setOpen(false)
      setExpanded(false)
      return
    }
    setExpanded(false)
    if (!user) setError(LOGIN_PROMPT)
    setOpen(true)
  }

  const canRetry = !loading && messages.length > 0 && messages[messages.length - 1].role === 'user'

  if (hidden) return null

  const panelStyle: CSSProperties | undefined = expanded
    ? undefined
    : {
        width: 'min(380px, calc(100vw - 24px))',
        height: 'min(560px, calc(100dvh - 12rem))',
      }

  const panelPosition = hasUser
    ? 'bottom-[calc(10.5rem_+_env(safe-area-inset-bottom))] right-4 lg:bottom-24 lg:right-6'
    : 'bottom-24 right-4 lg:right-6'
  const buttonPosition = hasUser
    ? 'bottom-[calc(5rem_+_env(safe-area-inset-bottom))] right-4 lg:bottom-6 lg:right-6'
    : 'bottom-6 right-4 lg:right-6'

  return (
    <>
      {open && (
        <section
          id="vetzora-chat-panel"
          role="dialog"
          aria-label="Vetzora Assistant help chat"
          style={panelStyle}
          className={expanded
            ? 'fixed inset-0 z-50 flex min-h-0 animate-fade-in flex-col overflow-hidden bg-white shadow-2xl'
            : `fixed z-50 flex min-h-0 animate-fade-in flex-col overflow-hidden rounded-3xl border border-ink-100 bg-white shadow-2xl ${panelPosition}`}
        >
          <header className="flex items-center gap-3 border-b border-ink-100 bg-white px-4 py-3.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-500 p-1 shadow-md shadow-brand-500/25 ring-1 ring-black/10">
              <span className="grid h-full w-full place-items-center rounded-lg bg-white p-1">
                <img src={brandMark} alt="" className="h-full w-full object-contain" draggable={false} />
              </span>
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-base font-extrabold leading-tight">Vetzora Assistant</p>
              <p className="truncate text-[11px] text-ink-500">Answers Vetzora questions only</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                className="rounded-xl p-2 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900"
                aria-label={expanded ? 'Collapse chat window' : 'Expand chat to fullscreen'}
                title={expanded ? 'Restore size' : 'Fullscreen'}
              >
                {expanded ? <Shrink className="h-4 w-4" /> : <Expand className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  setExpanded(false)
                }}
                className="rounded-xl p-2 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900"
                aria-label="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-ink-50/60 px-4 py-4" aria-live="polite">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-brand-100 bg-white p-1 shadow-sm">
                <img src={brandMark} alt="" className="h-full w-full object-contain" draggable={false} />
              </span>
              <p className="max-w-[85%] rounded-2xl rounded-tl-md border border-ink-100 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink-800 shadow-sm">
                Hi! I&rsquo;m the Vetzora Assistant. Ask me anything about Vetzora&rsquo;s features, like the vaccination tracker, emergency QR tag, pet store, community, or AI analyzer.
              </p>
            </div>

            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2 pl-9">
                {STARTERS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => send(q)}
                    disabled={loading}
                    className="rounded-full border border-ink-200 bg-white px-3 py-1.5 text-left text-xs font-semibold text-ink-700 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m) => (
              m.role === 'user' ? (
                <div key={m.id} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-brand-500 px-3.5 py-2.5 text-sm leading-relaxed text-white shadow-sm shadow-brand-500/20">
                    {m.text}
                  </p>
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-brand-100 bg-white p-1 shadow-sm">
                    <img src={brandMark} alt="" className="h-full w-full object-contain" draggable={false} />
                  </span>
                  <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tl-md border border-ink-100 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-ink-800 shadow-sm">
                    {m.text}
                  </p>
                </div>
              )
            ))}

            {loading && (
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-brand-100 bg-white p-1 shadow-sm">
                  <img src={brandMark} alt="" className="h-full w-full object-contain" draggable={false} />
                </span>
                <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-ink-100 bg-white px-3.5 py-2.5 text-sm text-ink-500 shadow-sm">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-500" /> Thinking…
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 border-t border-red-100 bg-red-50 px-4 py-2.5 text-xs text-red-700" role="alert">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p className="flex-1 leading-relaxed">{error}</p>
              {canRetry && (
                <button
                  type="button"
                  onClick={retry}
                  disabled={loading}
                  className="shrink-0 font-bold underline underline-offset-2 disabled:opacity-50"
                >
                  Try again
                </button>
              )}
            </div>
          )}

          <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-ink-100 bg-white px-3 py-3">
            <input
              ref={inputRef}
              className="input min-w-0 flex-1 rounded-xl"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Vetzora…"
              aria-label="Message Vetzora Assistant"
              maxLength={MAX_MESSAGE_CHARS}
              autoComplete="off"
            />
            <button
              type="submit"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-500 text-white shadow-md shadow-brand-500/25 transition hover:bg-brand-600 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
              disabled={loading || !input.trim()}
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
          <p className="border-t border-ink-100 bg-ink-50/60 px-4 py-2 text-center text-[10px] leading-relaxed text-ink-500">
            Only Vetzora questions are answered. This chat cannot change your account or data.
          </p>
        </section>
      )}

      <button
        type="button"
        onClick={toggleOpen}
        aria-label={open ? 'Close Vetzora Assistant chat' : 'Open Vetzora Assistant chat'}
        aria-expanded={open}
        aria-controls="vetzora-chat-panel"
        aria-haspopup="dialog"
        title={open ? 'Close chat' : 'Ask Vetzora'}
        className={`group fixed z-40 grid h-14 w-14 place-items-center rounded-2xl bg-brand-500 text-white shadow-xl shadow-brand-500/35 transition duration-200 hover:bg-brand-600 active:scale-95 ${buttonPosition}`}
      >
        {open ? (
          <X className="h-6 w-6" />
        ) : (
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-black/10">
            <img src={brandMark} alt="" className="h-full w-full object-contain" draggable={false} />
          </span>
        )}
      </button>
    </>
  )
}
