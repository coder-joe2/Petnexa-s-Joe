import { useState, type FormEvent } from 'react'
import { KeyRound, Trash2 } from 'lucide-react'
import Field from '../../components/Field'
import Modal from '../../components/Modal'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export default function SecurityForm() {
  const { changePassword, deleteAccount } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (form.next.length < 6) return setError('New password must be at least 6 characters.')
    if (form.next !== form.confirm) return setError('New passwords do not match.')
    const err = await changePassword(form.current, form.next)
    if (err) return setError(err)
    setForm({ current: '', next: '', confirm: '' })
    setError('')
    toast('Password updated')
  }

  const set = (k: keyof typeof form, v: string) => { setForm({ ...form, [k]: v }); setError('') }

  return (
    <div className="grid gap-6">
      <form onSubmit={submit} className="card grid gap-4 p-5 sm:p-7" noValidate>
        <div><h2 className="text-lg font-bold">Change password</h2><p className="text-sm text-ink-500">Use a password you do not use anywhere else.</p></div>
        <Field label="Current password"><input type="password" className="input" value={form.current} onChange={(e) => set('current', e.target.value)} autoComplete="current-password" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New password"><input type="password" className="input" value={form.next} onChange={(e) => set('next', e.target.value)} autoComplete="new-password" /></Field>
          <Field label="Confirm new password"><input type="password" className="input" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} autoComplete="new-password" /></Field>
        </div>
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{error}</p>}
        <div className="flex justify-end"><button className="btn-dark"><KeyRound className="h-4 w-4" /> Update password</button></div>
      </form>

      <section className="rounded-2xl border border-red-200 bg-red-50/50 p-5 sm:p-7">
        <h2 className="text-lg font-bold text-red-700">Delete account</h2>
        <p className="mt-1 text-sm text-ink-700">Removes your profile, pets and vaccination records permanently.</p>
        <button className="btn-danger mt-4" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" /> Delete my account</button>
      </section>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete your account?">
        <p className="text-sm text-ink-700">All your data will be removed. This cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-ghost" onClick={() => setConfirmDelete(false)}>Cancel</button>
          <button className="btn bg-red-600 text-white hover:bg-red-700" onClick={deleteAccount}>Delete account</button>
        </div>
      </Modal>
    </div>
  )
}
