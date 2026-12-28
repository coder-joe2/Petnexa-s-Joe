import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Search, X } from 'lucide-react'
import { searchEmojis } from '../lib/emojis'

interface Props {
  selected?: string
  onSelect: (emoji: string) => void
  onClose: () => void
}

export default function EmojiPicker({ selected, onSelect, onClose }: Props) {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const results = useMemo(() => searchEmojis(query), [query])

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40)
    return () => window.clearTimeout(timer)
  }, [])

  // Capture Escape before the parent entry modal's Escape listener so only the picker closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center"
      style={{
        paddingTop: 'max(1rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
        paddingRight: 'max(1rem, env(safe-area-inset-right))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Choose emoji"
    >
      <div className="absolute inset-0 animate-fade-in bg-ink-900/55 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[min(34rem,100%)] w-full max-w-md animate-sheet flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="shrink-0 border-b border-ink-100 px-4 pb-3 pt-4 sm:px-5">
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="input pl-10 pr-3"
                placeholder="Search emojis (e.g. travel)"
                aria-label="Search emojis"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-ink-500 transition hover:bg-ink-50 hover:text-ink-900"
              aria-label="Close emoji picker"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <p className="mt-2 text-xs text-ink-500">
            {query.trim() ? `${results.length} emoji${results.length === 1 ? '' : 's'} found` : 'Pick an emoji to pin under the date.'}
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {results.length === 0 ? (
            <div className="grid place-items-center rounded-2xl bg-ink-50 px-4 py-10 text-center">
              <p className="font-semibold text-ink-800">No emojis found</p>
              <p className="mt-1 text-sm text-ink-500">Try searching for travel, vet, food, play or bath.</p>
              <button type="button" onClick={() => setQuery('')} className="btn-ghost mt-4 px-4 py-2 text-sm">
                Show all emojis
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
              {results.map((option) => {
                const active = selected === option.emoji
                return (
                  <button
                    key={`${option.emoji}-${option.name}`}
                    type="button"
                    onClick={() => onSelect(option.emoji)}
                    title={`${option.name}${option.keywords ? ` — ${option.keywords}` : ''}`}
                    aria-label={option.name}
                    aria-pressed={active}
                    className={`grid aspect-square place-items-center rounded-xl text-2xl leading-none transition active:scale-90 ${
                      active ? 'bg-brand-100 ring-2 ring-brand-500' : 'bg-ink-50 hover:bg-brand-50'
                    }`}
                  >
                    <span aria-hidden>{option.emoji}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
