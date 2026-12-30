import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, CalendarClock, CalendarDays, Check, ClipboardList, PawPrint, Pencil, Plus, SmilePlus, Stethoscope, Trash2, X } from 'lucide-react'
import PetPicker from '../components/PetPicker'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'
import Field from '../components/Field'
import PetForm from '../components/PetForm'
import EmojiPicker from '../components/EmojiPicker'
import VaccineCalendar from '../components/VaccineCalendar'
import VaccineSuggestions from '../components/VaccineSuggestions'
import { useVaccineRules } from '../hooks/useVaccineRules'
import { hasSchedule, suggestVaccines, type Suggestion } from '../lib/schedule'
import { useAuth } from '../context/AuthContext'
import { usePets } from '../context/PetContext'
import { useToast } from '../context/ToastContext'
import { unviewedPinnedDateCount } from '../lib/calendarPins'
import type { Route } from '../hooks/useRoute'
import {
  isValidReminderTime,
  loadPreferredReminderTime,
  savePreferredReminderTime,
} from '../lib/notifications'
import { FARM_PET_TYPES } from '../data'
import type { Vaccine } from '../types'
import { daysUntil, formatDate, formatTimeLabel, todayISO, vaccineStatus, type VaccineStatus } from '../lib/utils'

const BADGE: Record<VaccineStatus, { label: (d: number) => string; cls: string }> = {
  done: { label: () => 'Done', cls: 'bg-leaf-100 text-leaf-600' },
  overdue: { label: (d) => `Overdue by ${Math.abs(d)} day${Math.abs(d) === 1 ? '' : 's'}`, cls: 'bg-red-100 text-red-700' },
  soon: { label: (d) => (d === 0 ? 'Due today' : `Due in ${d} day${d === 1 ? '' : 's'}`), cls: 'bg-amber-100 text-amber-700' },
  upcoming: { label: (d) => `Due in ${d} days`, cls: 'bg-sky-100 text-sky-700' },
}

export default function Vaccination({
  onNavigate,
  variant = 'pet',
}: {
  onNavigate: (r: Route) => void
  variant?: 'pet' | 'farm'
}) {
  const farm = variant === 'farm'
  const homeRoute: Route = farm ? 'farm-addpet' : 'addpet'
  const addLabel = farm ? 'Add Calendar Entry' : 'Add Vaccination'
  const { pets, vaccines, updatePet, addVaccine, updateVaccine, removeVaccine, unviewedPinIds, markPinsViewed } = usePets()
  const { user } = useAuth()
  const preferredTime = () => {
    const saved = loadPreferredReminderTime(user?.id)
    return isValidReminderTime(saved) ? saved : '09:00'
  }
  const toast = useToast()
  const calendarRef = useRef<HTMLDivElement>(null)
  const { rules, loading: rulesLoading } = useVaccineRules()
  const [marking, setMarking] = useState<Vaccine | null>(null)
  const [givenOn, setGivenOn] = useState(todayISO())
  const [savingDone, setSavingDone] = useState(false)
  const [petId, setPetId] = useState(pets[0]?.id ?? '')
  const [view, setView] = useState<'tracker' | 'records'>('tracker')
  const [editingPet, setEditingPet] = useState(false)
  const [pickingDate, setPickingDate] = useState(false)
  const [promptDate, setPromptDate] = useState<string | null>(null)
  const [pendingName, setPendingName] = useState('')
  const [editingVaccine, setEditingVaccine] = useState<Vaccine | null>(null)

  const pet = pets.find((p) => p.id === petId) ?? pets[0]
  const records = pet ? vaccines.filter((v) => v.petId === pet.id).sort((a, b) => a.dueDate.localeCompare(b.dueDate)) : []
  const workspaceRecordIdsKey = vaccines.map((record) => record.id).join(',')

  // Opening Calendar Records (which can switch between all pets) marks every
  // pinned entry in this workspace as viewed, clearing the badge everywhere.
  useEffect(() => {
    if (view !== 'records' || !workspaceRecordIdsKey) return
    markPinsViewed(workspaceRecordIdsKey.split(',').filter(Boolean))
  }, [view, workspaceRecordIdsKey, markPinsViewed])

  if (!pet) {
    return (
      <div className="container-x py-10">
        <EmptyState
          icon={PawPrint}
          title={farm ? 'Add a farm animal first' : 'Add a pet first'}
          text={farm ? 'Calendar entries are kept for each farm animal. Add your first animal from the Add Farm Pet tab.' : 'Vaccination records are kept for each pet. Add your first pet from the Add Pet tab.'}
          action={<button className="btn-primary" onClick={() => onNavigate(homeRoute)}>{farm ? 'Add farm animal' : 'Add a pet'}</button>}
        />
      </div>
    )
  }

  const done = records.filter((r) => r.givenDate).length
  const pct = records.length ? Math.round((done / records.length) * 100) : 0
  const circ = 2 * Math.PI * 42
  const unviewedCount = unviewedPinnedDateCount(vaccines, unviewedPinIds)

  const changePet = (id: string) => {
    setPetId(id)
    setEditingPet(false)
    setPickingDate(false)
    setPromptDate(null)
    setPendingName('')
    setEditingVaccine(null)
    setMarking(null)
  }

  const startAdd = (name = '') => {
    setPendingName(name)
    setPromptDate(null)
    setEditingVaccine(null)
    setPickingDate(true)
    toast(name ? `Select a date on the calendar for ${name}.` : `Select a date on the calendar to add an entry for ${pet.name}.`)
    window.setTimeout(() => {
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      calendarRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' })
    }, 60)
  }

  const closePrompt = () => {
    setPromptDate(null)
    setPendingName('')
  }

  const openEdit = (record: Vaccine) => {
    setPickingDate(false)
    setPromptDate(null)
    setPendingName('')
    setEditingVaccine(record)
  }

  const chooseDate = (date: string) => {
    if (pickingDate) {
      setPickingDate(false)
      setPromptDate(date)
      return
    }
    const existing = records.find((record) => record.dueDate === date)
    if (existing) {
      openEdit(existing)
    } else {
      setPromptDate(date)
      setPendingName('')
    }
  }

  const deleteRecord = (record: Vaccine) => {
    removeVaccine(record.id)
    toast(farm ? 'Calendar entry removed' : 'Vaccine removed')
  }

  const markRecordDone = (record: Vaccine) => {
    setGivenOn(todayISO())
    setMarking(record)
  }

  const confirmDone = async () => {
    const record = marking
    if (!record || savingDone || !givenOn || givenOn > todayISO()) return
    setSavingDone(true)
    if (await updateVaccine(record.id, { givenDate: givenOn })) {
      // If the schedule has a next dose or booster for this vaccine, add it as a new pending entry.
      const after = records.map((r) => (r.id === record.id ? { ...r, givenDate: givenOn } : r))
      const before = new Set(suggestVaccines(pet, records, rules).filter((s) => s.tracked).map((s) => s.name))
      const next = farm ? [] : suggestVaccines(pet, after, rules).filter((s) => !s.tracked && before.has(s.name))
      let added = ''
      for (const s of next) {
        if (await addSuggestion(s)) added = ` Next dose added for ${formatDate(s.dueDate)}.`
      }
      toast(`${record.name} marked as done.${added}`)
      setMarking(null)
    }
    setSavingDone(false)
  }

  const addSuggestion = (s: Suggestion) => addVaccine({ petId: pet.id, name: s.name, dueDate: s.dueDate, reminder: true, reminderTime: preferredTime() })

  const openRecords = () => {
    markPinsViewed(vaccines.map((record) => record.id))
    setPickingDate(false)
    setPromptDate(null)
    setPendingName('')
    setEditingVaccine(null)
    setView('records')
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }

  const openTracker = () => {
    setView('tracker')
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }

  const addFromRecords = () => {
    setView('tracker')
    startAdd()
  }

  return (
    <div className="container-x py-10">
      {view === 'records' ? (
        <>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <button type="button" className="btn-ghost self-start px-3.5 py-2" onClick={openTracker}>
              <ArrowLeft className="h-4 w-4" /> Back to tracker
            </button>
            <PetPicker pets={pets} value={pet.id} onChange={changePet} className="" />
          </div>

          <section className="grid min-w-0 gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Calendar Records</h2>
              <button type="button" className="btn-primary px-4 py-2" onClick={addFromRecords}>
                <Plus className="h-4 w-4" /> {addLabel}
              </button>
            </div>
            {records.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title={farm ? `No calendar entries logged for ${pet.name}` : `No vaccines logged for ${pet.name}`}
                text={farm ? 'Add care dates, treatments and reminders for this animal.' : 'Add the shots already given and the ones coming up.'}
                action={<button type="button" className="btn-primary" onClick={addFromRecords}>{farm ? 'Add first entry' : 'Add first vaccine'}</button>}
              />
            ) : (
              <CalendarRecordsList records={records} onEdit={openEdit} onDelete={deleteRecord} onMarkDone={markRecordDone} />
            )}
          </section>
        </>
      ) : (
        <>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <PetPicker pets={pets} value={pet.id} onChange={changePet} className="" />
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <button type="button" className="btn-primary px-4 py-2" onClick={() => startAdd()}>
                <Plus className="h-4 w-4" /> {addLabel}
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
            <aside className="contents lg:sticky lg:top-24 lg:flex lg:flex-col lg:gap-4 lg:self-start">
              <div className="card order-1 flex animate-fade-up flex-col gap-3 p-4">
                <div className="flex items-center gap-4">
                  <div className="relative h-16 w-16 shrink-0 lg:h-20 lg:w-20" role="img" aria-label={`${pet.name}'s vaccination progress: ${pct}%`}>
                    <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                      <circle cx="50" cy="50" r="42" fill="none" strokeWidth="9" className="stroke-ink-100" />
                      <circle cx="50" cy="50" r="42" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-leaf-500 transition-all duration-1000 ease-out" strokeDasharray={circ} strokeDashoffset={circ * (1 - pct / 100)} />
                    </svg>
                    <div className="absolute inset-0 grid place-items-center"><span className="font-display text-lg font-extrabold lg:text-2xl">{pct}%</span></div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={openRecords}
                      className="btn-primary w-full min-w-0 px-3 py-2.5 text-[13px] leading-tight lg:px-4"
                    >
                      <ClipboardList className="h-4 w-4 shrink-0" />
                      <span>Calendar Records</span>
                      {unviewedCount > 0 && (
                        <span
                          data-unviewed-pins={unviewedCount}
                          aria-label={`${unviewedCount} unviewed pinned ${unviewedCount === 1 ? 'date' : 'dates'}`}
                          className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-white px-1.5 text-[11px] font-bold text-brand-600"
                        >
                          {unviewedCount > 99 ? '99+' : unviewedCount}
                        </span>
                      )}
                    </button>
                  </div>
                </div>
                {!farm && (
                  <div>
                    <p className="text-sm font-bold">{done} of {records.length} done</p>
                    <p className="mt-0.5 text-xs text-ink-500">Vaccination progress for {pet.name}</p>
                  </div>
                )}
              </div>

              {!pet.birthDate && (
                <div className="order-2 animate-fade-up rounded-2xl bg-sky-100 p-4 text-sky-800">
                  <p className="text-sm font-medium">Add {pet.name}&rsquo;s date of birth (edit the {farm ? 'animal' : 'pet'}) to see due dates.</p>
                  <button className="btn-primary mt-3 w-full" onClick={() => setEditingPet(true)} aria-haspopup="dialog">
                    <CalendarDays className="h-4 w-4" /> Add Birth Date
                  </button>
                </div>
              )}

              <p className="order-3 flex animate-fade-up items-start gap-2 rounded-2xl bg-amber-50 p-4 text-sm font-medium text-amber-700">
                <Stethoscope className="mt-0.5 h-4 w-4 shrink-0" />
                {farm
                  ? 'These are general reminders only. Please check with your vet before any treatment or care date.'
                  : 'These are general suggestions only. Please check with your vet once before any vaccine.'}
              </p>
            </aside>

            <section className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
              <div ref={calendarRef} className="order-4 grid min-w-0 scroll-mt-24 gap-4">
                {pickingDate && (
                  <div role="status" className="flex animate-slide-down items-start gap-3 rounded-2xl border border-brand-500/30 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">
                    <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" />
                    <p className="flex-1">Select a date on the calendar to add an entry for {pet.name}.</p>
                    <button type="button" onClick={() => setPickingDate(false)} aria-label="Cancel adding vaccination" className="rounded-lg p-0.5 transition hover:bg-brand-100">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
                <VaccineCalendar key={pet.id} vaccines={records} petName={pet.name} onDateClick={chooseDate} />
              </div>

              {!rulesLoading && (!farm || hasSchedule(pet, rules)) && (
                <div className="order-5 min-w-0">
                  <VaccineSuggestions
                    key={pet.id}
                    pet={pet}
                    records={records}
                    rules={rules}
                    onAdd={async (s) => { if (await addSuggestion(s)) toast(`${s.name} added as pending`) }}
                  />
                </div>
              )}

            </section>
          </div>
        </>
      )}

      <Modal open={promptDate !== null} onClose={closePrompt} title={`Add entry for ${pet.name}`}>
        {promptDate !== null && (
          <CalendarEntryForm
            key={`${promptDate}-${pendingName}`}
            initialDate={promptDate}
            petName={pet.name}
            initialName={pendingName}
            onCancel={closePrompt}
            onSave={async (entry) => {
              const ok = await addVaccine({
                petId: pet.id,
                name: entry.name,
                dueDate: entry.dueDate,
                emoji: entry.emoji,
                reminder: entry.reminder,
                reminderTime: entry.reminderTime,
              })
              if (ok) {
                const reminderNote = entry.reminder && entry.reminderTime
                  ? ` Reminder set for ${formatTimeLabel(entry.reminderTime)} (2 days and 1 day before).`
                  : ''
                toast(`${entry.emoji ? `${entry.emoji} ` : ''}${entry.name} pinned for ${formatDate(entry.dueDate)}.${reminderNote}`)
                closePrompt()
              }
              return ok
            }}
          />
        )}
      </Modal>

      <Modal open={editingVaccine !== null} onClose={() => setEditingVaccine(null)} title={`Edit entry for ${pet.name}`}>
        {editingVaccine && (
          <CalendarEntryForm
            key={editingVaccine.id}
            initialEntry={editingVaccine}
            petName={pet.name}
            submitLabel="Save"
            onCancel={() => setEditingVaccine(null)}
            onDelete={async () => {
              const record = editingVaccine
              await removeVaccine(record.id)
              toast(farm ? 'Calendar entry removed' : 'Vaccine removed')
              setEditingVaccine(null)
            }}
            onSave={async (entry) => {
              const record = editingVaccine
              await updateVaccine(record.id, {
                name: entry.name,
                dueDate: entry.dueDate,
                emoji: entry.emoji ?? '',
                reminder: entry.reminder,
                reminderTime: entry.reminderTime ?? '',
              })
              toast(`${entry.emoji ? `${entry.emoji} ` : ''}${entry.name} saved for ${formatDate(entry.dueDate)}`)
              setEditingVaccine(null)
              return true
            }}
          />
        )}
      </Modal>

      <Modal open={marking !== null} onClose={() => setMarking(null)} title={`Mark ${marking?.name ?? ''} as done`}>
        {marking && (
          <div className="grid gap-4">
            <Field label={farm ? 'Date done' : 'Date the vaccine was given'}>
              <input type="date" className="input" max={todayISO()} value={givenOn} onChange={(e) => setGivenOn(e.target.value)} />
            </Field>
            <div className="flex justify-end gap-3">
              <button type="button" className="btn-ghost" onClick={() => setMarking(null)} disabled={savingDone}>Cancel</button>
              <button type="button" className="btn-primary" onClick={confirmDone} disabled={savingDone || !givenOn || givenOn > todayISO()}>
                <Check className="h-4 w-4" /> {savingDone ? 'Saving…' : 'Mark as done'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={editingPet} onClose={() => setEditingPet(false)} title={farm ? 'Edit farm animal' : 'Edit pet'}>
        {editingPet && (
          <PetForm
            key={pet.id}
            initial={pet}
            types={farm ? FARM_PET_TYPES : undefined}
            variant={farm ? 'farm' : 'pet'}
            nameLabel={farm ? 'Animal name' : 'Pet name'}
            namePlaceholder={farm ? 'e.g. Lakshmi' : 'e.g. Bruno'}
            submitLabel={farm ? 'Save farm animal' : 'Save pet'}
            onCancel={() => setEditingPet(false)}
            onSave={async (data) => {
              if (await updatePet(pet.id, data)) {
                toast(`${data.name} updated`)
                setEditingPet(false)
              }
            }}
          />
        )}
      </Modal>
    </div>
  )
}

interface CalendarEntryDraft {
  name: string
  dueDate: string
  emoji?: string
  reminder: boolean
  reminderTime?: string
}

function CalendarRecordsList({ records, onEdit, onDelete, onMarkDone }: {
  records: Vaccine[]
  onEdit: (record: Vaccine) => void
  onDelete: (record: Vaccine) => void
  onMarkDone: (record: Vaccine) => void
}) {
  return (
    <ul className="grid grid-cols-1 gap-3">
      {records.map((r, i) => {
        const status = vaccineStatus(r)
        const days = daysUntil(r.dueDate)
        return (
          <li key={r.id} style={{ animationDelay: `${Math.min(i, 6) * 40}ms` }} className="card flex min-w-0 animate-fade-up flex-wrap items-center gap-x-4 gap-y-3 p-4">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${r.emoji ? 'bg-white text-2xl leading-none shadow-sm ring-1 ring-ink-100' : status === 'done' ? 'bg-leaf-100 text-leaf-600' : 'bg-ink-50 text-ink-700'}`}>
              {r.emoji ? <span aria-hidden>{r.emoji}</span> : status === 'done' ? <Check className="h-5 w-5" /> : <CalendarDays className="h-5 w-5" />}
            </span>
            <div className="min-w-0 flex-1 basis-40">
              <p className="break-words font-semibold">
                {r.name} <span className="font-normal text-ink-500">· {formatDate(r.dueDate)}</span>
              </p>
              <p className="text-sm text-ink-500">{r.givenDate ? `Given on ${formatDate(r.givenDate)}` : `Due on ${formatDate(r.dueDate)}`}</p>
            </div>
            <span className={`chip ${BADGE[status].cls}`}>{r.givenDate ? '' : 'Pending · '}{BADGE[status].label(days)}</span>
            <div className="flex flex-wrap items-center gap-2">
              {!r.givenDate && (
                <button type="button" className="btn-ghost px-3 py-2" onClick={() => onMarkDone(r)}>
                  <Check className="h-4 w-4" /> Mark as done
                </button>
              )}
              <button type="button" className="btn-ghost px-3 py-2" aria-label={`Edit ${r.name}`} onClick={() => onEdit(r)}>
                <Pencil className="h-4 w-4" /> Edit
              </button>
              <button type="button" className="rounded-xl p-2.5 text-ink-500 transition hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${r.name}`} onClick={() => onDelete(r)}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function CalendarEntryForm({ initialDate, initialEntry, petName, initialName = '', onSave, onCancel, onDelete, submitLabel }: {
  initialDate?: string
  initialEntry?: Vaccine
  petName: string
  initialName?: string
  onSave: (entry: CalendarEntryDraft) => Promise<boolean>
  onCancel: () => void
  onDelete?: () => Promise<void>
  submitLabel?: string
}) {
  const { user } = useAuth()
  const [savedPreferred] = useState(() => loadPreferredReminderTime(user?.id))
  const [name, setName] = useState(initialEntry?.name ?? initialName)
  const [emoji, setEmoji] = useState(initialEntry?.emoji ?? '')
  const [reminder, setReminder] = useState(initialEntry ? (initialEntry.reminder ?? true) : true)
  const [date, setDate] = useState(initialEntry?.dueDate ?? initialDate ?? todayISO())
  const [time, setTime] = useState(() => {
    if (isValidReminderTime(initialEntry?.reminderTime)) return initialEntry!.reminderTime!
    return isValidReminderTime(savedPreferred) ? savedPreferred : '09:00'
  })
  const [alwaysUseTime, setAlwaysUseTime] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const today = todayISO()
  const isPastDate = Boolean(date) && date < today
  const reminderOn = reminder && !isPastDate
  const effectiveTime = alwaysUseTime && isValidReminderTime(savedPreferred) ? savedPreferred : time
  const cleanName = name.trim()
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(date)
  const timeValid = !reminderOn || isValidReminderTime(effectiveTime)
  const working = busy || deleting
  const canSave = Boolean(cleanName) && dateValid && timeValid && !working

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!cleanName) return setError('Enter a custom entry name first.')
    if (!dateValid) return setError('Choose a date for this entry.')
    if (reminderOn && !isValidReminderTime(effectiveTime)) return setError('Choose a reminder time or turn the reminder off.')
    setError('')
    setBusy(true)
    if (alwaysUseTime && reminderOn) savePreferredReminderTime(user?.id, effectiveTime)
    const ok = await onSave({
      name: cleanName,
      dueDate: date,
      emoji: emoji || undefined,
      reminder: reminderOn,
      reminderTime: reminderOn ? effectiveTime : undefined,
    })
    if (!ok) {
      setBusy(false)
      setError('Could not save this entry. Please try again.')
    }
  }

  const handleDelete = async () => {
    if (!onDelete || working) return
    setError('')
    setDeleting(true)
    try {
      await onDelete()
    } catch {
      setDeleting(false)
      setError('Could not delete this entry. Please try again.')
    }
  }

  return (
    <>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <p className="text-sm text-ink-500">
          Pinning to <span className="font-semibold text-ink-800">{petName}</span>&rsquo;s calendar
          {dateValid && <> for <span className="font-semibold text-ink-800">{formatDate(date)}</span></>}.
        </p>

        <Field label="Custom entry name" error={error}>
          <input
            className="input"
            value={name}
            onChange={(e) => { setName(e.target.value); setError('') }}
            placeholder="e.g. Rabies vaccine, Travel checkup"
            autoFocus
            disabled={busy}
          />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              disabled={busy}
              className="btn-ghost px-3.5 py-2 text-sm"
              aria-haspopup="dialog"
            >
              {emoji ? <span className="text-lg leading-none" aria-hidden>{emoji}</span> : <SmilePlus className="h-4 w-4" />}
              {emoji ? 'Change emoji' : 'Add Emoji'}
            </button>
            {emoji && (
              <button
                type="button"
                onClick={() => setEmoji('')}
                disabled={busy}
                className="rounded-lg p-2 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900"
                aria-label="Remove emoji"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={reminderOn}
            disabled={busy || isPastDate}
            onClick={() => setReminder((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
              reminderOn
                ? 'border-brand-500/40 bg-brand-50 text-brand-700'
                : 'border-ink-200 bg-white text-ink-600'
            } ${isPastDate ? 'cursor-not-allowed opacity-60' : ''}`}
          >
            <span className={`relative h-5 w-9 rounded-full transition ${reminderOn ? 'bg-brand-500' : 'bg-ink-300'}`}>
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${reminderOn ? 'left-[1.125rem]' : 'left-0.5'}`} />
            </span>
            Reminder
          </button>
        </div>

        <Field label="Date">
          <input
            type="date"
            className="input"
            value={date}
            onChange={(e) => { setDate(e.target.value); setError('') }}
            disabled={busy}
          />
        </Field>

        {isPastDate ? (
          <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-700">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
            This is a past date, so no reminder will be scheduled or sent.
          </p>
        ) : reminderOn ? (
          alwaysUseTime ? (
            <p className="flex items-start gap-2 rounded-2xl bg-brand-50 px-3.5 py-2.5 text-xs font-medium text-brand-700">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
              Reminder time: <span className="font-bold">{formatTimeLabel(effectiveTime)}</span>
              {isValidReminderTime(savedPreferred) ? ' (your saved time)' : ' (saved for future entries)'}
            </p>
          ) : (
            <Field label="Reminder time" hint="Reminders arrive at this time 2 days and 1 day before the date.">
              <input
                type="time"
                className="input"
                value={time}
                onChange={(e) => { setTime(e.target.value); setError('') }}
                disabled={busy}
              />
            </Field>
          )
        ) : (
          <p className="rounded-2xl bg-ink-50 px-3.5 py-2.5 text-xs font-medium text-ink-500">
            Reminder is off. This entry will only be pinned to the calendar.
          </p>
        )}

        <div className="mt-1 flex flex-wrap items-center gap-3">
          {reminderOn && (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-700 sm:text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 accent-brand-500"
                checked={alwaysUseTime}
                onChange={(e) => setAlwaysUseTime(e.target.checked)}
                disabled={busy}
              />
              Always use this time
            </label>
          )}
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            {onDelete && (
              <button type="button" className="btn-danger px-3.5 py-2" onClick={handleDelete} disabled={working}>
                <Trash2 className="h-4 w-4" /> {deleting ? 'Deleting…' : 'Delete'}
              </button>
            )}
            <button type="button" className="btn-ghost" onClick={onCancel} disabled={working}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={!canSave}>
              {busy ? 'Saving…' : (submitLabel ?? (initialEntry ? 'Save' : 'Pin entry'))}
            </button>
          </div>
        </div>
      </form>

      {pickerOpen && (
        <EmojiPicker
          selected={emoji}
          onSelect={(value) => { setEmoji(value); setPickerOpen(false) }}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </>
  )
}
