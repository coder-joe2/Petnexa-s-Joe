import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react'
import Field from './Field'
import PasswordChecklist from './PasswordChecklist'
import { useAuth } from '../context/AuthContext'
import { isStrongPassword, PASSWORD_RULES_ERROR } from '../lib/password'

type ResetStep = 'email' | 'otp' | 'password'

interface Props {
  initialEmail?: string
  onBack?: () => void
  backLabel?: string
}

/**
 * Shared Forgot Password flow used on the Login page and in Profile > Security.
 * The backend enforces OTP expiry, attempts, resend cooldown and password rules.
 */
export default function ForgotPasswordFlow({ initialEmail = '', onBack, backLabel = 'Back' }: Props) {
  const { requestPasswordReset, verifyResetOtp, resetPassword } = useAuth()
  const [step, setStep] = useState<ResetStep>('email')
  const [email, setEmail] = useState(initialEmail.trim())
  const [otp, setOtp] = useState('')
  const [pass, setPass] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [resendWait, setResendWait] = useState(0)
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (resendWait <= 0) return
    const timer = window.setTimeout(() => setResendWait((n) => Math.max(0, n - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [resendWait])

  const submitEmail = async (ev: FormEvent) => {
    ev.preventDefault()
    const clean = email.trim()
    if (!/^\S+@\S+\.\S+$/.test(clean)) {
      setError('Enter a valid email address.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    const err = await requestPasswordReset(clean)
    setBusy(false)
    if (err) {
      setError(err)
      return
    }
    setEmail(clean)
    setOtp('')
    setStep('otp')
    setNotice('We sent a 6-digit OTP to your email.')
    setResendWait(60)
  }

  const resendOtp = async () => {
    if (busy || resendWait > 0) return
    setBusy(true)
    setError('')
    setNotice('')
    const err = await requestPasswordReset(email)
    setBusy(false)
    if (err) {
      setError(err)
      const wait = err.match(/wait (\d+) second/i)
      if (wait) setResendWait(Number(wait[1]))
      return
    }
    setOtp('')
    setNotice('A fresh OTP was sent to your email.')
    setResendWait(60)
  }

  const submitOtp = async (ev: FormEvent) => {
    ev.preventDefault()
    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit OTP sent to your email.')
      return
    }
    setBusy(true)
    setError('')
    const err = await verifyResetOtp(email, otp)
    setBusy(false)
    if (err) {
      setError(err)
      return
    }
    setNotice('')
    setStep('password')
  }

  const submitPassword = async (ev: FormEvent) => {
    ev.preventDefault()
    if (!isStrongPassword(pass)) {
      setError(PASSWORD_RULES_ERROR)
      return
    }
    if (pass !== confirm) {
      setError('New passwords do not match.')
      return
    }
    setBusy(true)
    setError('')
    const err = await resetPassword(email, otp, pass)
    setBusy(false)
    if (err) setError(err)
  }

  const backToEmail = () => {
    if (busy) return
    setStep('email')
    setOtp('')
    setPass('')
    setConfirm('')
    setError('')
    setNotice('')
  }

  const eye = (
    <button
      type="button"
      onClick={() => setShow((s) => !s)}
      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-500 hover:text-ink-900"
      aria-label={show ? 'Hide password' : 'Show password'}
    >
      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  )

  return (
    <div className="animate-fade-in">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          disabled={busy}
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 transition hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" /> {backLabel}
        </button>
      )}
      <h1 className="text-3xl font-extrabold">
        {step === 'email' ? 'Reset your password' : step === 'otp' ? 'Enter your OTP' : 'Choose a new password'}
      </h1>
      <p className="mt-1.5 text-ink-500">
        {step === 'email' && 'Enter the email linked to your PetNexa account and we’ll send a 6-digit verification code.'}
        {step === 'otp' && <>We sent a 6-digit code to <span className="font-semibold text-ink-800">{email}</span>. It expires in 10 minutes.</>}
        {step === 'password' && 'Your OTP is verified. Set a new password to continue straight to Add Pet.'}
      </p>

      {step === 'email' && (
        <form onSubmit={submitEmail} className="mt-6 grid gap-4" noValidate>
          <Field label="Email">
            <div className="relative"><Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
              <input
                type="email"
                className="input pl-10"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError('') }}
                placeholder="you@example.com"
                autoComplete="email"
                autoFocus
              />
            </div>
          </Field>
          {error && <p className="animate-fade-in rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full py-3">
            {busy ? 'Sending OTP…' : 'Send OTP'}
          </button>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={submitOtp} className="mt-6 grid gap-4" noValidate>
          <Field label="6-digit OTP" hint={notice || undefined}>
            <div className="relative"><ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className="input pl-10 tracking-[0.35em]"
                value={otp}
                onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setError('') }}
                placeholder="000000"
                autoFocus
              />
            </div>
          </Field>
          {error && <p className="animate-fade-in rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full py-3">
            {busy ? 'Verifying…' : 'Verify OTP'}
          </button>
          <button
            type="button"
            onClick={resendOtp}
            disabled={busy || resendWait > 0}
            className="justify-self-center text-sm font-semibold text-brand-600 hover:underline disabled:cursor-not-allowed disabled:text-ink-300 disabled:no-underline"
          >
            {resendWait > 0 ? `Resend OTP in ${resendWait}s` : 'Resend OTP'}
          </button>
        </form>
      )}

      {step === 'password' && (
        <form onSubmit={submitPassword} className="mt-6 grid gap-4" noValidate>
          <Field label="New password">
            <div className="relative"><Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
              <input
                type={show ? 'text' : 'password'}
                className="input px-10"
                value={pass}
                onChange={(e) => { setPass(e.target.value); setError('') }}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                autoFocus
              />
              {eye}
            </div>
          </Field>
          <PasswordChecklist value={pass} />
          <Field label="Confirm new password">
            <input
              type={show ? 'text' : 'password'}
              className="input"
              value={confirm}
              onChange={(e) => { setConfirm(e.target.value); setError('') }}
              placeholder="Repeat your new password"
              autoComplete="new-password"
            />
          </Field>
          {error && <p className="animate-fade-in rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full py-3">
            {busy ? 'Updating password…' : 'Update password'}
          </button>
        </form>
      )}

      {step !== 'email' && (
        <button
          type="button"
          onClick={backToEmail}
          disabled={busy}
          className="mt-4 w-full text-center text-xs font-semibold text-ink-500 transition hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Use a different email
        </button>
      )}
    </div>
  )
}
