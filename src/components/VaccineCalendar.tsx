import { useMemo, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Syringe } from 'lucide-react'
import type { Vaccine } from '../types'
import { daysUntil, formatDate, todayISO, vaccineStatus, type VaccineStatus } from '../lib/utils'

type Pending = Exclude<VaccineStatus, 'done'>

const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const pad = (n: number) => String(n).padStart(2, '0')
const toISO = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`

// Full class names so Tailwind can see them.
const TONE: Record<Pending, { circle: string; liquid: string; chip: string; label: string }> = {
  overdue: { circle: 'bg-red-100 text-red-700', liquid: 'text-red-500', chip: 'bg-red-100 text-red-700', label: 'Overdue' },
  soon: { circle: 'bg-amber-100 text-amber-700', liquid: 'text-amber-500', chip: 'bg-amber-100 text-amber-700', label: 'Due soon' },
  upcoming: { circle: 'bg-sky-100 text-sky-700', liquid: 'text-sky-500', chip: 'bg-sky-100 text-sky-700', label: 'Upcoming' },
}
const RANK: Record<Pending, number> = { overdue: 3, soon: 2, upcoming: 1 }

/** A little syringe whose needle is stuck into the date. The tip sits at the top-left edge of the date circle. */
function StuckSyringe({ liquid, delay }: { liquid: string; delay: number }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute z-10 h-[9px] w-[34px]"
      style={{ left: 'calc(50% - 9px)', top: '25px', transform: 'translate(-100%, -50%) rotate(45deg)', transformOrigin: '100% 50%' }}
    >
      <span className="block animate-poke" style={{ animationDelay: `${delay}ms` }}>
        <svg viewBox="0 0 60 16" className={`block h-full w-full overflow-visible drop-shadow-sm ${liquid}`}>
          <rect x="0" y="1" width="3" height="14" rx="1.2" className="fill-ink-800" />
          <rect x="3" y="7" width="10" height="2" className="fill-ink-800" />
          <rect x="12" y="2" width="2.6" height="12" rx="1.2" className="fill-ink-800" />
          <rect x="14.6" y="4" width="29" height="8" rx="2" className="fill-white stroke-ink-700" strokeWidth="1.2" />
          <rect x="20" y="5.4" width="22" height="5.2" rx="1.2" fill="currentColor" opacity=".9" />
          <path d="M26 4v2.2M31 4v3M36 4v2.2M41 4v3" className="stroke-ink-700" strokeWidth="1" />
          <path d="M43.6 6 48.5 7.2v1.6L43.6 10Z" className="fill-ink-800" />
          <line x1="48.5" y1="8" x2="60" y2="8" className="stroke-ink-800" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </span>
    </span>
  )
}

export default function VaccineCalendar({ vaccines, petName, onDateClick }: { vaccines: Vaccine[]; petName: string; onDateClick?: (date: string) => void }) {
  const today = todayISO()

  const byDate = useMemo(() => {
    const map = new Map<string, Vaccine[]>()
    for (const v of vaccines) map.set(v.dueDate, [...(map.get(v.dueDate) ?? []), v])
    return map
  }, [vaccines])

  const next = useMemo(
    () => vaccines.filter((v) => !v.givenDate && daysUntil(v.dueDate) >= 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0],
    [vaccines],
  )

  const start = next?.dueDate ?? today
  const [cursor, setCursor] = useState({ y: Number(start.slice(0, 4)), m: Number(start.slice(5, 7)) - 1 })
  const [selected, setSelected] = useState<string>(start)

  const shift = (delta: number) =>
    setCursor(({ y, m }) => {
      const t = m + delta
      return { y: y + Math.floor(t / 12), m: ((t % 12) + 12) % 12 }
    })

  const goToday = () => {
    setCursor({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 })
    setSelected(today)
  }

  const monthLabel = new Date(cursor.y, cursor.m, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  const blanks = new Date(cursor.y, cursor.m, 1).getDay()
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate()

  const nextText = next
    ? (() => {
        const d = daysUntil(next.dueDate)
        return `Next shot: ${next.name} · ${d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`}`
      })()
    : `No upcoming shots for ${petName}`

  const selectedList = byDate.get(selected) ?? []

  return (
    <div className="card animate-fade-up overflow-hidden rounded-[2rem]">
      {/* Curved header */}
      <div className="relative overflow-hidden bg-ink-900 px-4 pt-5 text-white sm:px-6 sm:pt-6">
        <span className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-brand-500/20" aria-hidden />
        <span className="absolute -left-8 top-10 h-24 w-24 rounded-full bg-white/5" aria-hidden />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-400"><Syringe className="h-3.5 w-3.5" /> Vaccine calendar</p>
            <h3 className="font-display text-xl font-extrabold sm:text-2xl">{monthLabel}</h3>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button onClick={() => shift(-1)} aria-label="Previous month" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 active:scale-90"><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={goToday} className="rounded-full bg-white/10 px-3 py-2 text-xs font-semibold transition hover:bg-white/20 active:scale-95">Today</button>
            <button onClick={() => shift(1)} aria-label="Next month" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 active:scale-90"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
        <p className="relative mt-3 pb-10 text-sm text-ink-300">{nextText}</p>
      </div>
      <svg viewBox="0 0 400 44" preserveAspectRatio="none" className="-mt-px block h-9 w-full text-ink-900" aria-hidden>
        <path d="M0 0H400V8C320 46 80 46 0 8Z" fill="currentColor" />
      </svg>

      {/* Month grid */}
      <div className="-mt-3 px-3 pb-5 sm:px-6">
        <div className="mb-1 grid grid-cols-7 text-center text-xs font-bold text-ink-300">
          {WEEK.map((d, i) => <span key={i} className="py-1">{d}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1
            const date = toISO(cursor.y, cursor.m, day)
            const list = byDate.get(date) ?? []
            const pending = list.filter((v) => !v.givenDate)
            const worst = pending.reduce<Pending | null>((w, v) => {
              const s = vaccineStatus(v) as Pending
              return !w || RANK[s] > RANK[w] ? s : w
            }, null)
            const allDone = list.length > 0 && pending.length === 0
            const isToday = date === today
            const isSel = date === selected
            const label = `${formatDate(date)}${list.length ? `, ${list.map((v) => v.name).join(', ')}` : ''}`

            return (
              <button
                key={date}
                onClick={() => { setSelected(date); onDateClick?.(date) }}
                aria-label={label}
                aria-pressed={isSel}
                className="relative flex h-14 flex-col items-center justify-end pb-1 outline-none"
              >
                <span
                  className={[
                    'relative grid h-9 w-9 place-items-center rounded-full text-sm font-semibold transition active:scale-90',
                    worst ? TONE[worst].circle : allDone ? 'bg-leaf-100 text-leaf-600' : 'text-ink-800 hover:bg-ink-50',
                    isToday ? 'border-2 border-brand-500' : '',
                    isSel ? 'ring-2 ring-ink-900 ring-offset-1' : '',
                  ].join(' ')}
                >
                  {day}
                  {allDone && <span className="absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-leaf-500 text-white"><Check className="h-2.5 w-2.5" strokeWidth={3} /></span>}
                  {list.length > 1 && <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-[1rem] place-items-center rounded-full bg-ink-900 px-1 text-[10px] font-bold text-white">{list.length}</span>}
                </span>
                {worst && <StuckSyringe liquid={TONE[worst].liquid} delay={(day % 7) * 160} />}
              </button>
            )
          })}
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
          {([['bg-red-400', 'Overdue'], ['bg-amber-400', 'Due soon'], ['bg-sky-400', 'Upcoming'], ['bg-leaf-500', 'Done']] as const).map(([c, t]) => (
            <span key={t} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-full ${c}`} />{t}</span>
          ))}
        </div>

        {/* Selected day */}
        <div className="mt-4 rounded-2xl bg-ink-50 p-4">
          <p className="text-sm font-bold">{formatDate(selected)}</p>
          {selectedList.length === 0 ? (
            <p className="mt-1 text-sm text-ink-500">No vaccines on this day.</p>
          ) : (
            <ul className="mt-2 grid gap-2">
              {selectedList.map((v) => {
                const s = vaccineStatus(v)
                return (
                  <li key={v.id} className="flex items-center gap-3 text-sm">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${s === 'done' ? 'bg-leaf-100 text-leaf-600' : TONE[s].circle}`}>
                      {s === 'done' ? <Check className="h-4 w-4" /> : <Syringe className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-semibold">{v.name}</span>
                    <span className={`chip ${s === 'done' ? 'bg-leaf-100 text-leaf-600' : TONE[s].chip}`}>{s === 'done' ? 'Done' : TONE[s].label}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
