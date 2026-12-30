import { useState, type FormEvent } from 'react'
import Field from './Field'
import { PET_TYPES } from '../data'
import type { Pet, PetType } from '../types'
import { todayISO } from '../lib/utils'
import { useVaccineRules } from '../hooks/useVaccineRules'
import { vaccinePreview } from '../lib/schedule'

type PetInput = Omit<Pet, 'id' | 'emergency'>

interface Props {
  initial?: Pet
  onSave: (data: PetInput) => void
  onCancel: () => void
  types?: PetType[]
  nameLabel?: string
  namePlaceholder?: string
  submitLabel?: string
}

export default function PetForm({
  initial,
  onSave,
  onCancel,
  types = PET_TYPES,
  nameLabel = 'Pet name',
  namePlaceholder = 'e.g. Bruno',
  submitLabel,
}: Props) {
  const [form, setForm] = useState<PetInput>({
    name: initial?.name ?? '',
    type: initial?.type ?? types[0] ?? 'Dog',
    breed: initial?.breed ?? '',
    gender: initial?.gender ?? 'Male',
    birthDate: initial?.birthDate ?? '',
  })
  const [error, setError] = useState('')
  const { rules } = useVaccineRules()
  // Breeds listed in the uploaded schedule are offered as choices; any other breed can still be typed.
  const breeds = [...new Set(rules.filter((r) => r.petType === form.type && r.breed).map((r) => r.breed))].sort()

  const set = <K extends keyof PetInput>(key: K, value: PetInput[K]) => setForm((f) => ({ ...f, [key]: value }))

  const preview = vaccinePreview(form.type, form.breed, rules)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return setError('Enter your pet\u2019s name.')
    onSave({ ...form, name: form.name.trim(), breed: form.breed.trim() })
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <Field label={nameLabel} error={error}>
        <input className="input" value={form.name} onChange={(e) => { set('name', e.target.value); setError('') }} placeholder={namePlaceholder} autoFocus />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type">
          <select className="input" value={form.type} onChange={(e) => set('type', e.target.value as Pet['type'])}>
            {types.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Gender">
          <select className="input" value={form.gender} onChange={(e) => set('gender', e.target.value as Pet['gender'])}>
            <option>Male</option>
            <option>Female</option>
          </select>
        </Field>
      </div>
      <Field label="Breed" hint="Optional">
        <input className="input" list="breed-options" value={form.breed} onChange={(e) => set('breed', e.target.value)} placeholder={breeds.length ? 'Choose or type a breed' : 'e.g. Labrador'} />
        <datalist id="breed-options">
          {breeds.map((b) => <option key={b} value={b} />)}
        </datalist>
      </Field>
      {preview.length > 0 && (
        <div className="rounded-2xl bg-brand-50 p-3 text-sm">
          <p className="font-semibold text-brand-700">Suggested vaccines</p>
          <ul className="mt-1 grid gap-1 text-ink-700">
            {preview.map((v) => (
              <li key={v.name} className="break-words">{v.name} · from {v.weeks} weeks{v.optional ? ' (optional)' : ''}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-500">After saving, open the Vaccines page to add them. Please confirm with your vet.</p>
        </div>
      )}
      <Field label="Date of birth" hint="Optional. Used to show your pet's age.">
        <input type="date" className="input" max={todayISO()} value={form.birthDate} onChange={(e) => set('birthDate', e.target.value)} />
      </Field>
      <div className="mt-2 flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
        <button type="submit" className="btn-primary">{initial ? 'Save changes' : (submitLabel ?? 'Add pet')}</button>
      </div>
    </form>
  )
}
