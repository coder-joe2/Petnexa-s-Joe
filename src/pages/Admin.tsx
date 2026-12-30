import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { ChevronDown, Filter } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api, errorText } from '../lib/api'
import type { LitterAlert, Post, Product, VaccineRule } from '../types'

const TABS = ['Dashboard', 'Users', 'Pets', 'Vaccines', 'Schedule', 'Store', 'Community'] as const
type Tab = (typeof TABS)[number]

/** Runs one admin action, shows errors, and reloads the list. Returns true when it worked. */
type Run = (path: string, method: string, body?: unknown) => Promise<boolean>

/** Loads an admin list and gives back an action runner that refreshes it. */
function useAdminData<T>(path: string) {
  const toast = useToast()
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api<T>(path)
      .then((d) => { setData(d); setError('') })
      .catch((e) => setError(errorText(e)))
  }, [path])
  useEffect(load, [load])

  const run: Run = async (to, method, body) => {
    try {
      await api(to, method, body)
      toast('Saved')
      load()
      return true
    } catch (e) {
      toast(errorText(e), 'error')
      return false
    }
  }
  return { data, error, run }
}

function Status({ data, error }: { data: unknown; error: string }) {
  if (error) return <p className="py-8 text-center font-semibold text-red-600">{error}</p>
  if (!data) return <p className="py-8 text-center font-semibold text-ink-500">Loading...</p>
  return null
}

function Table({ head, rows }: { head: string[]; rows: { key: string; cells: ReactNode[] }[] }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-ink-50 text-ink-700">
          <tr>{head.map((h) => <th key={h} className="whitespace-nowrap px-4 py-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-ink-100">
          {rows.map((r) => (
            <tr key={r.key}>{r.cells.map((c, i) => <td key={head[i]} className="px-4 py-3 align-middle">{c}</td>)}</tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={head.length} className="px-4 py-8 text-center text-ink-500">Nothing here yet.</td></tr>}
        </tbody>
      </table>
    </div>
  )
}

function Search({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <input className="input sm:w-72" placeholder="Search" aria-label="Search" value={value} onChange={(e) => onChange(e.target.value)} />
}

const matches = (q: string, ...values: (string | undefined)[]) => values.join(' ').toLowerCase().includes(q.trim().toLowerCase())
const small = 'btn-ghost px-3 py-1.5'
const danger = 'btn-danger px-3 py-1.5'

function Dashboard() {
  const { data, error } = useAdminData<Record<string, number>>('/admin/stats')
  if (!data) return <Status data={data} error={error} />
  const cards = [['users', 'Users'], ['pets', 'Pets'], ['vaccines', 'Vaccine records'], ['overdue', 'Overdue vaccines'], ['products', 'Products'], ['posts', 'Community posts']]
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
      {cards.map(([k, label]) => (
        <div key={k} className="card p-5">
          <p className="text-sm text-ink-500">{label}</p>
          <p className="mt-1 font-display text-3xl font-extrabold">{data[k]}</p>
        </div>
      ))}
    </div>
  )
}

interface AdminUser { id: string; name: string; email: string; city?: string; role: 'user' | 'pet_owner' | 'farmer' | 'admin' | 'owner'; blocked?: boolean }

const randomPassword = () => {
  // At least one of each kind, to satisfy the site's password rules.
  const sets = ['abcdefghjkmnpqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '@#$%&*']
  const r = crypto.getRandomValues(new Uint32Array(12))
  return Array.from(r, (n, i) => sets[i % 4][n % sets[i % 4].length]).join('')
}

function Users() {
  const { user } = useAuth()
  const isOwner = user?.role === 'owner'
  const { data, error, run } = useAdminData<AdminUser[]>('/admin/users')
  const [q, setQ] = useState('')
  const blank = { name: '', email: '', password: '', role: 'admin' }
  const [form, setForm] = useState(blank)
  const set = (k: keyof typeof blank, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const create = async (e: FormEvent) => {
    e.preventDefault()
    if (await run('/admin/users', 'POST', form)) setForm(blank)
  }
  const resetPass = (u: AdminUser) => {
    const password = window.prompt(`New temporary password for ${u.email}. Copy it before pressing OK.`, randomPassword())
    if (password) void run(`/admin/users/${u.id}`, 'PATCH', { password })
  }

  return (
    <div className="space-y-5">
      {isOwner && (
        <form onSubmit={create} className="card grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <input className="input" placeholder="Name" aria-label="Name" value={form.name} onChange={(e) => set('name', e.target.value)} required />
          <input className="input" type="email" placeholder="Login email (username)" aria-label="Login email" autoComplete="off" value={form.email} onChange={(e) => set('email', e.target.value)} required />
          <div className="flex gap-2">
            <input className="input" placeholder="Password" aria-label="Password" autoComplete="off" minLength={8} value={form.password} onChange={(e) => set('password', e.target.value)} required />
            <button type="button" className={small} onClick={() => set('password', randomPassword())}>Generate</button>
          </div>
          <select className="input" aria-label="Role" value={form.role} onChange={(e) => set('role', e.target.value)}>
            <option value="admin">Admin</option>
            <option value="pet_owner">Pet Owner</option>
            <option value="farmer">Farmer</option>
          </select>
          <button className="btn-primary">Create account</button>
        </form>
      )}
      <Search value={q} onChange={setQ} />
      <Status data={data} error={error} />
      {data && (
        <Table
          head={['Name', 'Email', 'City', 'Role', 'Actions']}
          rows={data.filter((u) => matches(q, u.name, u.email, u.city)).map((u) => ({
            key: u.id,
            cells: [
              <>{u.name}{u.blocked && <span className="chip ml-2 bg-red-50 text-red-700">Blocked</span>}</>,
              u.email,
              u.city || '-',
              isOwner && u.role !== 'owner' ? (
                <select className="input py-1.5" aria-label={`Role of ${u.email}`} style={{ minWidth: 120 }} value={u.role} onChange={(e) => void run(`/admin/users/${u.id}`, 'PATCH', { role: e.target.value })}>
                  <option value="pet_owner">Pet Owner</option>
                  <option value="farmer">Farmer</option>
                  <option value="admin">Admin</option>
                </select>
              ) : u.role === 'pet_owner' ? 'Pet Owner' : u.role,
              u.role === 'owner' || (!isOwner && u.role === 'admin') ? '-' : (
                <div className="flex gap-2">
                  <button className={small} onClick={() => void run(`/admin/users/${u.id}`, 'PATCH', { blocked: !u.blocked })}>{u.blocked ? 'Unblock' : 'Block'}</button>
                  {isOwner && <button className={small} onClick={() => resetPass(u)}>New password</button>}
                  {isOwner && <button className={danger} onClick={() => window.confirm(`Delete ${u.email} and all their pets?`) && void run(`/admin/users/${u.id}`, 'DELETE')}>Delete</button>}
                </div>
              ),
            ],
          }))}
        />
      )}
    </div>
  )
}

interface AdminPet { id: string; name: string; type: string; breed: string; isLost?: boolean; owner: string; email: string; phone: string }

function Pets() {
  const { data, error, run } = useAdminData<AdminPet[]>('/admin/pets')
  const [q, setQ] = useState('')
  return (
    <div className="space-y-4">
      <Search value={q} onChange={setQ} />
      <Status data={data} error={error} />
      {data && (
        <Table
          head={['Pet', 'Type / breed', 'Owner', 'Contact', 'Actions']}
          rows={data.filter((p) => matches(q, p.name, p.type, p.breed, p.owner, p.email)).map((p) => ({
            key: p.id,
            cells: [
              <>{p.name}{p.isLost && <span className="chip ml-2 bg-red-50 text-red-700">Lost</span>}</>,
              `${p.type} ${p.breed}`,
              p.owner,
              p.phone || p.email,
              <button className={danger} onClick={() => window.confirm(`Delete ${p.name}?`) && void run(`/admin/pets/${p.id}`, 'DELETE')}>Delete</button>,
            ],
          }))}
        />
      )}
    </div>
  )
}

interface AdminVaccine { id: string; name: string; dueDate: string; pet: string; owner: string; status: 'Done' | 'Overdue' | 'Upcoming' }

function Vaccines() {
  const { data, error, run } = useAdminData<AdminVaccine[]>('/admin/vaccines')
  const [filter, setFilter] = useState('All')
  const colour = { Done: 'bg-leaf-100 text-leaf-600', Overdue: 'bg-red-50 text-red-700', Upcoming: 'bg-brand-100 text-brand-700' }
  return (
    <div className="space-y-4">
      <select className="input sm:w-48" aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)}>
        {['All', 'Overdue', 'Upcoming', 'Done'].map((s) => <option key={s}>{s}</option>)}
      </select>
      <Status data={data} error={error} />
      {data && (
        <Table
          head={['Vaccine', 'Pet', 'Owner', 'Due date', 'Status', 'Actions']}
          rows={data.filter((v) => filter === 'All' || v.status === filter).map((v) => ({
            key: v.id,
            cells: [
              v.name, v.pet, v.owner, v.dueDate,
              <span className={`chip ${colour[v.status]}`}>{v.status}</span>,
              <button className={small} onClick={() => void run(`/admin/vaccines/${v.id}`, 'PATCH', { done: v.status !== 'Done' })}>{v.status === 'Done' ? 'Undo' : 'Mark done'}</button>,
            ],
          }))}
        />
      )}
    </div>
  )
}

function Schedule() {
  const toast = useToast()
  const { data, error, run } = useAdminData<VaccineRule[]>('/vaccine-rules')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)

  const upload = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formElement = e.currentTarget
    if (!file || !window.confirm('This replaces the whole vaccine schedule with the rows in this file. Continue?')) return
    setBusy(true)
    try {
      const csv = await file.text()
      if (await run('/admin/vaccine-rules', 'POST', { csv })) {
        setFile(null)
        formElement.reset()
      }
    } catch {
      toast('Could not read the file.', 'error')
    }
    setBusy(false)
  }

  return (
    <div className="space-y-4">
      <form onSubmit={upload} className="card grid gap-3 p-5">
        <p className="text-sm text-ink-700">
          In Google Sheets choose File &gt; Download &gt; Comma Separated Values (.csv), then upload it here.{' '}
          <a className="font-semibold text-brand-700 underline" href={`${import.meta.env.BASE_URL}vaccine-schedule-template.csv`} download>Download sample CSV</a>
        </p>
        <input className="input min-w-0" type="file" accept=".csv,text/csv" aria-label="Vaccine schedule CSV" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <button className="btn-primary sm:w-48" disabled={!file || busy}>{busy ? 'Uploading…' : 'Upload CSV'}</button>
      </form>
      <Status data={data} error={error} />
      {data && (
        <Table
          head={['Pet', 'Breed', 'Vaccine', 'Age (weeks)', 'Repeat (months)', 'Notes']}
          rows={data.map((r) => ({
            key: r.id,
            cells: [r.petType, r.breed || 'All', r.vaccine, r.ageWeeks, r.repeatMonths || '-', r.notes || '-'],
          }))}
        />
      )}
    </div>
  )
}

const emptyProduct = { name: '', category: 'Food', price: '', blurb: '', imageUrl: '', affiliateUrl: '' }

function StoreAdmin() {
  const { data, error, run } = useAdminData<Product[]>('/products')
  const [form, setForm] = useState(emptyProduct)
  const [editId, setEditId] = useState<string | null>(null)
  const set = (k: keyof typeof emptyProduct, v: string) => setForm((f) => ({ ...f, [k]: v }))
  const reset = () => { setForm(emptyProduct); setEditId(null) }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const ok = await run(editId ? `/admin/products/${editId}` : '/admin/products', editId ? 'PATCH' : 'POST', form)
    if (ok) reset()
  }
  const edit = (p: Product) => {
    setEditId(p.id)
    setForm({ name: p.name, category: p.category, price: String(p.price), blurb: p.blurb, imageUrl: p.imageUrl ?? '', affiliateUrl: p.affiliateUrl ?? '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="space-y-5">
      <form onSubmit={save} className="card grid gap-3 p-5 sm:grid-cols-3">
        <input className="input" placeholder="Product name" aria-label="Product name" value={form.name} onChange={(e) => set('name', e.target.value)} required />
        <select className="input" aria-label="Category" value={form.category} onChange={(e) => set('category', e.target.value)}>
          {['Food', 'Toys', 'Care', 'Beds', 'Wear'].map((c) => <option key={c}>{c}</option>)}
        </select>
        <input className="input" type="number" min="0" placeholder="Price (Rs)" aria-label="Price" value={form.price} onChange={(e) => set('price', e.target.value)} required />
        <input className="input sm:col-span-3" placeholder="Short description" aria-label="Description" value={form.blurb} onChange={(e) => set('blurb', e.target.value)} />
        <input className="input" type="url" placeholder="Image link (https://, optional)" aria-label="Image link" value={form.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} />
        <input className="input" type="url" placeholder="Affiliate link (https://, optional)" aria-label="Affiliate link" value={form.affiliateUrl} onChange={(e) => set('affiliateUrl', e.target.value)} />
        <div className="flex gap-2">
          <button className="btn-primary flex-1">{editId ? 'Update product' : 'Add product'}</button>
          {editId && <button type="button" className="btn-ghost" onClick={reset}>Cancel</button>}
        </div>
      </form>
      <Status data={data} error={error} />
      {data && (
        <Table
          head={['Product', 'Category', 'Price', 'Affiliate', 'Actions']}
          rows={data.map((p) => ({
            key: p.id,
            cells: [
              p.name, p.category, `Rs ${p.price}`, p.affiliateUrl ? 'Yes' : 'No',
              <div className="flex gap-2">
                <button className={small} onClick={() => edit(p)}>Edit</button>
                <button className={danger} onClick={() => window.confirm(`Delete ${p.name}?`) && void run(`/admin/products/${p.id}`, 'DELETE')}>Delete</button>
              </div>,
            ],
          }))}
        />
      )}
    </div>
  )
}

function Community() {
  const { data, error, run } = useAdminData<{ posts: Post[]; alerts: LitterAlert[] }>('/admin/community')
  if (!data) return <Status data={data} error={error} />
  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold">Posts and comments</h2>
      <Table
        head={['Author', 'Post', 'Comments', 'Actions']}
        rows={data.posts.map((p) => ({
          key: p.id,
          cells: [
            p.author,
            p.text,
            <ul className="space-y-1">
              {p.comments.map((c) => (
                <li key={c.id} className="flex items-center gap-2">
                  <span><b>{c.author}:</b> {c.text}</span>
                  <button className="text-xs font-semibold text-red-600" onClick={() => window.confirm('Delete this comment?') && void run(`/admin/posts/${p.id}/comments/${c.id}`, 'DELETE')}>Remove</button>
                </li>
              ))}
            </ul>,
            <button className={danger} onClick={() => window.confirm('Delete this post?') && void run(`/admin/posts/${p.id}`, 'DELETE')}>Delete</button>,
          ],
        }))}
      />
      <h2 className="text-lg font-bold">Litter alerts</h2>
      <Table
        head={['Author', 'Pet', 'City', 'Actions']}
        rows={data.alerts.map((a) => ({
          key: a.id,
          cells: [a.author, `${a.count} ${a.breed} ${a.petType}`, a.city,
            <button className={danger} onClick={() => window.confirm('Delete this alert?') && void run(`/admin/alerts/${a.id}`, 'DELETE')}>Delete</button>],
        }))}
      />
    </div>
  )
}

export function AdminPanel() {
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('Dashboard')
  const isAdmin = user?.role === 'admin' || user?.role === 'owner'
  if (!isAdmin) return null
  const views: Record<Tab, JSX.Element> = {
    Dashboard: <Dashboard />, Users: <Users />, Pets: <Pets />, Vaccines: <Vaccines />, Schedule: <Schedule />, Store: <StoreAdmin />, Community: <Community />,
  }
  return (
    <div>
      <div className="mb-5 flex items-center gap-2.5">
        <label htmlFor="admin-filter" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-ink-700">
          <Filter className="h-4 w-4" /> Filter
        </label>
        <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
          <select
            id="admin-filter"
            value={tab}
            onChange={(e) => setTab(e.target.value as Tab)}
            className="input appearance-none py-2 pl-3 pr-9"
            aria-label="Admin section"
          >
            {TABS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
        </div>
      </div>
      {views[tab]}
    </div>
  )
}

export default function Admin() {
  return (
    <div className="container-x py-10">
      <AdminPanel />
    </div>
  )
}
