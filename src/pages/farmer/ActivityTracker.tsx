import { useState, type FormEvent } from 'react'
import {
  CalendarDays,
  Check,
  ClipboardList,
  Download,
  Egg,
  IndianRupee,
  Milk,
  PawPrint,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import EmptyState from '../../components/EmptyState'
import Modal from '../../components/Modal'
import Field from '../../components/Field'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useFarmActivities } from '../../hooks/useFarmActivities'
import type { FarmActivity, FarmActivityEntry, FarmAnimalType, PoultryVariant } from '../../types'
import { formatDate, todayISO } from '../../lib/utils'
import {
  FARM_ANIMAL_OPTIONS,
  POULTRY_VARIANTS,
  activitiesToCsv,
  downloadCsv,
  entryLitres,
  entryNet,
  findAnimalOption,
  kindLabel,
  money,
  readSavedPrice,
  savePrice,
  summarizeActivities,
} from '../../lib/farmActivities'

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
const formatQty = (n: number) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(Number.isFinite(n) ? n : 0)

const inputNum = (value: string) => {
  if (value.trim() === '') return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

export default function ActivityTracker() {
  const { user } = useAuth()
  const toast = useToast()
  const userId = user?.id ?? ''
  const { activities, addActivity, renameActivity, deleteActivity, addEntry, removeEntry } = useFarmActivities(userId)
  const [addOpen, setAddOpen] = useState(false)
  const [newType, setNewType] = useState<FarmAnimalType | ''>('')
  const [deleting, setDeleting] = useState<FarmActivity | null>(null)

  const today = todayISO()
  const summary = summarizeActivities(activities, today)
  const totalEntries = activities.reduce((total, activity) => total + activity.entries.length, 0)

  if (!user) return null

  const createActivity = (e: FormEvent) => {
    e.preventDefault()
    if (!newType) return
    const activity = addActivity(newType)
    setAddOpen(false)
    setNewType('')
    toast(`${activity.name} added`)
  }

  const exportCsv = () => {
    if (totalEntries === 0) return
    downloadCsv(`vetzora-farm-activity-${today}.csv`, activitiesToCsv(activities))
    toast(`Exported ${totalEntries} ${totalEntries === 1 ? 'entry' : 'entries'} to CSV`)
  }

  const productionToday = [
    summary.todayLitres > 0 ? `${formatQty(summary.todayLitres)} L milk` : '',
    summary.todayEggs > 0 ? `${summary.todayEggs} eggs` : '',
  ].filter(Boolean).join(' · ')

  const cards: { label: string; value: string; sub: string; icon: LucideIcon; tone: string }[] = [
    {
      label: "Today's total",
      value: money(summary.todayRevenue),
      sub: summary.todayEntries === 0
        ? 'No entries logged today'
        : productionToday || `${summary.todayEntries} ${summary.todayEntries === 1 ? 'entry' : 'entries'} logged`,
      icon: TrendingUp,
      tone: 'bg-brand-100 text-brand-700',
    },
    {
      label: "This month's litres / eggs",
      value: `${formatQty(summary.monthLitres)} L · ${summary.monthEggs} eggs`,
      sub: `${summary.monthEntries} ${summary.monthEntries === 1 ? 'entry' : 'entries'} this month`,
      icon: Milk,
      tone: 'bg-sky-100 text-sky-700',
    },
    {
      label: 'Estimated monthly revenue',
      value: money(summary.estimatedMonthlyRevenue),
      sub: `Gross projection · ${money(summary.monthRevenue)} so far this month`,
      icon: IndianRupee,
      tone: 'bg-leaf-100 text-leaf-600',
    },
    {
      label: 'Estimated net profit',
      value: money(summary.estimatedMonthlyNet),
      sub: summary.monthCost > 0
        ? `After ${money(summary.monthCost)} feed / expenses this month`
        : 'No feed / expenses logged this month',
      icon: Wallet,
      tone: 'bg-amber-100 text-amber-700',
    },
  ]

  return (
    <div className="container-x py-10">
      <PageHeader
        icon={ClipboardList}
        title="Activity Tracker"
        subtitle="Log daily milk, eggs and livestock work. Every entry is dated and saved to your account."
        action={(
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-ghost px-4 py-2.5" onClick={exportCsv} disabled={totalEntries === 0} title={totalEntries === 0 ? 'Add an entry first' : 'Export all entries as CSV'}>
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button type="button" className="btn-primary px-4 py-2.5" onClick={() => { setNewType(''); setAddOpen(true) }}>
              <Plus className="h-4 w-4" /> Add Activity
            </button>
          </div>
        )}
      />

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {cards.map((card, i) => (
          <div key={card.label} style={{ animationDelay: `${i * 50}ms` }} className="card min-w-0 animate-fade-up p-4">
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${card.tone}`}>
              <card.icon className="h-5 w-5" />
            </span>
            <p className="mt-3 break-words font-display text-2xl font-extrabold leading-tight">{card.value}</p>
            <p className="mt-1.5 text-sm font-semibold text-ink-800">{card.label}</p>
            <p className="mt-0.5 text-xs leading-snug text-ink-500">{card.sub}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-500">
        Monthly estimates use this month&rsquo;s daily average. Add an optional feed or expense cost to any entry to see gross vs net profit.
      </p>

      <div className="mt-8 grid gap-5">
        {activities.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No activities yet"
            text="Tap Add Activity, choose an animal type, and start logging milk, eggs or farm work."
            action={<button type="button" className="btn-primary" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Add Activity</button>}
          />
        ) : (
          activities.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              userId={userId}
              onRename={renameActivity}
              onDelete={() => setDeleting(activity)}
              onAddEntry={addEntry}
              onRemoveEntry={removeEntry}
            />
          ))
        )}

        {activities.length > 0 && (
          <button
            type="button"
            onClick={() => { setNewType(''); setAddOpen(true) }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink-200 bg-white/60 px-4 py-4 text-sm font-semibold text-ink-600 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700"
          >
            <Plus className="h-4 w-4" /> Add another activity
          </button>
        )}
      </div>

      <Modal open={addOpen} onClose={() => { setAddOpen(false); setNewType('') }} title="Add Activity">
        <form onSubmit={createActivity} className="grid gap-4">
          <div>
            <p className="label" id="farm-animal-type-label">Choose animal type</p>
            <div className="mt-1 grid max-h-[24rem] gap-2 overflow-y-auto pr-1 sm:grid-cols-2" role="radiogroup" aria-labelledby="farm-animal-type-label">
              {FARM_ANIMAL_OPTIONS.map((animal) => {
                const selected = newType === animal.key
                return (
                  <button
                    key={animal.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setNewType(animal.key)}
                    className={`flex items-start gap-3 rounded-2xl border p-3 text-left transition ${
                      selected
                        ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/20'
                        : 'border-ink-200 bg-white hover:border-brand-300 hover:bg-ink-50'
                    }`}
                  >
                    <span className="text-2xl leading-none" aria-hidden>{animal.emoji}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-ink-900">{animal.label}</span>
                      <span className="block text-xs leading-snug text-ink-500">{animal.native}</span>
                      <span className="mt-1 inline-block text-[10px] font-semibold uppercase tracking-wide text-brand-600">{kindLabel(animal.kind)}</span>
                    </span>
                    {selected && <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" className="btn-ghost" onClick={() => { setAddOpen(false); setNewType('') }}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={!newType}>
              <Plus className="h-4 w-4" /> Create activity
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title="Delete this activity?">
        <p className="text-sm text-ink-700">
          This removes <span className="font-semibold text-ink-900">{deleting?.name}</span> and all of its logged entries. This cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={() => setDeleting(null)}>Keep activity</button>
          <button
            type="button"
            className="btn bg-red-600 text-white hover:bg-red-700"
            onClick={() => {
              if (deleting) {
                deleteActivity(deleting.id)
                toast(`${deleting.name} deleted`)
              }
              setDeleting(null)
            }}
          >
            Delete activity
          </button>
        </div>
      </Modal>
    </div>
  )
}

interface ActivityCardProps {
  activity: FarmActivity
  userId: string
  onRename: (id: string, name: string) => void
  onDelete: () => void
  onAddEntry: (activityId: string, entry: Parameters<ReturnType<typeof useFarmActivities>['addEntry']>[1]) => FarmActivityEntry
  onRemoveEntry: (activityId: string, entryId: string) => void
}

function ActivityCard({ activity, userId, onRename, onDelete, onAddEntry, onRemoveEntry }: ActivityCardProps) {
  const toast = useToast()
  const option = findAnimalOption(activity.animalType)
  const [renaming, setRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState(activity.name)
  const [renameError, setRenameError] = useState('')

  const entries = [...activity.entries].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  const totalRevenue = entries.reduce((sum, entry) => sum + entry.revenue, 0)
  const totalLitres = entries.reduce((sum, entry) => sum + entryLitres(entry), 0)
  const totalEggs = entries.reduce((sum, entry) => sum + (entry.eggCount ?? 0), 0)
  const totalCount = entries.reduce((sum, entry) => sum + (entry.count ?? 0), 0)
  const totalExpense = entries.reduce((sum, entry) => sum + (entry.cost ?? 0), 0)

  const running = option.kind === 'milk'
    ? `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} · ${formatQty(totalLitres)} L · ${money(totalRevenue)}`
    : option.kind === 'egg'
      ? `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} · ${totalEggs} eggs · ${money(totalRevenue)}`
      : `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} · ${formatQty(totalCount)} count · ${money(totalRevenue)} revenue`

  const startRename = () => {
    setRenameValue(activity.name)
    setRenameError('')
    setRenaming(true)
  }

  const saveRename = () => {
    const clean = renameValue.trim()
    if (!clean) {
      setRenameError('Enter an activity name.')
      return
    }
    onRename(activity.id, clean)
    setRenaming(false)
    toast('Activity renamed')
  }

  const onAdd = (input: Parameters<ActivityCardProps['onAddEntry']>[1]) => onAddEntry(activity.id, input)

  return (
    <section className="card animate-fade-up p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 pb-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-2xl leading-none ring-1 ring-brand-100" aria-hidden>
            {option.emoji}
          </span>
          <div className="min-w-0 flex-1">
            {renaming ? (
              <div className="grid gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    className="input min-w-0 flex-1 py-2"
                    value={renameValue}
                    onChange={(e) => { setRenameValue(e.target.value); setRenameError('') }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') { e.preventDefault(); saveRename() }
                      if (e.key === 'Escape') setRenaming(false)
                    }}
                    aria-label="Activity name"
                    maxLength={80}
                    autoFocus
                  />
                  <button type="button" className="rounded-xl bg-ink-900 p-2.5 text-white transition hover:bg-ink-800" onClick={saveRename} aria-label="Save activity name">
                    <Check className="h-4 w-4" />
                  </button>
                  <button type="button" className="rounded-xl p-2.5 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900" onClick={() => setRenaming(false)} aria-label="Cancel rename">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {renameError && <p className="text-xs font-medium text-red-600" role="alert">{renameError}</p>}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="truncate text-lg font-bold sm:text-xl">{activity.name}</h2>
                <button type="button" onClick={startRename} className="rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-50 hover:text-ink-900" aria-label={`Rename ${activity.name}`} title="Rename activity">
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
            )}
            <p className="mt-0.5 text-xs text-ink-500">{option.label} · {option.native} · {kindLabel(option.kind)}</p>
            <p className="mt-1 text-xs font-semibold text-brand-700">{running}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="rounded-xl p-2.5 text-ink-400 transition hover:bg-red-50 hover:text-red-600"
          aria-label={`Delete ${activity.name}`}
          title="Delete activity"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </header>

      <div className="mt-4 grid gap-5">
        {option.kind === 'milk' && <MilkForm userId={userId} onAdd={onAdd} />}
        {option.kind === 'egg' && <EggForm userId={userId} onAdd={onAdd} />}
        {option.kind === 'livestock' && <LivestockForm onAdd={onAdd} />}

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-ink-800">Logged entries</h3>
            {totalExpense > 0 && <span className="text-xs text-ink-500">Expenses: {money(totalExpense)} · Net: {money(totalRevenue - totalExpense)}</span>}
          </div>
          {entries.length === 0 ? (
            <p className="rounded-2xl bg-ink-50 px-4 py-3 text-sm text-ink-500">No entries yet. Add your first entry above.</p>
          ) : (
            <ul className="grid gap-2">
              {entries.map((entry) => (
                <EntryRow
                  key={entry.id}
                  entry={entry}
                  kind={option.kind}
                  onDelete={() => {
                    onRemoveEntry(activity.id, entry.id)
                    toast('Entry removed')
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

function EntryRow({ entry, kind, onDelete }: { entry: FarmActivityEntry; kind: ReturnType<typeof findAnimalOption>['kind']; onDelete: () => void }) {
  const title = kind === 'milk'
    ? `${entry.animalName || 'Cow'} · ${formatQty(entryLitres(entry))} L`
    : kind === 'egg'
      ? `${entry.variant ?? 'Poultry'} · ${entry.eggCount ?? 0} eggs`
      : `${entry.count ?? 0} count`
  const detail = kind === 'milk'
    ? `Morning ${formatQty(entry.morningLitres ?? 0)} L + Evening ${formatQty(entry.eveningLitres ?? 0)} L @ ${money(entry.pricePerLitre ?? 0)}/L`
    : kind === 'egg'
      ? `${entry.eggCount ?? 0} eggs @ ${money(entry.pricePerEgg ?? 0)}/egg`
      : (entry.notes || 'Livestock log entry')

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-ink-100 bg-white px-3.5 py-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink-50 text-ink-600">
        {kind === 'milk' ? <Milk className="h-4 w-4" /> : kind === 'egg' ? <Egg className="h-4 w-4" /> : <PawPrint className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-ink-900">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-500">
            <CalendarDays className="h-3.5 w-3.5" /> {formatDate(entry.date)}
          </span>
          <span>{title}</span>
        </p>
        <p className="mt-0.5 break-words text-xs text-ink-500">{detail}</p>
        {(entry.cost ?? 0) > 0 && (
          <p className="mt-0.5 text-xs text-ink-500">
            Feed / expense {money(entry.cost ?? 0)} · Net {money(entryNet(entry))}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className="font-display text-base font-extrabold text-ink-900">{money(entry.revenue)}</span>
        <button
          type="button"
          onClick={onDelete}
          className="rounded-lg p-2 text-ink-400 transition hover:bg-red-50 hover:text-red-600"
          aria-label={`Delete entry from ${formatDate(entry.date)}`}
          title="Delete entry"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  )
}

interface MilkEntryInput {
  date: string
  animalName?: string
  morningLitres?: number
  eveningLitres?: number
  pricePerLitre?: number
  revenue: number
  cost?: number
}

function MilkForm({ userId, onAdd }: { userId: string; onAdd: (input: MilkEntryInput) => void }) {
  const toast = useToast()
  const saved = readSavedPrice(userId, 'milk')
  const [animalName, setAnimalName] = useState('')
  const [morning, setMorning] = useState('')
  const [evening, setEvening] = useState('')
  const [price, setPrice] = useState(saved)
  const [alwaysPrice, setAlwaysPrice] = useState(Boolean(saved))
  const [date, setDate] = useState(todayISO())
  const [cost, setCost] = useState('')
  const [error, setError] = useState('')

  const morningNum = inputNum(morning) ?? 0
  const eveningNum = inputNum(evening) ?? 0
  const priceNum = inputNum(price) ?? 0
  const totalLitres = round2(morningNum + eveningNum)
  const previewRevenue = round2(totalLitres * priceNum)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!animalName.trim()) return setError('Enter the animal name.')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError('Choose a date for this entry.')
    if (totalLitres <= 0) return setError('Enter morning or evening litres.')
    if (priceNum <= 0) return setError('Enter the price per litre.')
    const costNum = inputNum(cost)
    if (cost.trim() !== '' && (costNum === undefined || costNum < 0)) return setError('Enter a valid feed or expense amount.')

    savePrice(userId, 'milk', alwaysPrice ? String(priceNum) : '')
    const revenue = round2(totalLitres * priceNum)
    onAdd({
      date,
      animalName: animalName.trim(),
      morningLitres: morningNum,
      eveningLitres: eveningNum,
      pricePerLitre: priceNum,
      revenue,
      cost: costNum && costNum > 0 ? costNum : undefined,
    })
    toast(`Milk entry saved for ${formatDate(date)}`)
    setMorning('')
    setEvening('')
    setCost('')
    setError('')
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl bg-ink-50/60 p-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Animal name">
          <input className="input" value={animalName} onChange={(e) => { setAnimalName(e.target.value); setError('') }} placeholder="e.g. Lakshmi" />
        </Field>
        <Field label="Date">
          <input type="date" className="input" value={date} onChange={(e) => { setDate(e.target.value); setError('') }} />
        </Field>
        <Field label="Morning litres">
          <input type="number" min={0} step="0.1" inputMode="decimal" className="input" value={morning} onChange={(e) => { setMorning(e.target.value); setError('') }} placeholder="0" />
        </Field>
        <Field label="Evening litres">
          <input type="number" min={0} step="0.1" inputMode="decimal" className="input" value={evening} onChange={(e) => { setEvening(e.target.value); setError('') }} placeholder="0" />
        </Field>
        <Field label="Price per litre (₹)">
          <input type="number" min={0} step="0.5" inputMode="decimal" className="input" value={price} onChange={(e) => { setPrice(e.target.value); setError('') }} placeholder="e.g. 45" />
        </Field>
        <Field label="Feed / expense (₹)" hint="Optional. Used for net profit.">
          <input type="number" min={0} step="1" inputMode="decimal" className="input" value={cost} onChange={(e) => { setCost(e.target.value); setError('') }} placeholder="Optional" />
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-700">
          <input type="checkbox" className="h-4 w-4 accent-brand-500" checked={alwaysPrice} onChange={(e) => setAlwaysPrice(e.target.checked)} />
          Always use this price
        </label>
        {totalLitres > 0 && priceNum > 0 && (
          <p className="text-xs font-semibold text-brand-700">
            {formatQty(totalLitres)} L × {money(priceNum)} = {money(previewRevenue)}
          </p>
        )}
      </div>
      {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700" role="alert">{error}</p>}
      <div className="flex justify-end">
        <button type="submit" className="btn-primary"><Plus className="h-4 w-4" /> Add milk entry</button>
      </div>
    </form>
  )
}

interface EggEntryInput {
  date: string
  variant?: PoultryVariant
  eggCount?: number
  pricePerEgg?: number
  revenue: number
  cost?: number
}

function EggForm({ userId, onAdd }: { userId: string; onAdd: (input: EggEntryInput) => void }) {
  const toast = useToast()
  const saved = readSavedPrice(userId, 'egg')
  const [variant, setVariant] = useState<PoultryVariant>(POULTRY_VARIANTS[0])
  const [eggCount, setEggCount] = useState('')
  const [price, setPrice] = useState(saved)
  const [alwaysPrice, setAlwaysPrice] = useState(Boolean(saved))
  const [date, setDate] = useState(todayISO())
  const [cost, setCost] = useState('')
  const [error, setError] = useState('')

  const countNum = inputNum(eggCount) ?? 0
  const priceNum = inputNum(price) ?? 0
  const previewRevenue = round2(countNum * priceNum)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError('Choose a date for this entry.')
    if (countNum <= 0) return setError('Enter the number of eggs.')
    if (priceNum <= 0) return setError('Enter the price per egg.')
    const costNum = inputNum(cost)
    if (cost.trim() !== '' && (costNum === undefined || costNum < 0)) return setError('Enter a valid feed or expense amount.')

    savePrice(userId, 'egg', alwaysPrice ? String(priceNum) : '')
    onAdd({
      date,
      variant,
      eggCount: countNum,
      pricePerEgg: priceNum,
      revenue: round2(countNum * priceNum),
      cost: costNum && costNum > 0 ? costNum : undefined,
    })
    toast(`Egg entry saved for ${formatDate(date)}`)
    setEggCount('')
    setCost('')
    setError('')
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl bg-ink-50/60 p-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Poultry variant">
          <select className="input" value={variant} onChange={(e) => setVariant(e.target.value as PoultryVariant)}>
            {POULTRY_VARIANTS.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </Field>
        <Field label="Date">
          <input type="date" className="input" value={date} onChange={(e) => { setDate(e.target.value); setError('') }} />
        </Field>
        <Field label="Egg count">
          <input type="number" min={1} step="1" inputMode="numeric" className="input" value={eggCount} onChange={(e) => { setEggCount(e.target.value); setError('') }} placeholder="e.g. 30" />
        </Field>
        <Field label="Price per egg (₹)">
          <input type="number" min={0} step="0.5" inputMode="decimal" className="input" value={price} onChange={(e) => { setPrice(e.target.value); setError('') }} placeholder="e.g. 6" />
        </Field>
        <Field label="Feed / expense (₹)" hint="Optional. Used for net profit.">
          <input type="number" min={0} step="1" inputMode="decimal" className="input" value={cost} onChange={(e) => { setCost(e.target.value); setError('') }} placeholder="Optional" />
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-700">
          <input type="checkbox" className="h-4 w-4 accent-brand-500" checked={alwaysPrice} onChange={(e) => setAlwaysPrice(e.target.checked)} />
          Always use this price
        </label>
        {countNum > 0 && priceNum > 0 && (
          <p className="text-xs font-semibold text-brand-700">
            {formatQty(countNum)} eggs × {money(priceNum)} = {money(previewRevenue)}
          </p>
        )}
      </div>
      {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700" role="alert">{error}</p>}
      <div className="flex justify-end">
        <button type="submit" className="btn-primary"><Plus className="h-4 w-4" /> Add egg entry</button>
      </div>
    </form>
  )
}

interface LivestockEntryInput {
  date: string
  count?: number
  notes?: string
  revenue: number
  cost?: number
}

function LivestockForm({ onAdd }: { onAdd: (input: LivestockEntryInput) => void }) {
  const toast = useToast()
  const [date, setDate] = useState(todayISO())
  const [count, setCount] = useState('1')
  const [notes, setNotes] = useState('')
  const [revenue, setRevenue] = useState('')
  const [cost, setCost] = useState('')
  const [error, setError] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError('Choose a date for this entry.')
    const countNum = inputNum(count)
    if (count.trim() !== '' && (countNum === undefined || countNum < 0)) return setError('Enter a valid count.')
    const revenueNum = inputNum(revenue)
    if (revenue.trim() !== '' && (revenueNum === undefined || revenueNum < 0)) return setError('Enter a valid revenue amount.')
    const costNum = inputNum(cost)
    if (cost.trim() !== '' && (costNum === undefined || costNum < 0)) return setError('Enter a valid expense amount.')

    onAdd({
      date,
      count: countNum ?? 0,
      notes: notes.trim() || undefined,
      revenue: round2(revenueNum ?? 0),
      cost: costNum && costNum > 0 ? costNum : undefined,
    })
    toast(`Log entry saved for ${formatDate(date)}`)
    setCount('1')
    setNotes('')
    setRevenue('')
    setCost('')
    setError('')
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl bg-ink-50/60 p-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date">
          <input type="date" className="input" value={date} onChange={(e) => { setDate(e.target.value); setError('') }} />
        </Field>
        <Field label="Count">
          <input type="number" min={0} step="1" inputMode="numeric" className="input" value={count} onChange={(e) => { setCount(e.target.value); setError('') }} placeholder="e.g. 2" />
        </Field>
        <Field label="Revenue (₹)" hint="Optional">
          <input type="number" min={0} step="1" inputMode="decimal" className="input" value={revenue} onChange={(e) => { setRevenue(e.target.value); setError('') }} placeholder="Optional" />
        </Field>
        <Field label="Feed / expense (₹)" hint="Optional">
          <input type="number" min={0} step="1" inputMode="decimal" className="input" value={cost} onChange={(e) => { setCost(e.target.value); setError('') }} placeholder="Optional" />
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          <textarea className="input min-h-20 resize-y" value={notes} onChange={(e) => { setNotes(e.target.value); setError('') }} placeholder="e.g. Health check, sale, feed used, work done" maxLength={300} />
        </Field>
      </div>
      {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700" role="alert">{error}</p>}
      <div className="flex justify-end">
        <button type="submit" className="btn-primary"><Plus className="h-4 w-4" /> Add log entry</button>
      </div>
    </form>
  )
}
