import { useState, type FormEvent } from 'react'
import {
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardList,
  Download,
  Egg,
  Folder,
  FolderOpen,
  Milk,
  Minus,
  PawPrint,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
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
} from '../../lib/farmActivities'

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
const formatQty = (n: number) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(Number.isFinite(n) ? n : 0)

const inputNum = (value: string) => {
  if (value.trim() === '') return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

const nowTime = () => {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

type EntryPatch = Parameters<ReturnType<typeof useFarmActivities>['updateEntry']>[2]

export default function ActivityTracker() {
  const { user } = useAuth()
  const toast = useToast()
  const userId = user?.id ?? ''
  const { activities, addActivity, renameActivity, deleteActivity, addEntry, updateEntry, removeEntry } = useFarmActivities(userId)
  const [addOpen, setAddOpen] = useState(false)
  const [newType, setNewType] = useState<FarmAnimalType | ''>('')
  const [deleting, setDeleting] = useState<FarmActivity | null>(null)

  const today = todayISO()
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

  return (
    <div className="container-x py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-end gap-2">
        <button type="button" className="btn-ghost px-4 py-2.5" onClick={exportCsv} disabled={totalEntries === 0} title={totalEntries === 0 ? 'Add an entry first' : 'Export all entries as CSV'}>
          <Download className="h-4 w-4" /> Export CSV
        </button>
        <button type="button" className="btn-primary px-4 py-2.5" onClick={() => { setNewType(''); setAddOpen(true) }}>
          <Plus className="h-4 w-4" /> Add Activity
        </button>
      </div>

      <div className="grid gap-3">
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
              onUpdateEntry={updateEntry}
              onRemoveEntry={removeEntry}
            />
          ))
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
  onUpdateEntry: (activityId: string, entryId: string, patch: EntryPatch) => void
  onRemoveEntry: (activityId: string, entryId: string) => void
}

function ActivityCard({ activity, userId, onRename, onDelete, onAddEntry, onUpdateEntry, onRemoveEntry }: ActivityCardProps) {
  const toast = useToast()
  const option = findAnimalOption(activity.animalType)
  const [open, setOpen] = useState(false)
  const [recordOpen, setRecordOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<FarmActivityEntry | null>(null)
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
  const openAddRecord = () => {
    setEditingEntry(null)
    setRecordOpen(true)
  }
  const openEditRecord = (entry: FarmActivityEntry) => {
    setEditingEntry(entry)
    setRecordOpen(true)
  }
  const closeRecordModal = () => {
    setRecordOpen(false)
    setEditingEntry(null)
  }
  const recordAction = editingEntry ? 'Edit' : 'Add'
  const recordTitle = option.kind === 'milk'
    ? `${recordAction} milk record · ${activity.name}`
    : option.kind === 'egg'
      ? `${recordAction} egg record · ${activity.name}`
      : `${recordAction} livestock record · ${activity.name}`

  return (
    <section
      className={`animate-fade-up overflow-hidden rounded-3xl border bg-white transition ${
        open ? 'border-brand-300 shadow-lg shadow-brand-500/10' : 'border-brand-100 shadow-sm'
      }`}
    >
      {renaming ? (
        <div className="grid gap-1.5 p-4">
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
            <button type="button" className="rounded-xl bg-brand-600 p-2.5 text-white transition hover:bg-brand-700" onClick={saveRename} aria-label="Save activity name">
              <Check className="h-4 w-4" />
            </button>
            <button type="button" className="rounded-xl p-2.5 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900" onClick={() => setRenaming(false)} aria-label="Cancel rename">
              <X className="h-4 w-4" />
            </button>
          </div>
          {renameError && <p className="text-xs font-medium text-red-600" role="alert">{renameError}</p>}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2 p-3 sm:flex-nowrap sm:p-4">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls={`activity-records-${activity.id}`}
            aria-label={`${open ? 'Close' : 'Open'} ${activity.name} folder`}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-1.5 text-left transition hover:bg-ink-50"
          >
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl leading-none ring-1 transition ${
              open ? 'bg-brand-50 ring-brand-200' : 'bg-ink-50 ring-ink-100'
            }`} aria-hidden>
              {option.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-2">
                <h2 className="truncate text-lg font-bold sm:text-xl">{activity.name}</h2>
              </div>
              <p className="mt-0.5 truncate text-xs text-ink-500">{option.label} · {option.native} · {kindLabel(option.kind)}</p>
              <p className="mt-1 truncate text-xs font-semibold text-brand-700">{running}</p>
            </div>
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-ink-50 px-2 py-1 text-xs font-semibold text-ink-500">
              {open ? <FolderOpen className="h-4 w-4 text-brand-500" /> : <Folder className="h-4 w-4" />}
              <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
            </span>
          </button>
          <div className="flex shrink-0 items-center gap-1 self-start sm:self-center">
            <button type="button" onClick={startRename} className="rounded-lg p-2 text-ink-400 transition hover:bg-ink-50 hover:text-ink-900" aria-label={`Rename ${activity.name}`} title="Rename activity">
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="rounded-lg p-2 text-ink-400 transition hover:bg-red-50 hover:text-red-600"
              aria-label={`Delete ${activity.name}`}
              title="Delete activity"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {open && !renaming && (
        <div id={`activity-records-${activity.id}`} className="animate-slide-down border-t border-brand-100 bg-brand-50/40 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-ink-800">Records</h3>
              {totalExpense > 0 && (
                <p className="mt-0.5 text-xs text-ink-500">
                  Expenses: {money(totalExpense)} · Net: {money(totalRevenue - totalExpense)}
                </p>
              )}
            </div>
            <button type="button" className="btn-primary px-4 py-2" onClick={openAddRecord}>
              <Plus className="h-4 w-4" /> Add Record
            </button>
          </div>
          {entries.length === 0 ? (
            <p className="rounded-2xl border border-ink-100 bg-white px-4 py-3 text-sm text-ink-500">
              No records yet. Click Add Record to log your first entry.
            </p>
          ) : (
            <ul className="grid gap-2">
              {entries.map((entry) => (
                <EntryRow
                  key={entry.id}
                  entry={entry}
                  kind={option.kind}
                  activityName={activity.name}
                  onEdit={() => openEditRecord(entry)}
                  onDelete={() => {
                    onRemoveEntry(activity.id, entry.id)
                    toast('Entry removed')
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      )}

      <Modal
        open={recordOpen}
        onClose={closeRecordModal}
        title={recordTitle}
      >
        {recordOpen && option.kind === 'milk' && (
          <MilkForm
            key={editingEntry?.id ?? 'new'}
            userId={userId}
            activityName={activity.name}
            entry={editingEntry}
            onAdd={onAdd}
            onUpdate={(patch) => { if (editingEntry) onUpdateEntry(activity.id, editingEntry.id, patch) }}
            onSaved={closeRecordModal}
          />
        )}
        {recordOpen && option.kind === 'egg' && (
          <EggForm
            key={editingEntry?.id ?? 'new'}
            userId={userId}
            entry={editingEntry}
            onAdd={onAdd}
            onUpdate={(patch) => { if (editingEntry) onUpdateEntry(activity.id, editingEntry.id, patch) }}
            onSaved={closeRecordModal}
          />
        )}
        {recordOpen && option.kind === 'livestock' && (
          <LivestockForm
            key={editingEntry?.id ?? 'new'}
            entry={editingEntry}
            onAdd={onAdd}
            onUpdate={(patch) => { if (editingEntry) onUpdateEntry(activity.id, editingEntry.id, patch) }}
            onSaved={closeRecordModal}
          />
        )}
      </Modal>
    </section>
  )
}

interface EntryRowProps {
  entry: FarmActivityEntry
  kind: ReturnType<typeof findAnimalOption>['kind']
  activityName: string
  onEdit: () => void
  onDelete: () => void
}

function EntryRow({ entry, kind, activityName, onEdit, onDelete }: EntryRowProps) {
  const title = kind === 'milk'
    ? `${entry.animalName || activityName || 'Cow'} · ${formatQty(entryLitres(entry))} L`
    : kind === 'egg'
      ? `${entry.variant ?? 'Poultry'} · ${entry.eggCount ?? 0} eggs`
      : `${entry.count ?? 0} count`
  const detail = kind === 'milk'
    ? `@ ${money(entry.pricePerLitre ?? 0)}/L`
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
            <CalendarDays className="h-3.5 w-3.5" /> {formatDate(entry.date)}{entry.time ? ` · ${entry.time}` : ''}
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
      <div className="flex items-center gap-1">
        <span className="mr-1 font-display text-base font-extrabold text-ink-900">{money(entry.revenue)}</span>
        <button
          type="button"
          onClick={onEdit}
          className="rounded-lg p-2 text-ink-400 transition hover:bg-ink-50 hover:text-ink-900"
          aria-label={`Edit entry from ${formatDate(entry.date)}`}
          title="Edit entry"
        >
          <Pencil className="h-4 w-4" />
        </button>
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
  time: string
  animalName?: string
  litres?: number
  morningLitres?: number
  eveningLitres?: number
  pricePerLitre?: number
  revenue: number
  cost?: number
}

const LITRE_PRESETS = [
  { label: '250 ml', litres: 0.25 },
  { label: '500 ml', litres: 0.5 },
  { label: '750 ml', litres: 0.75 },
  { label: '1 L', litres: 1 },
  { label: '1.5 L', litres: 1.5 },
  { label: '2 L', litres: 2 },
]

function LitresStepper({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const current = inputNum(value) ?? 0
  const step = (delta: number) => {
    const next = Math.max(0, round2(current + delta))
    onChange(next <= 0 ? '' : String(next))
  }
  const handleInput = (raw: string) => {
    if (raw === '' || Number(raw) >= 0) onChange(raw)
  }

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white p-1 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15">
        <button
          type="button"
          onClick={() => step(-0.5)}
          disabled={current <= 0}
          aria-label={`Decrease ${label}`}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink-50 text-ink-800 transition hover:bg-ink-100 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="h-4 w-4" />
        </button>
        <div className="flex min-w-0 flex-1 items-center justify-center gap-1">
          <input
            type="number"
            min={0}
            step="0.5"
            inputMode="decimal"
            value={value}
            onChange={(e) => handleInput(e.target.value)}
            placeholder="0"
            className="w-16 appearance-none bg-transparent text-center font-display text-base font-extrabold text-ink-900 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <span className="text-sm font-bold text-ink-500" aria-hidden>L</span>
        </div>
        <button
          type="button"
          onClick={() => step(0.5)}
          aria-label={`Increase ${label}`}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 transition hover:bg-brand-100 active:scale-90"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {LITRE_PRESETS.map((preset) => {
          const active = value.trim() !== '' && Math.abs(current - preset.litres) < 0.001
          return (
            <button
              key={preset.label}
              type="button"
              aria-label={`${label} ${preset.label}`}
              aria-pressed={active}
              onClick={() => onChange(String(preset.litres))}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition active:scale-95 ${
                active
                  ? 'bg-brand-500 text-white shadow-sm shadow-brand-500/25'
                  : 'bg-white text-ink-700 ring-1 ring-ink-200 hover:ring-brand-300'
              }`}
            >
              {preset.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function MilkForm({ userId, activityName, entry, onAdd, onUpdate, onSaved }: {
  userId: string
  activityName: string
  entry?: FarmActivityEntry | null
  onAdd: (input: MilkEntryInput) => void
  onUpdate: (input: EntryPatch) => void
  onSaved?: () => void
}) {
  const toast = useToast()
  const editing = Boolean(entry)
  const saved = readSavedPrice(userId, 'milk')
  const initialLitres = entry ? entryLitres(entry) : 0
  const [litres, setLitres] = useState(initialLitres > 0 ? String(initialLitres) : '')
  const [price, setPrice] = useState(entry ? (entry.pricePerLitre !== undefined ? String(entry.pricePerLitre) : '') : saved)
  const [alwaysPrice, setAlwaysPrice] = useState(Boolean(saved))
  const [date, setDate] = useState(entry?.date ?? todayISO())
  const [time, setTime] = useState(entry?.time ?? (entry ? '' : nowTime()))
  const [error, setError] = useState('')

  const litresNum = inputNum(litres) ?? 0
  const priceNum = inputNum(price) ?? 0
  const previewRevenue = round2(litresNum * priceNum)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError('Choose a date for this entry.')
    if (!TIME_PATTERN.test(time)) return setError('Choose a time for this entry.')
    if (litresNum <= 0) return setError('Enter litres for this entry.')
    if (priceNum <= 0) return setError('Enter the price per litre.')

    savePrice(userId, 'milk', alwaysPrice ? String(priceNum) : '')
    const payload: MilkEntryInput = {
      date,
      time,
      animalName: activityName.trim() || entry?.animalName || 'Cow',
      litres: litresNum,
      morningLitres: undefined,
      eveningLitres: undefined,
      pricePerLitre: priceNum,
      revenue: previewRevenue,
      cost: undefined,
    }
    if (editing) {
      onUpdate(payload)
      toast(`Milk entry updated for ${formatDate(date)}`)
    } else {
      onAdd(payload)
      toast(`Milk entry saved for ${formatDate(date)}`)
    }
    setError('')
    onSaved?.()
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date">
          <input type="date" className="input" value={date} onChange={(e) => { setDate(e.target.value); setError('') }} />
        </Field>
        <Field label="Time">
          <input type="time" className="input" value={time} onChange={(e) => { setTime(e.target.value); setError('') }} />
        </Field>
        <Field label="Litres" className="sm:col-span-2">
          <LitresStepper label="Litres" value={litres} onChange={(value) => { setLitres(value); setError('') }} />
        </Field>
        <Field label="Price per litre (₹)" className="sm:col-span-2">
          <input type="number" min={0} step="0.5" inputMode="decimal" className="input" value={price} onChange={(e) => { setPrice(e.target.value); setError('') }} placeholder="e.g. 45" />
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-700">
          <input type="checkbox" className="h-4 w-4 accent-brand-500" checked={alwaysPrice} onChange={(e) => setAlwaysPrice(e.target.checked)} />
          Always use this price
        </label>
        {litresNum > 0 && priceNum > 0 && (
          <p className="text-xs font-semibold text-brand-700">
            {formatQty(litresNum)} L × {money(priceNum)} = {money(previewRevenue)}
          </p>
        )}
      </div>
      {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700" role="alert">{error}</p>}
      <div className="flex justify-end">
        <button type="submit" className="btn-primary">
          {editing ? <><Check className="h-4 w-4" /> Save changes</> : <><Plus className="h-4 w-4" /> Add milk entry</>}
        </button>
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

function EggForm({ userId, entry, onAdd, onUpdate, onSaved }: {
  userId: string
  entry?: FarmActivityEntry | null
  onAdd: (input: EggEntryInput) => void
  onUpdate: (input: EntryPatch) => void
  onSaved?: () => void
}) {
  const toast = useToast()
  const editing = Boolean(entry)
  const saved = readSavedPrice(userId, 'egg')
  const [variant, setVariant] = useState<PoultryVariant>(entry?.variant ?? POULTRY_VARIANTS[0])
  const [eggCount, setEggCount] = useState(entry?.eggCount !== undefined ? String(entry.eggCount) : '')
  const [price, setPrice] = useState(entry ? (entry.pricePerEgg !== undefined ? String(entry.pricePerEgg) : '') : saved)
  const [alwaysPrice, setAlwaysPrice] = useState(Boolean(saved))
  const [date, setDate] = useState(entry?.date ?? todayISO())
  const [cost, setCost] = useState(entry?.cost !== undefined ? String(entry.cost) : '')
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
    const payload: EggEntryInput = {
      date,
      variant,
      eggCount: countNum,
      pricePerEgg: priceNum,
      revenue: previewRevenue,
      cost: costNum && costNum > 0 ? costNum : undefined,
    }
    if (editing) {
      onUpdate(payload)
      toast(`Egg entry updated for ${formatDate(date)}`)
    } else {
      onAdd(payload)
      toast(`Egg entry saved for ${formatDate(date)}`)
    }
    setError('')
    onSaved?.()
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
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
        <button type="submit" className="btn-primary">
          {editing ? <><Check className="h-4 w-4" /> Save changes</> : <><Plus className="h-4 w-4" /> Add egg entry</>}
        </button>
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

function LivestockForm({ entry, onAdd, onUpdate, onSaved }: {
  entry?: FarmActivityEntry | null
  onAdd: (input: LivestockEntryInput) => void
  onUpdate: (input: EntryPatch) => void
  onSaved?: () => void
}) {
  const toast = useToast()
  const editing = Boolean(entry)
  const [date, setDate] = useState(entry?.date ?? todayISO())
  const [count, setCount] = useState(entry ? String(entry.count ?? 0) : '1')
  const [notes, setNotes] = useState(entry?.notes ?? '')
  const [revenue, setRevenue] = useState(entry ? String(entry.revenue ?? '') : '')
  const [cost, setCost] = useState(entry?.cost !== undefined ? String(entry.cost) : '')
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

    const payload: LivestockEntryInput = {
      date,
      count: countNum ?? 0,
      notes: notes.trim() || undefined,
      revenue: round2(revenueNum ?? 0),
      cost: costNum && costNum > 0 ? costNum : undefined,
    }
    if (editing) {
      onUpdate(payload)
      toast(`Log entry updated for ${formatDate(date)}`)
    } else {
      onAdd(payload)
      toast(`Log entry saved for ${formatDate(date)}`)
    }
    setError('')
    onSaved?.()
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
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
        <button type="submit" className="btn-primary">
          {editing ? <><Check className="h-4 w-4" /> Save changes</> : <><Plus className="h-4 w-4" /> Add log entry</>}
        </button>
      </div>
    </form>
  )
}
