import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, PawPrint, Sparkles } from 'lucide-react'
import AccountTypeSelector from '../components/AccountTypeSelector'
import Field from '../components/Field'
import Logo from '../components/Logo'
import PetForm from '../components/PetForm'
import { useAuth } from '../context/AuthContext'
import { api, errorText } from '../lib/api'
import { FARM_PET_TYPES } from '../data'
import type { Pet, SignupRole } from '../types'

type Step = 1 | 2 | 3
type Errors = Record<string, string>

const STEP_LABELS = ['Welcome', 'Profile', 'First animal', 'Feature tour']

export default function Onboarding({ onStartTour }: { onStartTour: (role: SignupRole) => void }) {
  const { user, updateProfile } = useAuth()
  const [step, setStep] = useState<Step>(1)
  const [name, setName] = useState(user?.name ?? '')
  const [role, setRole] = useState<SignupRole | ''>('')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [city, setCity] = useState(user?.city ?? '')
  const [errors, setErrors] = useState<Errors>({})
  const [profileError, setProfileError] = useState('')
  const [animalError, setAnimalError] = useState('')
  const [saving, setSaving] = useState(false)
  const [savingAnimal, setSavingAnimal] = useState(false)

  useEffect(() => {
    const farmer = role === 'farmer'
    document.body.classList.toggle('farmer-theme', farmer)
    return () => { document.body.classList.remove('farmer-theme') }
  }, [role])

  const goTo = (next: Step) => {
    setStep(next)
    setErrors({})
    setProfileError('')
    setAnimalError('')
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }

  const submitProfile = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    const next: Errors = {}
    if (name.trim().length < 2) next.name = 'Enter your full name.'
    if (!role) next.role = 'Choose Pet Owner or Farmer to continue.'
    const phoneDigits = phone.replace(/\D/g, '')
    if (phone.trim() && phoneDigits.length < 10) next.phone = 'Enter a 10-digit phone number or leave it blank.'
    setErrors(next)
    if (Object.keys(next).length) return
    if (!role) return
    setProfileError('')
    setSaving(true)
    const saved = await updateProfile({
      name: name.trim(),
      phone: phone.trim(),
      city: city.trim(),
      accountType: role,
    })
    setSaving(false)
    if (!saved) {
      setProfileError('Could not save your profile. Please try again.')
      return
    }
    goTo(3)
  }

  const addFirstAnimal = async (data: Omit<Pet, 'id' | 'emergency'>) => {
    if (!role || savingAnimal) return
    setAnimalError('')
    setSavingAnimal(true)
    try {
      await api<Pet>('/pets', 'POST', { ...data, workspace: role })
      setSavingAnimal(false)
      onStartTour(role)
    } catch (e) {
      setSavingAnimal(false)
      setAnimalError(errorText(e))
    }
  }

  const skipAnimal = () => {
    if (!role || savingAnimal) return
    setAnimalError('')
    onStartTour(role)
  }

  const farmer = role === 'farmer'
  const stepNumber = step
  const progress = Math.round((stepNumber / 4) * 100)

  return (
    <div className="min-h-screen bg-ink-50 text-ink-900">
      <header className="border-b border-ink-100 bg-white/80 backdrop-blur-lg">
        <div className="container-x flex h-16 items-center justify-between gap-4">
          <Logo className="h-9" />
          <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
            Onboarding &middot; {stepNumber} of 4
          </span>
        </div>
        <div className="h-1 bg-ink-100">
          <div
            className="h-full bg-brand-500 transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <main className="container-x py-8 sm:py-12">
        <div className="mx-auto max-w-2xl">
          <ol className="mb-6 hidden items-center justify-between gap-2 sm:flex" aria-label="Onboarding progress">
            {STEP_LABELS.map((label, index) => {
              const number = index + 1
              const done = number < stepNumber
              const current = number === stepNumber
              return (
                <li key={label} className="flex min-w-0 flex-1 items-center gap-2">
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold transition ${
                      done || current ? 'bg-brand-500 text-white' : 'bg-ink-100 text-ink-500'
                    }`}
                  >
                    {done ? <Check className="h-4 w-4" /> : number}
                  </span>
                  <span className={`truncate text-xs font-semibold ${current ? 'text-ink-900' : 'text-ink-500'}`}>
                    {label}
                  </span>
                  {index < STEP_LABELS.length - 1 && <span className="h-px flex-1 bg-ink-100" aria-hidden />}
                </li>
              )
            })}
          </ol>

          {step === 1 && (
            <section
              key="welcome"
              className="relative animate-welcome-in overflow-hidden rounded-[2rem] border border-ink-100 bg-white p-6 shadow-2xl shadow-ink-900/10 sm:p-10"
              aria-labelledby="onboarding-welcome-title"
            >
              <span className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-brand-500/15 blur-3xl" aria-hidden />
              <span className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-leaf-400/15 blur-3xl" aria-hidden />

              <div className="relative">
                <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-brand-700">
                  <Sparkles className="h-3.5 w-3.5" /> Welcome panel
                </span>
                <h1 id="onboarding-welcome-title" className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl">
                  Welcome Vetzora
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-600 sm:text-lg">
                  Your pet and farm care workspace is almost ready. We will set up your profile,
                  optionally add your first animal, and show you around in four quick steps.
                </p>

                <ul className="mt-7 grid gap-3 sm:grid-cols-3">
                  {[
                    ['Profile', 'Tell us your name and how you will use Vetzora'],
                    ['First animal', 'Add a pet or farm animal now, or skip for later'],
                    ['Quick tour', 'See the key features of your chosen workspace'],
                  ].map(([title, text], index) => (
                    <li
                      key={title}
                      className="animate-fade-up rounded-2xl border border-ink-100 bg-ink-50/60 p-4"
                      style={{ animationDelay: `${220 + index * 110}ms` }}
                    >
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-500/10 text-brand-600">
                        {index === 0 ? <Sparkles className="h-4 w-4" /> : <PawPrint className="h-4 w-4" />}
                      </span>
                      <p className="mt-2.5 text-sm font-bold">{title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-500">{text}</p>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs font-medium text-ink-500">Takes less than a minute.</p>
                  <button type="button" onClick={() => goTo(2)} className="btn-primary w-full py-3 sm:w-auto sm:px-6">
                    Continue <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {step === 2 && (
            <form
              key="profile"
              onSubmit={submitProfile}
              className="card animate-fade-up grid gap-5 p-5 sm:p-8"
              noValidate
              aria-labelledby="onboarding-profile-title"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-600">Step 2 of 4</p>
                <h1 id="onboarding-profile-title" className="mt-1 text-3xl font-extrabold">Tell us about you</h1>
                <p className="mt-1.5 text-sm text-ink-500">
                  Your name and role are required. Phone and city are optional and can be added later.
                </p>
              </div>

              <Field label="Name" error={errors.name}>
                <input
                  className="input"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    setErrors((current) => ({ ...current, name: '' }))
                    setProfileError('')
                  }}
                  placeholder="Priya Raman"
                  autoComplete="name"
                  aria-required="true"
                  disabled={saving}
                />
              </Field>

              <AccountTypeSelector
                value={role}
                onChange={(nextRole) => {
                  setRole(nextRole)
                  setErrors((current) => ({ ...current, role: '' }))
                  setProfileError('')
                }}
                label="I am signing up as"
                labelId="onboarding-role-label"
                error={errors.role}
                errorId="onboarding-role-error"
                required
                disabled={saving}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone (optional)" error={errors.phone}>
                  <input
                    type="tel"
                    className="input"
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value)
                      setErrors((current) => ({ ...current, phone: '' }))
                      setProfileError('')
                    }}
                    placeholder="98765 43210"
                    autoComplete="tel"
                    disabled={saving}
                  />
                </Field>
                <Field label="City (optional)" error={errors.city}>
                  <input
                    className="input"
                    value={city}
                    onChange={(event) => {
                      setCity(event.target.value)
                      setErrors((current) => ({ ...current, city: '' }))
                      setProfileError('')
                    }}
                    placeholder="Salem"
                    autoComplete="address-level2"
                    disabled={saving}
                  />
                </Field>
              </div>

              {profileError && (
                <p role="alert" className="animate-fade-in rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {profileError}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button type="button" className="btn-ghost" onClick={() => goTo(1)} disabled={saving}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
                <button type="submit" className="btn-primary py-3 sm:px-6" disabled={saving}>
                  {saving ? 'Saving…' : 'Continue'} {!saving && <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            </form>
          )}

          {step === 3 && role && (
            <section
              key="animal"
              className="card animate-fade-up grid gap-5 p-5 sm:p-8"
              aria-labelledby="onboarding-animal-title"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-600">Step 3 of 4</p>
                    <span className="chip bg-amber-100 text-amber-700">Optional</span>
                  </div>
                  <h1 id="onboarding-animal-title" className="mt-1 text-3xl font-extrabold">
                    {farmer ? 'Add your first farm animal' : 'Add your first pet'}
                  </h1>
                  <p className="mt-1.5 text-sm text-ink-500">
                    {farmer
                      ? 'Save an animal now to start tracking care dates and farm activity. You can skip this and add it later.'
                      : 'Save a pet now to start tracking vaccines and create an emergency QR tag. You can skip this and add it later.'}
                  </p>
                </div>
                <button type="button" onClick={skipAnimal} className="btn-ghost shrink-0 px-4 py-2" disabled={savingAnimal}>
                  Skip
                </button>
              </div>

              {animalError && (
                <p role="alert" className="animate-fade-in rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {animalError}
                </p>
              )}

              <div className="rounded-2xl border border-ink-100 bg-ink-50/40 p-4 sm:p-5">
                <PetForm
                  key={`onboarding-animal-${role}`}
                  types={farmer ? FARM_PET_TYPES : undefined}
                  variant={farmer ? 'farm' : 'pet'}
                  nameLabel={farmer ? 'Animal name' : 'Pet name'}
                  namePlaceholder={farmer ? 'e.g. Lakshmi' : 'e.g. Bruno'}
                  submitLabel={farmer ? 'Add farm animal' : 'Add pet'}
                  onCancel={() => goTo(2)}
                  onSave={addFirstAnimal}
                />
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  )
}
