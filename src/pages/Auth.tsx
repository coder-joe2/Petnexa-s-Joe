import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, Lock, Mail, MapPin, PawPrint, Phone, ShieldCheck, Sprout, Syringe, User, Cloud } from 'lucide-react'
import CollarTag from '../components/CollarTag'
import Field from '../components/Field'
import ForgotPasswordFlow from '../components/ForgotPasswordFlow'
import Logo from '../components/Logo'
import PasswordChecklist from '../components/PasswordChecklist'
import { useAuth } from '../context/AuthContext'
import { PRIVACY_POLICY_HREF } from '../lib/legal'
import { isStrongPassword, PASSWORD_RULES_ERROR } from '../lib/password'
import type { SignupRole } from '../types'

type Mode = 'login' | 'signup'
type Errors = Record<string, string>

const empty = { name: '', email: '', phone: '', city: '', password: '', confirm: '', role: '' as SignupRole | '' }

const ROLE_OPTIONS: { value: SignupRole; label: string; hint: string; icon: typeof PawPrint }[] = [
  { value: 'pet_owner', label: 'Pet Owner', hint: 'Dogs, cats & small pets', icon: PawPrint },
  { value: 'farmer', label: 'Farmer', hint: 'Milk, eggs & livestock', icon: Sprout },
]

export default function Auth({ initialMode = 'login' }: { initialMode?: Mode }) {
  const { login, signup, loginWithGoogle } = useAuth()
  const [mode, setMode] = useState<Mode>(initialMode)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [accepted, setAccepted] = useState(false)

  const set = (key: keyof typeof empty, value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: '' }))
    setFormError('')
  }

  const setRole = (role: SignupRole) => {
    setForm((f) => ({ ...f, role }))
    setErrors((e) => ({ ...e, role: '' }))
    setFormError('')
  }

  const switchMode = (m: Mode) => {
    setMode(m)
    if (m !== 'signup') setAccepted(false)
    setErrors({})
    setFormError('')
  }

  const validate = (): Errors => {
    const e: Errors = {}
    if (mode === 'signup' && !accepted) e.terms = 'Please agree to the Terms and Conditions and Privacy Policy.'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email address.'
    if (!form.password) e.password = 'Enter your password.'
    if (mode === 'signup') {
      if (!form.role) e.role = 'Choose Pet Owner or Farmer to continue.'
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
        : await signup({ name: form.name, email: form.email, phone: form.phone, city: form.city, password: form.password, role: form.role as SignupRole })
    setBusy(false)
    if (err) setFormError(err)
  }

  const continueWithGoogle = async () => {
    if (busy || googleBusy) return
    if (mode === 'signup') {
      const e: Errors = {}
      if (!accepted) e.terms = 'Please agree to the Terms and Conditions and Privacy Policy.'
      if (!form.role) e.role = 'Choose Pet Owner or Farmer to continue.'
      if (Object.keys(e).length) {
        setFormError('')
        setErrors((prev) => ({ ...prev, ...e }))
        return
      }
    }
    setFormError('')
    setGoogleBusy(true)
    // On the sign-up tab, pass the optional profile fields so a brand-new Google
    // account gets them straight away; existing accounts keep their saved profile.
    const err = await loginWithGoogle(
      mode === 'signup'
        ? { name: form.name, phone: form.phone, city: form.city, role: form.role as SignupRole }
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
    <div className="grid w-full flex-1 lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-ink-900 px-12 py-8 text-white lg:block">
        <div className="relative z-10 mx-auto mb-10 max-w-md">
          <Logo light className="h-11" />
        </div>
        <div className="relative z-10 mx-auto max-w-md">
          <h2 className="animate-fade-up text-4xl font-extrabold leading-tight">{mode === 'login' ? 'Your pet’s care, right where you left it.' : 'A few details now, a safer pet from today.'}</h2>
          <ul className="mt-8 space-y-4 text-ink-300">
            {(mode === 'login'
              ? [
                  [Syringe, 'Check which booster is due next'],
                  [ShieldCheck, 'Keep the contact details on your tag up to date'],
                  [Cloud, 'Pick up on any device with the same account'],
                ]
              : [
                  [User, 'Create your account with your name, phone and city'],
                  [PawPrint, 'Add your pets or farm animals'],
                  [ShieldCheck, 'Track care dates and daily farm activity'],
                ]
            ).map(([Icon, text], i) => {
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
        <div className="pointer-events-none mt-8 flex justify-center">
          <CollarTag />
        </div>
        {mode === 'signup' && (
          <div className="relative mx-auto mt-10 max-w-md rounded-2xl border border-white/15 p-6">
            <h3 className="text-lg font-bold">Keep these handy</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-ink-300">
              <li>A phone number someone can reach you on</li>
              <li>Whether you are a Pet Owner or a Farmer</li>
              <li>Your pet or farm animal names and types</li>
              <li>Past vaccine or care dates, if you have them</li>
            </ul>
          </div>
        )}
        <span className="pointer-events-none absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-brand-500/20 blur-3xl" />
      </aside>

      <main className="flex w-full items-start justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-md animate-fade-up">
          {forgotOpen ? (
            <ForgotPasswordFlow initialEmail={form.email.trim()} onBack={() => setForgotOpen(false)} backLabel="Back to log in" />
          ) : (
            <>
          <h1 className="text-3xl font-extrabold">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
          <p className="mt-1.5 text-ink-500">
            {mode === 'login' ? 'Log in to manage your pets and their health.' : 'Choose your role and tell us a little about you to get started.'}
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

                <div className="grid gap-2">
                  <p id="signup-role-label" className="text-sm font-semibold text-ink-800">
                    I am signing up as <span className="text-red-500" aria-hidden>*</span>
                  </p>
                  <div
                    role="radiogroup"
                    aria-labelledby="signup-role-label"
                    aria-required="true"
                    aria-invalid={Boolean(errors.role)}
                    aria-describedby={errors.role ? 'signup-role-error' : undefined}
                    className="grid grid-cols-2 gap-3"
                  >
                    {ROLE_OPTIONS.map(({ value, label, hint, icon: Icon }) => {
                      const selected = form.role === value
                      return (
                        <button
                          key={value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setRole(value)}
                          disabled={busy || googleBusy}
                          className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition ${
                            selected
                              ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/20'
                              : 'border-ink-200 bg-white hover:border-brand-300 hover:bg-ink-50'
                          }`}
                        >
                          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${selected ? 'bg-brand-500 text-white' : 'bg-ink-50 text-ink-600'}`}>
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold text-ink-900">{label}</span>
                            <span className="block text-xs leading-snug text-ink-500">{hint}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  {errors.role && (
                    <p id="signup-role-error" role="alert" className="text-xs font-medium text-red-600">
                      {errors.role}
                    </p>
                  )}
                </div>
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
              <div className="animate-fade-up">
                <Field label="Confirm password" error={errors.confirm}>
                  <input type={show ? 'text' : 'password'} className="input" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} placeholder="Repeat your password" autoComplete="new-password" />
                </Field>
              </div>
            )}

            {formError && <p className="animate-fade-in rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{formError}</p>}

            {mode === 'signup' && (
              <div className="grid gap-1.5">
                <div className="flex items-start gap-2.5">
                  <input
                    id="auth-accept-terms"
                    type="checkbox"
                    required
                    checked={accepted}
                    onChange={(e) => {
                      setAccepted(e.target.checked)
                      setErrors((prev) => ({ ...prev, terms: '' }))
                    }}
                    disabled={busy || googleBusy}
                    aria-invalid={Boolean(errors.terms)}
                    aria-describedby={errors.terms ? 'auth-terms-error' : undefined}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-brand-500"
                  />
                  <span className="min-w-0 flex-1 text-sm leading-snug text-ink-600">
                    <label htmlFor="auth-accept-terms" className="cursor-pointer">
                      I agree to the Terms and Conditions and{' '}
                    </label>
                    <a
                      href={PRIVACY_POLICY_HREF}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-brand-600 hover:underline"
                    >
                      Privacy Policy
                    </a>
                    .
                  </span>
                </div>
                {errors.terms && (
                  <p id="auth-terms-error" role="alert" className="text-xs font-medium text-red-600">
                    {errors.terms}
                  </p>
                )}
              </div>
            )}

            <button type="submit" disabled={busy || googleBusy} className="btn-primary w-full py-3">
              {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
            </button>
            {mode === 'login' && (
              <button
                type="button"
                onClick={() => { setFormError(''); setForgotOpen(true) }}
                disabled={busy || googleBusy}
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
            disabled={busy || googleBusy}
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

          <p className="mt-6 text-center text-sm text-ink-500">
            {mode === 'login' ? 'New to Vetzora?' : 'Already have an account?'}{' '}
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