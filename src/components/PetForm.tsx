import { useRef, useState, type FormEvent } from 'react'
import { Camera, Loader2 } from 'lucide-react'
import Field from './Field'
import PetAvatar from './PetAvatar'
import { FARM_PET_TYPES, PET_TYPES } from '../data'
import type { Pet, PetType } from '../types'
import { fileToAvatar, todayISO } from '../lib/utils'
import { useVaccineRules } from '../hooks/useVaccineRules'
import { vaccinePreview } from '../lib/schedule'
import { useToast } from '../context/ToastContext'

type PetInput = Omit<Pet, 'id' | 'emergency'>

const MAX_PHOTO_BYTES = 5 * 1024 * 1024

interface Props {
  initial?: Pet
  onSave: (data: PetInput) => void | Promise<void>
  onCancel: () => void
  types?: PetType[]
  variant?: 'pet' | 'farm'
  nameLabel?: string
  namePlaceholder?: string
  submitLabel?: string
}

export default function PetForm({
  initial,
  onSave,
  onCancel,
  types = PET_TYPES,
  variant,
  nameLabel = 'Pet name',
  namePlaceholder = 'e.g. Bruno',
  submitLabel,
}: Props) {
  const farmForm = variant === 'farm' || types === FARM_PET_TYPES
  const [form, setForm] = useState<PetInput>({
    name: initial?.name ?? '',
    type: initial?.type ?? types[0] ?? 'Dog',
    breed: initial?.breed ?? '',
    gender: initial?.gender ?? 'Male',
    birthDate: initial?.birthDate ?? '',
    photo: initial?.photo ?? '',
  })
  const toast = useToast()
  const [error, setError] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [photoBusy, setPhotoBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const { rules } = useVaccineRules()
  // Breeds listed in the uploaded schedule are offered as choices; any other breed can still be typed.
  const breeds = [...new Set(rules.filter((r) => r.petType === form.type && r.breed).map((r) => r.breed))].sort()

  const set = <K extends keyof PetInput>(key: K, value: PetInput[K]) => setForm((f) => ({ ...f, [key]: value }))

  const preview = vaccinePreview(form.type, form.breed, rules)

  const photoFailure = (message: string) => {
    setPhotoError(message)
    toast(message, 'error')
  }

  const choosePhoto = async (file?: File) => {
    if (!file) return
    setPhotoError('')
    if (!file.type.startsWith('image/')) {
      photoFailure('Please choose an image file (JPG, PNG, or WebP).')
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      photoFailure('That photo is larger than 5 MB. Choose a smaller image.')
      return
    }
    setPhotoBusy(true)
    try {
      const photo = await fileToAvatar(file, 360)
      set('photo', photo)
    } catch {
      photoFailure('Could not use that image. Try a different photo.')
    } finally {
      setPhotoBusy(false)
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (saving || photoBusy) return
    if (!form.name.trim()) return setError(farmForm ? 'Enter your animal\u2019s name.' : 'Enter your pet\u2019s name.')
    setSaving(true)
    try {
      await onSave({ ...form, name: form.name.trim(), breed: form.breed.trim(), photo: form.photo || '' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-ink-100 bg-ink-50/60 p-3">
        <PetAvatar type={form.type} image={form.photo || undefined} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink-800">{farmForm ? 'Animal photo' : 'Pet photo'}</p>
          <p className="mt-0.5 text-xs text-ink-500">Optional. Shown on the {farmForm ? 'animal folder and card' : 'pet card'}.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-ghost px-3 py-2 text-xs"
              onClick={() => fileRef.current?.click()}
              disabled={photoBusy}
            >
              {photoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
              {photoBusy ? 'Preparing…' : form.photo ? 'Change photo' : 'Add photo'}
            </button>
            {form.photo && (
              <button
                type="button"
                className="btn-ghost px-3 py-2 text-xs"
                onClick={() => { set('photo', ''); setPhotoError('') }}
                disabled={photoBusy}
              >
                Remove
              </button>
            )}
          </div>
          {photoError && <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">{photoError}</p>}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label={farmForm ? 'Upload animal photo' : 'Upload pet photo'}
            onChange={(e) => { void choosePhoto(e.target.files?.[0]); e.target.value = '' }}
          />
        </div>
      </div>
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
          <p className="mt-2 text-xs text-ink-500">After saving, open the Calendar page to add them. Please confirm with your vet.</p>
        </div>
      )}
      <Field label="Date of birth" hint={farmForm ? 'Optional. Used to show age.' : "Optional. Used to show your pet's age."}>
        <input type="date" className="input" max={todayISO()} value={form.birthDate} onChange={(e) => set('birthDate', e.target.value)} />
      </Field>
      <div className="mt-2 flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="btn-ghost" disabled={saving}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={photoBusy || saving}>
          {(photoBusy || saving) && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? 'Saving…' : (initial ? 'Save changes' : (submitLabel ?? (farmForm ? 'Add farm animal' : 'Add pet')))}
        </button>
      </div>
    </form>
  )
}
