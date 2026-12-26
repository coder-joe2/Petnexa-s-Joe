import { useState, type FormEvent } from 'react'
import Field from '../components/Field'
import { useAuth } from '../context/AuthContext'

/** Shown after logging in with a password that someone else created. */
export default function TempPassword() {
  const { changePassword, logout } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (next.length < 8) return setError('Use at least 8 characters.')
    setBusy(true)
    setError((await changePassword(current, next)) ?? '')
    setBusy(false)
  }

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <h1 className="text-xl font-extrabold">Set your own password</h1>
        <Field label="Temporary password">
          <input className="input" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        </Field>
        <Field label="New password" error={error}>
          <input className="input" type="password" value={next} onChange={(e) => setNext(e.target.value)} required />
        </Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving...' : 'Save password'}</button>
        <button type="button" className="btn-ghost w-full" onClick={logout}>Log out</button>
      </form>
    </div>
  )
}
