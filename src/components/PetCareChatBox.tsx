import { useState, type FormEvent } from 'react'
import { Loader2, MessageCircle, Send, Sparkles } from 'lucide-react'

interface ChatEntry {
  role: 'user' | 'assistant'
  text: string
}

const CHAT_ENDPOINT = 'https://petnexa-kumg.onrender.com/api/chat'
const MAX_CHARS = 500

export default function PetCareChatBox() {
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      role: 'assistant',
      text: 'Hi! Ask me any quick pet care question. For health symptoms or emergencies, always consult a veterinarian.',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const trimmed = input.trim()
  const canSend = !loading && trimmed.length > 0 && trimmed.length <= MAX_CHARS

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!canSend) return

    const userText = trimmed
    setInput('')
    setError('')
    setMessages((prev) => [...prev, { role: 'user', text: userText }])
    setLoading(true)

    try {
      const res = await fetch(CHAT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userText }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(typeof data?.error === 'string' ? data.error : 'Could not reach the pet care assistant.')
      }
      if (typeof data?.reply !== 'string' || !data.reply.trim()) {
        throw new Error('Received an empty reply. Please try again.')
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply.trim() }])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="card mt-8 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 pb-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-100 text-brand-600">
            <MessageCircle className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-extrabold text-ink-900">Pet Care Chat</h2>
            <p className="text-xs text-ink-500">Quick pet care tips powered by Gemini</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          <Sparkles className="h-3.5 w-3.5" /> AI Assistant
        </span>
      </div>

      <div className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-brand-500 text-white'
                  : 'bg-ink-50 text-ink-800'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl bg-ink-50 px-4 py-2.5 text-sm text-ink-600">
              <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
              Thinking...
            </div>
          </div>
        )}
      </div>

      {error && (
        <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <input
            type="text"
            value={input}
            maxLength={MAX_CHARS}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a pet care question (e.g. How often should I brush my dog?)..."
            className="w-full rounded-xl border border-ink-200 bg-white px-4 py-2.5 pr-16 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none"
            disabled={loading}
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink-400">
            {input.length}/{MAX_CHARS}
          </span>
        </div>
        <button type="submit" disabled={!canSend} className="btn-primary shrink-0 disabled:opacity-50">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Send
        </button>
      </form>
    </section>
  )
}
