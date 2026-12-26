import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, FlaskConical, Lock, Mail, MapPin, Phone, ShieldCheck, Syringe, User, Cloud } from 'lucide-react'
import Logo from '../components/Logo'
import CollarTag from '../components/CollarTag'
import Field from '../components/Field'
import ForgotPasswordFlow from '../components/ForgotPasswordFlow'
import PasswordChecklist from '../components/PasswordChecklist'
import { useAuth } from '../context/AuthContext'
import { PET_TYPES } from '../data'
import { isStrongPassword, PASSWORD_RULES_ERROR } from '../lib/password'
import type { PetType } from '../types'

type Mode = 'login' | 'signup'
type Errors = Record<string, string>

const empty = { name: '', email: '', phone: '', city: '', password: '', confirm: '', petName: '', petType: 'Dog' as PetType }

export default function Auth({ initialMode = 'login' }: { initialMode?: Mode }) {
  const { login, signup, loginWithGoogle, loginTestMode } = useAuth()
  const [mode, setMode] = useState<Mode>(initialMode)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [testBusy, setTestBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)

  const set = (key: keyof typeof empty, value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: '' }))
    setFormError('')
  }

  const switchMode = (m: Mode) => {
    setMode(m)
    setErrors({})
    setFormError('')
  }

  const validate = (): Errors => {
    const e: Errors = {}
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email address.'
    if (!form.password) e.password = 'Enter your password.'
    if (mode === 'signup') {
      if (form.name.trim().length < 2) e.name = 'Enter your full name.'
      if (form.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a 10-digit phone number.'
      if (!form.city.trim()) e.city = 'Enter your city.'
      if (!isStrongPassword(form.password)) e.password = PASSWORD_RULES_ERROR
      if (form.confirm !== form.password) e.confirm = 'Passwords do not match.'
    }
    return e
  }

  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    const err =
      mode === 'login'
        ? await login(form.email, form.password)
        : await signup({ name: form.name, email: form.email, phone: form.phone, city: form.city, password: form.password, petName: form.petName, petType: form.petType })
    setBusy(false)
    if (err) setFormError(err)
  }

  const enterTestingMode = async () => {
    if (busy || testBusy || googleBusy) return
    setFormError('')
    setTestBusy(true)
    const err = await loginTestMode()
    setTestBusy(false)
    if (err) setFormError(err)
  }

  const continueWithGoogle = async () => {
    if (busy || testBusy || googleBusy) return
    setFormError('')
    setGoogleBusy(true)
    // On the sign-up tab, pass the optional profile fields so a brand-new Google
    // account gets them straight away; existing accounts keep their saved profile.
    const err = await loginWithGoogle(
      mode === 'signup'
        ? { name: form.name, phone: form.phone, city: form.city, petName: form.petName, petType: form.petType }
        : undefined,
    )
    setGoogleBusy(false)
    if (err) setFormError(err)
  }

  const eye = (
    <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-500 hover:text-ink-900" aria-label={show ? 'Hide password' : 'Show password'}>
      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  )

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-ink-900 px-12 py-10 text-white lg:flex lg:flex-col">
        <Logo light />
        <div className="relative z-10 mt-auto max-w-md pb-6">
          <h2 className="animate-fade-up text-4xl font-extrabold leading-tight">Everything your pet needs, one tap away.</h2>
          <ul className="mt-8 space-y-4 text-ink-300">
            {[
              [Syringe, 'Track every vaccine and never miss a booster'],
              [ShieldCheck, 'Collar QR that shows your contact details in an emergency'],
              [Cloud, 'Your records are saved to your account and sync across devices'],
            ].map(([Icon, text], i) => {
              const I = Icon as typeof Syringe
              return (
                <li key={String(text)} className="flex animate-fade-up items-center gap-3" style={{ animationDelay: `${300 + i * 120}ms` }}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-brand-400"><I className="h-4 w-4" /></span>
                  {String(text)}
                </li>
              )
            })}
          </ul>
        </div>
        <div className="pointer-events-none absolute -right-6 top-0 scale-90">
          <CollarTag />
        </div>
        <span className="pointer-events-none absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-brand-500/20 blur-3xl" />
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8 lg:hidden"><Logo /></div>
          {forgotOpen ? (
            <ForgotPasswordFlow initialEmail={form.email.trim()} onBack={() => setForgotOpen(false)} backLabel="Back to log in" />
          ) : (
            <>
          <h1 className="text-3xl font-extrabold">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <p className="mt-1.5 text-ink-500">
            {mode === 'login' ? 'Log in to manage your pets and their health.' : 'Tell us a little about you and your pet to get started.'}
          </p>

          <div className="mt-6 grid grid-cols-2 rounded-xl bg-ink-100 p-1" role="tablist">
            {(['login', 'signup'] as Mode[]).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={`rounded-lg py-2 text-sm font-semibold transition ${mode === m ? 'bg-white text-ink-900 shadow' : 'text-ink-500 hover:text-ink-800'}`}
              >
                {m === 'login' ? 'Log in' : 'Sign up'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 grid gap-4" noValidate>
            {mode === 'signup' && (
              <div className="grid animate-fade-up gap-4">
                <Field label="Full name" error={errors.name}>
                  <div className="relative"><User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                    <input className="input pl-10" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Priya Raman" autoComplete="name" />
                  </div>
                </Field>
              </div>
            )}

            <Field label="Email" error={errors.email}>
              <div className="relative"><Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                <input type="email" className="input pl-10" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" autoComplete="email" />
              </div>
            </Field>

            {mode === 'signup' && (
              <div className="grid animate-fade-up gap-4 sm:grid-cols-2">
                <Field label="Phone" error={errors.phone}>
                  <div className="relative"><Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                    <input type="tel" className="input pl-10" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="98765 43210" autoComplete="tel" />
                  </div>
                </Field>
                <Field label="City" error={errors.city}>
                  <div className="relative"><MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                    <input className="input pl-10" value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="Salem" autoComplete="address-level2" />
                  </div>
                </Field>
              </div>
            )}

            <Field label="Password" error={errors.password}>
              <div className="relative"><Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                <input type={show ? 'text' : 'password'} className="input px-10" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                {eye}
              </div>
            </Field>

            {mode === 'signup' && <PasswordChecklist value={form.password} />}

            {mode === 'signup' && (
              <div className="grid animate-fade-up gap-4">
                <Field label="Confirm password" error={errors.confirm}>
                  <input type={show ? 'text' : 'password'} className="input" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} placeholder="Repeat your password" autoComplete="new-password" />
                </Field>
                <div className="rounded-2xl border border-dashed border-ink-200 bg-white p-4">
                  <p className="mb-3 text-sm font-semibold">Your first pet <span className="font-normal text-ink-500">(optional, you can add more later)</span></p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input className="input" value={form.petName} onChange={(e) => set('petName', e.target.value)} placeholder="Pet name" aria-label="Pet name" />
                    <select className="input" value={form.petType} onChange={(e) => set('petType', e.target.value)} aria-label="Pet type">
                      {PET_TYPES.map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {formError && <p className="animate-fade-in rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{formError}</p>}

            <button type="submit" disabled={busy || testBusy || googleBusy} className="btn-primary w-full py-3">
              {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
            </button>
            {mode === 'login' && (
              <button
                type="button"
                onClick={() => { setFormError(''); setForgotOpen(true) }}
                disabled={busy || testBusy || googleBusy}
                className="justify-self-center text-sm font-semibold text-brand-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                Forgot Password?
              </button>
            )}
          </form>

          <div className="my-6 flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider text-ink-400">
            <span className="h-px flex-1 bg-ink-100" /> or <span className="h-px flex-1 bg-ink-100" />
          </div>

          <button
            type="button"
            onClick={continueWithGoogle}
            disabled={busy || testBusy || googleBusy}
            className="btn-ghost w-full justify-center py-3"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.4-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.9-1.75 2.98-4.32 2.98-7.36Z" />
              <path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.62-2.43l-3.24-2.5c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.6-4.12H3.05v2.59A10 10 0 0 0 12 22Z" />
              <path fill="#FBBC05" d="M6.4 13.91a6 6 0 0 1 0-3.82V7.5H3.05a10 10 0 0 0 0 9l3.35-2.59Z" />
              <path fill="#EA4335" d="M12 5.96c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.96 2.98 14.7 2 12 2a10 10 0 0 0-8.95 5.5l3.35 2.59C7.2 7.73 9.4 5.96 12 5.96Z" />
            </svg>
            {googleBusy ? 'Opening Google…' : 'Continue with Google'}
          </button>

          <div className="my-6 flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider text-ink-400">
            <span className="h-px flex-1 bg-ink-100" /> or <span className="h-px flex-1 bg-ink-100" />
          </div>

          <section className="rounded-2xl border border-dashed border-brand-300 bg-brand-50/70 p-4" aria-label="Testing mode">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm">
                <FlaskConical className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-bold text-ink-900">Testing mode</h2>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-500">
                  Log in without entering any information. Everything you add on the inside pages is saved only in this browser.
                </p>
              </div>
            </div>
            <button type="button" onClick={enterTestingMode} disabled={busy || testBusy || googleBusy} className="btn-primary mt-4 w-full justify-center py-2.5">
              <FlaskConical className="h-4 w-4" /> {testBusy ? 'Opening testing mode…' : 'Enter testing mode'}
            </button>
          </section>

          <p className="mt-6 text-center text-sm text-ink-500">
            {mode === 'login' ? 'New to Petnexa?' : 'Already have an account?'}{' '}
            <button onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')} className="font-semibold text-brand-600 hover:underline">
              {mode === 'login' ? 'Create an account' : 'Log in'}
            </button>
          </p>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
