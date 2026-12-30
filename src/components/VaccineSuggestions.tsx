import { useState } from 'react'
import { CalendarPlus, Check, Clock, Stethoscope } from 'lucide-react'
import type { Pet, Vaccine, VaccineRule } from '../types'
import { breedTip, hasSchedule, suggestVaccines, type Suggestion } from '../lib/schedule'
import { formatDate, petAge } from '../lib/utils'

interface Props {
  pet: Pet
  records: Vaccine[]
  rules: VaccineRule[]
  onAdd: (s: Suggestion) => Promise<void>
}

export default function VaccineSuggestions({ pet, records, rules, onAdd }: Props) {
  const [busy, setBusy] = useState(false)
  const list = suggestVaccines(pet, records, rules)
  const addable = list.filter((s) => !s.tracked && !s.optional)
  const tip = breedTip(pet.breed)

  const add = async (items: Suggestion[]) => {
    setBusy(true)
    for (const s of items) await onAdd(s)
    setBusy(false)
  }

  return (
    <div className="card min-w-0 animate-fade-up p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-lg font-bold">Suggested for {pet.name}</h2>
          <p className="text-sm text-ink-500">{pet.type} · {pet.breed || 'Breed not set'} · {petAge(pet.birthDate)}</p>
        </div>
        {addable.length > 1 && (
          <button type="button" className="btn-primary px-3 py-2" disabled={busy} onClick={() => add(addable)}>
            <CalendarPlus className="h-4 w-4" /> Add all
          </button>
        )}
      </div>

      {!hasSchedule(pet, rules) ? (
        <p className="mt-3 text-sm text-ink-500">We do not have a schedule for this pet type yet. Please ask your vet, then add the dates yourself.</p>
      ) : (
        <>
          {!pet.birthDate && <p className="mt-3 rounded-xl bg-sky-100 p-3 text-sm text-sky-700">Add {pet.name}&rsquo;s date of birth (edit the pet) to see due dates.</p>}
          {pet.birthDate && list.length === 0 && <p className="mt-3 text-sm text-ink-500">No more vaccines to suggest right now.</p>}
          <ul className="mt-1 divide-y divide-ink-100">
            {list.map((s) => (
              <li key={s.name} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="break-words font-semibold">{s.name} {s.optional && <span className="chip bg-ink-50 text-ink-500">Optional</span>}</p>
                  <p className="text-sm text-ink-500">{formatDate(s.dueDate)} · {s.reason}</p>
                  {!s.tracked && s.notes && <p className="text-xs text-ink-500">{s.notes}</p>}
                </div>
                {s.tracked ? (
                  <span className="chip bg-amber-100 text-amber-700"><Clock className="h-3.5 w-3.5" /> Pending</span>
                ) : (
                  <button type="button" className="btn-ghost px-3 py-2" disabled={busy} onClick={() => add([s])}>
                    <CalendarPlus className="h-4 w-4" /> Add
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {!busy && list.length > 0 && list.every((s) => s.tracked) && (
        <p className="flex items-center gap-2 text-sm font-medium text-leaf-600"><Check className="h-4 w-4" /> All suggested vaccines are added.</p>
      )}
      {tip && <p className="mt-2 text-sm text-ink-700">{tip}</p>}
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-700">
        <Stethoscope className="mt-0.5 h-4 w-4 shrink-0" />
        These are general suggestions only. Please check with your vet once before any vaccine.
      </p>
    </div>
  )
}
