import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, Eye, EyeOff, FlaskConical, Lock, Mail, MapPin, Phone, ShieldCheck, Syringe, User, Cloud } from 'lucide-react'
import Logo from '../components/Logo'
import CollarTag from '../components/CollarTag'
import Field from '../components/Field'
import { useAuth } from '../context/AuthContext'
import { PET_TYPES } from '../data'
import type { PetType } from '../types'

type Mode = 'login' | 'signup'
type ResetStep = 'email' | 'otp' | 'password'
type Errors = Record<string, string>

const empty = { name: '', email: '', phone: '', city: '', password: '', confirm: '', petName: '', petType: 'Dog' as PetType }

export default function Auth({ initialMode = 'login' }: { initialMode?: Mode }) {
  const { login, signup, loginTestMode, requestPasswordReset, verifyResetOtp, resetPassword } = useAuth()
  const [mode, setMode] = useState<Mode>(initialMode)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [testBusy, setTestBusy] = useState(false)
  const [resetStep, setResetStep] = useState<ResetStep | null>(null)
  const [resetEmail, setResetEmail] = useState('')
  const [resetOtp, setResetOtp] = useState('')
  const [resetPass, setResetPass] = useState('')
  const [resetConfirm, setResetConfirm] = useState('')
  const [resetError, setResetError] = useState('')
  const [resetNotice, setResetNotice] = useState('')
  const [resetBusy, setResetBusy] = useState(false)
  const [resendWait, setResendWait] = useState(0)

  useEffect(() => {
    if (resendWait <= 0) return
    const timer = window.setTimeout(() => setResendWait((n) => Math.max(0, n - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [resendWait])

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
    if (form.password.length < 6) e.password = 'Use at least 6 characters.'
    if (mode === 'signup') {
      if (form.name.trim().length < 2) e.name = 'Enter your full name.'
      if (form.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a 10-digit phone number.'
      if (!form.city.trim()) e.city = 'Enter your city.'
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
    if (busy || testBusy) return
    setFormError('')
    setTestBusy(true)
    const err = await loginTestMode()
    setTestBusy(false)
    if (err) setFormError(err)
  }

  const openForgot = () => {
    setResetStep('email')
    setResetEmail(form.email.trim())
    setResetOtp('')
    setResetPass('')
    setResetConfirm('')
    setResetError('')
    setResetNotice('')
    setResendWait(0)
    setFormError('')
  }

  const closeForgot = () => {
    if (resetBusy) return
    setResetStep(null)
    setResetError('')
    setResetNotice('')
    setResetOtp('')
    setResetPass('')
    setResetConfirm('')
    setResendWait(0)
  }

  const submitResetEmail = async (ev: FormEvent) => {
    ev.preventDefault()
    const email = resetEmail.trim()
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setResetError('Enter a valid email address.')
      return
    }
    setResetBusy(true)
    setResetError('')
    setResetNotice('')
    const err = await requestPasswordReset(email)
    setResetBusy(false)
    if (err) {
      setResetError(err)
      return
    }
    setResetEmail(email)
    setResetOtp('')
    setResetStep('otp')
    setResetNotice('We sent a 6-digit OTP to your email.')
    setResendWait(60)
  }

  const resendOtp = async () => {
    if (resetBusy || resendWait > 0) return
    setResetBusy(true)
    setResetError('')
    setResetNotice('')
    const err = await requestPasswordReset(resetEmail)
    setResetBusy(false)
    if (err) {
      setResetError(err)
      const wait = err.match(/wait (\d+) second/i)
      if (wait) setResendWait(Number(wait[1]))
      return
    }
    setResetOtp('')
    setResetNotice('A fresh OTP was sent to your email.')
    setResendWait(60)
  }

  const submitResetOtp = async (ev: FormEvent) => {
    ev.preventDefault()
    if (!/^\d{6}$/.test(resetOtp)) {
      setResetError('Enter the 6-digit OTP sent to your email.')
      return
    }
    setResetBusy(true)
    setResetError('')
    const err = await verifyResetOtp(resetEmail, resetOtp)
    setResetBusy(false)
    if (err) {
      setResetError(err)
      return
    }
    setResetNotice('')
    setResetStep('password')
  }

  const submitNewPassword = async (ev: FormEvent) => {
    ev.preventDefault()
    if (resetPass.length < 6) {
      setResetError('New password must be at least 6 characters.')
      return
    }
    if (resetPass !== resetConfirm) {
      setResetError('New passwords do not match.')
      return
    }
    setResetBusy(true)
    setResetError('')
    const err = await resetPassword(resetEmail, resetOtp, resetPass)
    setResetBusy(false)
    if (err) setResetError(err)
  }

  const backToResetEmail = () => {
    if (resetBusy) return
    setResetStep('email')
    setResetOtp('')
    setResetPass('')
    setResetConfirm('')
    setResetError('')
    setResetNotice('')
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
          {resetStep ? (
            <div className="animate-fade-in">
              <button
                type="button"
                onClick={closeForgot}
                disabled={resetBusy}
                className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 transition hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ArrowLeft className="h-4 w-4" /> Back to log in
              </button>
              <h1 className="text-3xl font-extrabold">
                {resetStep === 'email' ? 'Reset your password' : resetStep === 'otp' ? 'Enter your OTP' : 'Choose a new password'}
              </h1>
              <p className="mt-1.5 text-ink-500">
                {resetStep === 'email' && 'Enter the email linked to your PetNexa account and we’ll send a 6-digit verification code.'}
                {resetStep === 'otp' && <>We sent a 6-digit code to <span className="font-semibold text-ink-800">{resetEmail}</span>. It expires in 10 minutes.</>}
                {resetStep === 'password' && 'Your OTP is verified. Set a new password to continue straight to Add Pet.'}
              </p>

              {resetStep === 'email' && (
                <form onSubmit={submitResetEmail} className="mt-6 grid gap-4" noValidate>
                  <Field label="Email">
                    <div className="relative"><Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                      <input
                        type="email"
                        className="input pl-10"
                        value={resetEmail}
                        onChange={(e) => { setResetEmail(e.target.value); setResetError('') }}
                        placeholder="you@example.com"
                        autoComplete="email"
                        autoFocus
                      />
                    </div>
                  </Field>
                  {resetError && <p className="animate-fade-in rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{resetError}</p>}
                  <button type="submit" disabled={resetBusy} className="btn-primary w-full py-3">
                    {resetBusy ? 'Sending OTP…' : 'Send OTP'}
                  </button>
                </form>
              )}

              {resetStep === 'otp' && (
                <form onSubmit={submitResetOtp} className="mt-6 grid gap-4" noValidate>
                  <Field label="6-digit OTP" hint={resetNotice || undefined}>
                    <div className="relative"><ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                      <input
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        className="input pl-10 tracking-[0.35em]"
                        value={resetOtp}
                        onChange={(e) => { setResetOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setResetError('') }}
                        placeholder="000000"
                        autoFocus
                      />
                    </div>
                  </Field>
                  {resetError && <p className="animate-fade-in rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{resetError}</p>}
                  <button type="submit" disabled={resetBusy} className="btn-primary w-full py-3">
                    {resetBusy ? 'Verifying…' : 'Verify OTP'}
                  </button>
                  <button
                    type="button"
                    onClick={resendOtp}
                    disabled={resetBusy || resendWait > 0}
                    className="justify-self-center text-sm font-semibold text-brand-600 hover:underline disabled:cursor-not-allowed disabled:text-ink-300 disabled:no-underline"
                  >
                    {resendWait > 0 ? `Resend OTP in ${resendWait}s` : 'Resend OTP'}
                  </button>
                </form>
              )}

              {resetStep === 'password' && (
                <form onSubmit={submitNewPassword} className="mt-6 grid gap-4" noValidate>
                  <Field label="New password">
                    <div className="relative"><Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                      <input
                        type={show ? 'text' : 'password'}
                        className="input px-10"
                        value={resetPass}
                        onChange={(e) => { setResetPass(e.target.value); setResetError('') }}
                        placeholder="At least 6 characters"
                        autoComplete="new-password"
                        autoFocus
                      />
                      {eye}
                    </div>
                  </Field>
                  <Field label="Confirm new password">
                    <input
                      type={show ? 'text' : 'password'}
                      className="input"
                      value={resetConfirm}
                      onChange={(e) => { setResetConfirm(e.target.value); setResetError('') }}
                      placeholder="Repeat your new password"
                      autoComplete="new-password"
                    />
                  </Field>
                  {resetError && <p className="animate-fade-in rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{resetError}</p>}
                  <button type="submit" disabled={resetBusy} className="btn-primary w-full py-3">
                    {resetBusy ? 'Updating password…' : 'Update password'}
                  </button>
                </form>
              )}

              {resetStep !== 'email' && (
                <button
                  type="button"
                  onClick={backToResetEmail}
                  disabled={resetBusy}
                  className="mt-4 w-full text-center text-xs font-semibold text-ink-500 transition hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Use a different email
                </button>
              )}
            </div>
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
                <input type={show ? 'text' : 'password'} className="input px-10" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="At least 6 characters" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                {eye}
              </div>
            </Field>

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

            <button type="submit" disabled={busy || testBusy} className="btn-primary w-full py-3">
              {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
            </button>
            {mode === 'login' && (
              <button
                type="button"
                onClick={openForgot}
                disabled={busy || testBusy}
                className="justify-self-center text-sm font-semibold text-brand-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                Forgot Password?
              </button>
            )}
          </form>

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
            <button type="button" onClick={enterTestingMode} disabled={busy || testBusy} className="btn-primary mt-4 w-full justify-center py-2.5">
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
