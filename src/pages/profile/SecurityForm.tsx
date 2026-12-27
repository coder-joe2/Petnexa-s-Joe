import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, KeyRound, Trash2 } from 'lucide-react'
import Field from '../../components/Field'
import Modal from '../../components/Modal'
import PasswordChecklist from '../../components/PasswordChecklist'
import ForgotPasswordFlow from '../../components/ForgotPasswordFlow'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { isStrongPassword, PASSWORD_RULES_ERROR } from '../../lib/password'

export default function SecurityForm() {
  const { changePassword, deleteAccount, user } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [visible, setVisible] = useState({ current: false, next: false, confirm: false })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isStrongPassword(form.next)) return setError(PASSWORD_RULES_ERROR)
    if (form.next !== form.confirm) return setError('New passwords do not match.')
    const err = await changePassword(form.current, form.next)
    if (err) return setError(err)
    setForm({ current: '', next: '', confirm: '' })
    setError('')
    toast('Password updated')
  }

  const set = (k: keyof typeof form, v: string) => { setForm({ ...form, [k]: v }); setError('') }
  const toggleVisible = (k: keyof typeof visible) => setVisible((v) => ({ ...v, [k]: !v[k] }))

  const passwordInput = (k: keyof typeof form, autoComplete: string, placeholder?: string) => (
    <div className="relative">
      <input
        type={visible[k] ? 'text' : 'password'}
        className="input pr-10"
        value={form[k]}
        onChange={(e) => set(k, e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
      />
      <button
        type="button"
        onClick={() => toggleVisible(k)}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-500 transition hover:text-ink-900"
        aria-label={visible[k] ? `Hide ${k === 'confirm' ? 'confirm new password' : k === 'next' ? 'new password' : 'current password'}` : `Show ${k === 'confirm' ? 'confirm new password' : k === 'next' ? 'new password' : 'current password'}`}
        aria-pressed={visible[k]}
      >
        {visible[k] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )

  return (
    <div className="grid gap-6">
      <form onSubmit={submit} className="card grid gap-4 p-5 sm:p-7" noValidate>
        <div><h2 className="text-lg font-bold">Change password</h2><p className="text-sm text-ink-500">Use a password you do not use anywhere else.</p></div>
        <Field label="Current password">{passwordInput('current', 'current-password')}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New password">{passwordInput('next', 'new-password', 'At least 8 characters')}</Field>
          <Field label="Confirm new password">{passwordInput('confirm', 'new-password')}</Field>
        </div>
        <PasswordChecklist value={form.next} />
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{error}</p>}
        <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-4">
          <button type="button" onClick={() => setForgotOpen(true)} className="text-sm font-semibold text-brand-600 hover:underline">
            Forgot Password?
          </button>
          <button className="btn-dark w-full sm:w-auto"><KeyRound className="h-4 w-4" /> Update password</button>
        </div>
      </form>

      <section className="rounded-2xl border border-red-200 bg-red-50/50 p-5 sm:p-7">
        <h2 className="text-lg font-bold text-red-700">Delete account</h2>
        <p className="mt-1 text-sm text-ink-700">Removes your profile, pets and vaccination records permanently.</p>
        <button className="btn-danger mt-4 w-full sm:w-auto" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" /> Delete my account</button>
      </section>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete your account?">
        <p className="text-sm text-ink-700">All your data will be removed. This cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-ghost" onClick={() => setConfirmDelete(false)}>Cancel</button>
          <button className="btn bg-red-600 text-white hover:bg-red-700" onClick={deleteAccount}>Delete account</button>
        </div>
      </Modal>

      <Modal open={forgotOpen} onClose={() => setForgotOpen(false)} title="Forgot Password">
        <ForgotPasswordFlow
          initialEmail={user?.email ?? ''}
          onBack={() => setForgotOpen(false)}
          backLabel="Back to security"
        />
      </Modal>
    </div>
  )
}
