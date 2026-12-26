import { useRef, useState, type FormEvent } from 'react'
import { CalendarClock, CalendarDays, Check, PawPrint, Plus, Stethoscope, Syringe, Trash2, Wifi, WifiOff, X } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import PetPicker from '../components/PetPicker'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'
import Field from '../components/Field'
import PetForm from '../components/PetForm'
import VaccineCalendar from '../components/VaccineCalendar'
import { usePets } from '../context/PetContext'
import { useToast } from '../context/ToastContext'
import { useOnline } from '../hooks/useOnline'
import type { Route } from '../hooks/useRoute'
import { VACCINE_SUGGESTIONS } from '../data'
import { daysUntil, formatDate, todayISO, vaccineStatus, type VaccineStatus } from '../lib/utils'

const BADGE: Record<VaccineStatus, { label: (d: number) => string; cls: string }> = {
  done: { label: () => 'Done', cls: 'bg-leaf-100 text-leaf-600' },
  overdue: { label: (d) => `Overdue by ${Math.abs(d)} day${Math.abs(d) === 1 ? '' : 's'}`, cls: 'bg-red-100 text-red-700' },
  soon: { label: (d) => (d === 0 ? 'Due today' : `Due in ${d} day${d === 1 ? '' : 's'}`), cls: 'bg-amber-100 text-amber-700' },
  upcoming: { label: (d) => `Due in ${d} days`, cls: 'bg-sky-100 text-sky-700' },
}

export default function Vaccination({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const { pets, vaccines, updatePet, addVaccine, updateVaccine, removeVaccine } = usePets()
  const toast = useToast()
  const online = useOnline()
  const calendarRef = useRef<HTMLDivElement>(null)
  const [petId, setPetId] = useState(pets[0]?.id ?? '')
  const [editingPet, setEditingPet] = useState(false)
  const [pickingDate, setPickingDate] = useState(false)
  const [promptDate, setPromptDate] = useState<string | null>(null)
  const [pendingName, setPendingName] = useState('')

  const pet = pets.find((p) => p.id === petId) ?? pets[0]

  if (!pet) {
    return (
      <div className="container-x py-10">
        <PageHeader icon={Syringe} title="Vaccination tracker" subtitle="Keep every shot on record and never miss a booster." />
        <EmptyState icon={PawPrint} title="Add a pet first" text="Vaccination records are kept for each pet. Add your first pet from the Add Pet tab." action={<button className="btn-primary" onClick={() => onNavigate('addpet')}>Add a pet</button>} />
      </div>
    )
  }

  const records = vaccines.filter((v) => v.petId === pet.id).sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const done = records.filter((r) => r.givenDate).length
  const overdue = records.filter((r) => vaccineStatus(r) === 'overdue').length
  const soon = records.filter((r) => vaccineStatus(r) === 'soon').length
  const pct = records.length ? Math.round((done / records.length) * 100) : 0
  const circ = 2 * Math.PI * 42

  const startAdd = (name = '') => {
    setPendingName(name)
    setPromptDate(null)
    setPickingDate(true)
    toast(name ? `Select a date on the calendar for ${name}.` : `Select a date on the calendar to add a vaccination for ${pet.name}.`)
    window.setTimeout(() => {
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      calendarRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' })
    }, 60)
  }

  const closePrompt = () => {
    setPromptDate(null)
    setPendingName('')
  }

  const chooseDate = (date: string) => {
    setPickingDate(false)
    setPromptDate(date)
  }

  return (
    <div className="container-x py-10">
      <PageHeader
        icon={Syringe}
        title="Vaccination tracker"
        subtitle="Keep every shot on record and never miss a booster."
        action={<button className="btn-primary" onClick={() => startAdd()}><Plus className="h-4 w-4" /> Add Vaccination</button>}
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <PetPicker
          pets={pets}
          value={pet.id}
          onChange={(id) => {
            setPetId(id)
            setEditingPet(false)
            setPickingDate(false)
            setPromptDate(null)
            setPendingName('')
          }}
          className=""
        />
        <span className={`chip ${online ? 'bg-leaf-100 text-leaf-600' : 'bg-amber-100 text-amber-700'}`}>
          {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          {online ? 'Online · saved to your account' : 'Offline · reconnect to save changes'}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
        <aside className="contents lg:sticky lg:top-24 lg:flex lg:flex-col lg:gap-4 lg:self-start">
          <div className="card order-1 flex animate-fade-up items-center gap-4 p-4 lg:flex-col lg:p-6 lg:text-center">
            <div className="relative h-16 w-16 shrink-0 lg:h-28 lg:w-28">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" strokeWidth="9" className="stroke-ink-100" />
                <circle cx="50" cy="50" r="42" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-leaf-500 transition-all duration-1000 ease-out" strokeDasharray={circ} strokeDashoffset={circ * (1 - pct / 100)} />
              </svg>
              <div className="absolute inset-0 grid place-items-center"><span className="font-display text-lg font-extrabold lg:text-3xl">{pct}%</span></div>
            </div>
            <div className="min-w-0 flex-1 lg:mt-3 lg:flex-none">
              <p className="font-bold">{pet.name}&rsquo;s progress</p>
              <p className="text-xs text-ink-500 lg:text-sm">{done} of {records.length} vaccines done</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm lg:hidden">
                <div className="rounded-xl bg-amber-50 px-3 py-2"><p className="font-display text-lg font-bold leading-tight text-amber-700">{soon}</p><p className="text-[11px] text-amber-700">Due soon</p></div>
                <div className="rounded-xl bg-red-50 px-3 py-2"><p className="font-display text-lg font-bold leading-tight text-red-700">{overdue}</p><p className="text-[11px] text-red-700">Overdue</p></div>
              </div>
            </div>
            <div className="mt-5 hidden w-full grid-cols-2 gap-3 text-sm lg:grid">
              <div className="rounded-xl bg-amber-50 p-3"><p className="font-display text-xl font-bold text-amber-700">{soon}</p><p className="text-xs text-amber-700">Due soon</p></div>
              <div className="rounded-xl bg-red-50 p-3"><p className="font-display text-xl font-bold text-red-700">{overdue}</p><p className="text-xs text-red-700">Overdue</p></div>
            </div>
            <div className="mt-5 hidden w-full text-left lg:block">
              <p className="mb-2 text-xs font-semibold text-ink-500">Quick add for {pet.type.toLowerCase()}s</p>
              <div className="flex flex-wrap gap-1.5">
                {VACCINE_SUGGESTIONS[pet.type].map((s) => (
                  <button key={s} onClick={() => startAdd(s)} className="rounded-full border border-ink-200 px-2.5 py-1 text-xs font-medium transition hover:border-brand-500 hover:text-brand-600">{s}</button>
                ))}
              </div>
            </div>
          </div>

          {!pet.birthDate && (
            <div className="order-2 animate-fade-up rounded-2xl bg-sky-100 p-4 text-sky-800">
              <p className="text-sm font-medium">Add {pet.name}&rsquo;s date of birth (edit the pet) to see due dates.</p>
              <button className="btn-primary mt-3 w-full" onClick={() => setEditingPet(true)} aria-haspopup="dialog">
                <CalendarDays className="h-4 w-4" /> Add Birth Date
              </button>
            </div>
          )}

          <p className="order-3 flex animate-fade-up items-start gap-2 rounded-2xl bg-amber-50 p-4 text-sm font-medium text-amber-700">
            <Stethoscope className="mt-0.5 h-4 w-4 shrink-0" />
            These are general suggestions only. Please check with your vet once before any vaccine.
          </p>
        </aside>

        <section className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
          <div ref={calendarRef} className="order-4 grid min-w-0 scroll-mt-24 gap-4">
            {pickingDate && (
              <div role="status" className="flex animate-slide-down items-start gap-3 rounded-2xl border border-brand-500/30 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="flex-1">Select a date on the calendar to add a vaccination for {pet.name}.</p>
                <button type="button" onClick={() => setPickingDate(false)} aria-label="Cancel adding vaccination" className="rounded-lg p-0.5 transition hover:bg-brand-100">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <VaccineCalendar key={pet.id} vaccines={records} petName={pet.name} onDateClick={chooseDate} />
          </div>

          <div className="order-5 grid min-w-0 gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Vaccines logged for {pet.name}</h2>
              {records.length > 0 && (
                <button className="btn-ghost px-3 py-2" onClick={() => startAdd()}><Plus className="h-4 w-4" /> Add vaccine</button>
              )}
            </div>
            {records.length === 0 ? (
              <EmptyState icon={CalendarClock} title={`No vaccines logged for ${pet.name}`} text="Add the shots already given and the ones coming up." action={<button className="btn-primary" onClick={() => startAdd()}>Add first vaccine</button>} />
            ) : (
              <ul className="grid gap-3">
                {records.map((r, i) => {
                  const status = vaccineStatus(r)
                  const days = daysUntil(r.dueDate)
                  return (
                    <li key={r.id} style={{ animationDelay: `${i * 50}ms` }} className="card flex animate-fade-up flex-wrap items-center gap-x-4 gap-y-3 p-4">
                      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${status === 'done' ? 'bg-leaf-100 text-leaf-600' : 'bg-ink-50 text-ink-700'}`}>
                        {status === 'done' ? <Check className="h-5 w-5" /> : <Syringe className="h-5 w-5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{r.name}</p>
                        <p className="text-sm text-ink-500">{r.givenDate ? `Given on ${formatDate(r.givenDate)}` : `Due on ${formatDate(r.dueDate)}`}</p>
                      </div>
                      <span className={`chip ${BADGE[status].cls}`}>{BADGE[status].label(days)}</span>
                      <div className="flex gap-2">
                        {!r.givenDate && (
                          <button className="btn-ghost px-3 py-2" onClick={() => { updateVaccine(r.id, { givenDate: todayISO() }); toast(`${r.name} marked as done`) }}>
                            <Check className="h-4 w-4" /> Mark done
                          </button>
                        )}
                        <button className="rounded-xl p-2.5 text-ink-500 transition hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${r.name}`} onClick={() => { removeVaccine(r.id); toast('Vaccine removed') }}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      <Modal open={promptDate !== null} onClose={closePrompt} title={`Add vaccination for ${pet.name}`}>
        {promptDate !== null && (
          <VaccineNameForm
            key={`${promptDate}-${pendingName}`}
            date={promptDate}
            petName={pet.name}
            initialName={pendingName}
            onCancel={closePrompt}
            onSave={async (name) => {
              const ok = await addVaccine({ petId: pet.id, name, dueDate: promptDate })
              if (ok) {
                toast(`${name} logged for ${formatDate(promptDate)}`)
                closePrompt()
              }
              return ok
            }}
          />
        )}
      </Modal>

      <Modal open={editingPet} onClose={() => setEditingPet(false)} title="Edit pet">
        {editingPet && (
          <PetForm
            key={pet.id}
            initial={pet}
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

function VaccineNameForm({ date, petName, initialName, onSave, onCancel }: {
  date: string
  petName: string
  initialName: string
  onSave: (name: string) => Promise<boolean>
  onCancel: () => void
}) {
  const [name, setName] = useState(initialName)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return setError('Enter the vaccination name.')
    setBusy(true)
    const ok = await onSave(clean)
    if (!ok) {
      setBusy(false)
      setError('Could not save the vaccination. Please try again.')
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <p className="text-sm text-ink-500">
        Logging for <span className="font-semibold text-ink-800">{petName}</span> on <span className="font-semibold text-ink-800">{formatDate(date)}</span>.
      </p>
      <Field label="Vaccination name" error={error}>
        <input className="input" value={name} onChange={(e) => { setName(e.target.value); setError('') }} placeholder="e.g. Rabies" autoFocus disabled={busy} />
      </Field>
      <div className="mt-2 flex justify-end gap-3">
        <button type="button" className="btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Log vaccination'}</button>
      </div>
    </form>
  )
}
