import { useEffect, useState, type FormEvent } from 'react'
import { Baby, Bell, BellRing, Heart, MapPin, MessageCircle, Plus, Send, ShoppingBag, Sparkles, type LucideIcon } from 'lucide-react'
import Modal from '../components/Modal'
import Field from '../components/Field'
import PetAvatar from '../components/PetAvatar'
import Store from './Store'
import AIAnalyzer from './AIAnalyzer'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api, errorText } from '../lib/api'
import { isFarmer } from '../lib/roles'
import { PET_TYPES } from '../data'
import type { LitterAlert, PetType, Post } from '../types'
import { initials, timeAgo } from '../lib/utils'

const TAGS = ['Question', 'Health', 'Tips', 'Story']

type CommunityTab = 'feed' | 'alerts' | 'store' | 'analyzer'
const SECTIONS: { key: CommunityTab; label: string; icon: LucideIcon }[] = [
  { key: 'feed', label: 'Feed', icon: MessageCircle },
  { key: 'alerts', label: 'Newborn Alerts', icon: Baby },
  { key: 'store', label: 'Store', icon: ShoppingBag },
  { key: 'analyzer', label: 'AI Analyzer', icon: Sparkles },
]

export default function Community() {
  const { user } = useAuth()
  const [tab, setTab] = useState<CommunityTab>('feed')
  const sections = isFarmer(user) ? SECTIONS.filter((section) => section.key !== 'alerts') : SECTIONS
  const activeTab = sections.some((section) => section.key === tab) ? tab : 'feed'

  return (
    <div className="container-x py-10">
      <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 sm:pb-0" role="tablist" aria-label="Community sections">
        {sections.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`community-tab-${key}`}
            aria-selected={activeTab === key}
            aria-controls={`community-panel-${key}`}
            onClick={() => setTab(key)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition min-[360px]:px-4 ${
              activeTab === key ? 'bg-ink-900 text-white shadow' : 'bg-white text-ink-700 ring-1 ring-ink-100 hover:ring-ink-300'
            }`}
          >
            <Icon className="hidden h-4 w-4 min-[390px]:block" />
            {label}
          </button>
        ))}
      </div>
      <div id={`community-panel-${activeTab}`} role="tabpanel" aria-labelledby={`community-tab-${activeTab}`} className="motion-safe:animate-fade-in">
        {activeTab === 'feed' && <Feed />}
        {activeTab === 'alerts' && <Alerts />}
        {activeTab === 'store' && <Store embedded />}
        {activeTab === 'analyzer' && <AIAnalyzer embedded />}
      </div>
    </div>
  )
}

function Feed() {
  const { user } = useAuth()
  const toast = useToast()
  const farmer = isFarmer(user)
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [text, setText] = useState('')
  const [tag, setTag] = useState(TAGS[0])
  const [openId, setOpenId] = useState<string | null>(null)
  const [comment, setComment] = useState('')

  useEffect(() => {
    api<Post[]>('/posts').then(setPosts).catch((e) => { toast(errorText(e), 'error'); setPosts([]) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!user) return null
  if (!posts) return <p className="py-10 text-center text-ink-500">Loading community...</p>

  const replace = (post: Post) => setPosts((ps) => (ps ?? []).map((p) => (p.id === post.id ? post : p)))

  const publish = async (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    try {
      const created = await api<Post>('/posts', 'POST', { text: text.trim(), tag })
      setPosts((p) => [created, ...(p ?? [])])
      setText('')
      toast('Posted to the community')
    } catch (err) { toast(errorText(err), 'error') }
  }

  const like = async (id: string) => {
    // Update the heart straight away, then confirm with the server.
    setPosts((ps) => (ps ?? []).map((p) => (p.id === id ? { ...p, likedBy: p.likedBy.includes(user.id) ? p.likedBy.filter((x) => x !== user.id) : [...p.likedBy, user.id] } : p)))
    try { replace(await api<Post>(`/posts/${id}/like`, 'POST')) } catch (err) { toast(errorText(err), 'error') }
  }

  const addComment = async (id: string) => {
    if (!comment.trim()) return
    try {
      replace(await api<Post>(`/posts/${id}/comments`, 'POST', { text: comment.trim() }))
      setComment('')
    } catch (err) { toast(errorText(err), 'error') }
  }

  return (
    <div className="mx-auto grid max-w-2xl gap-4">
      <form onSubmit={publish} className="card animate-fade-up p-4 sm:p-5">
        <textarea className="input min-h-20 resize-y" value={text} onChange={(e) => setText(e.target.value)} placeholder={farmer ? 'Share something with the community…' : 'Share something with other pet parents…'} maxLength={400} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {TAGS.map((t) => (
              <button type="button" key={t} onClick={() => setTag(t)} className={`rounded-full px-3 py-1 text-xs font-semibold transition ${tag === t ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-700 hover:bg-ink-200'}`}>{t}</button>
            ))}
          </div>
          <button className="btn-primary" disabled={!text.trim()}><Send className="h-4 w-4" /> Post</button>
        </div>
      </form>

      {posts.map((p, i) => {
        const liked = p.likedBy.includes(user.id)
        const open = openId === p.id
        const postIsFarmer = p.authorRole === 'farmer' || (!p.authorRole && p.authorId === user.id && farmer)
        return (
          <article key={p.id} style={{ animationDelay: `${Math.min(i, 5) * 60}ms` }} className="card animate-fade-up p-4 sm:p-5">
            <header className="flex items-start gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-ink-900 text-sm font-bold text-white">{initials(p.author)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.author}</p>
                <p className="text-xs text-ink-500">{timeAgo(p.time)}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <span
                  className={`chip ${postIsFarmer ? 'bg-leaf-100 text-leaf-600' : 'bg-brand-100 text-brand-700'}`}
                  data-role-badge={postIsFarmer ? 'farmer' : 'pet_owner'}
                >
                  {postIsFarmer ? 'Farmer' : 'Pet Owner'}
                </span>
                <span className="chip bg-ink-100 text-ink-700">{p.tag}</span>
              </div>
            </header>
            <p className="mt-3 whitespace-pre-wrap text-ink-800">{p.text}</p>
            <footer className="mt-4 flex gap-2 border-t border-ink-100 pt-3">
              <button onClick={() => like(p.id)} aria-pressed={liked} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition active:scale-90 ${liked ? 'bg-rose-50 text-rose-600' : 'text-ink-500 hover:bg-ink-50'}`}>
                <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} /> {p.likedBy.length}
              </button>
              <button onClick={() => { setOpenId(open ? null : p.id); setComment('') }} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-ink-500 transition hover:bg-ink-50">
                <MessageCircle className="h-4 w-4" /> {p.comments.length}
              </button>
            </footer>
            {open && (
              <div className="mt-3 animate-slide-down space-y-2">
                {p.comments.map((c) => (
                  <p key={c.id} className="rounded-xl bg-ink-50 px-3 py-2 text-sm"><span className="font-semibold">{c.author}</span> {c.text}</p>
                ))}
                <div className="flex gap-2">
                  <input className="input" value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addComment(p.id)} placeholder="Write a comment" />
                  <button className="btn-dark px-3" onClick={() => addComment(p.id)} aria-label="Send comment"><Send className="h-4 w-4" /></button>
                </div>
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}

function Alerts() {
  const { user } = useAuth()
  const toast = useToast()
  const { updateProfile } = useAuth()
  const [alerts, setAlerts] = useState<LitterAlert[] | null>(null)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ petType: 'Dog' as PetType, breed: '', count: 1, city: user?.city ?? '' })

  useEffect(() => {
    api<LitterAlert[]>('/alerts').then(setAlerts).catch((e) => { toast(errorText(e), 'error'); setAlerts([]) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!user) return null
  if (!alerts) return <p className="py-10 text-center text-ink-500">Loading alerts...</p>
  const saved = user.savedAlerts ?? []

  const toggle = (id: string) => {
    const on = saved.includes(id)
    updateProfile({ savedAlerts: on ? saved.filter((x) => x !== id) : [...saved, id] })
    toast(on ? 'Reminder removed' : 'We will remind you about this litter')
  }

  const announce = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.city.trim()) return
    try {
      const created = await api<LitterAlert>('/alerts', 'POST', form)
      setAlerts((a) => [created, ...(a ?? [])])
      setModal(false)
      toast('Litter alert posted')
    } catch (err) { toast(errorText(err), 'error') }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-500">New litters announced by owners. Tap the bell to get a reminder.</p>
        <button className="btn-primary" onClick={() => setModal(true)}><Plus className="h-4 w-4" /> Announce a litter</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {alerts.map((a, i) => {
          const on = saved.includes(a.id)
          return (
            <article key={a.id} style={{ animationDelay: `${Math.min(i, 5) * 60}ms` }} className="card animate-fade-up p-5">
              <div className="flex items-start justify-between">
                <PetAvatar type={a.petType} size="lg" />
                <button onClick={() => toggle(a.id)} aria-pressed={on} aria-label={on ? 'Remove reminder' : 'Remind me'} className={`rounded-xl p-2.5 transition active:scale-90 ${on ? 'bg-brand-500 text-white' : 'bg-ink-50 text-ink-700 hover:bg-ink-100'}`}>
                  {on ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                </button>
              </div>
              <h3 className="mt-4 text-lg font-bold">{a.count} {a.breed} {a.petType === 'Other' ? 'pets' : `${a.petType.toLowerCase()}${a.count > 1 ? 's' : ''}`}</h3>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-500"><MapPin className="h-3.5 w-3.5" /> {a.city}</p>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-500"><Baby className="h-3.5 w-3.5" /> Born {timeAgo(a.date)} · by {a.author}</p>
            </article>
          )
        })}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Announce a litter">
        <form onSubmit={announce} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pet type">
              <select className="input" value={form.petType} onChange={(e) => setForm({ ...form, petType: e.target.value as PetType })}>{PET_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            </Field>
            <Field label="Number born"><input type="number" min={1} max={20} className="input" value={form.count} onChange={(e) => setForm({ ...form, count: Math.max(1, Number(e.target.value) || 1) })} /></Field>
          </div>
          <Field label="Breed"><input className="input" value={form.breed} onChange={(e) => setForm({ ...form, breed: e.target.value })} placeholder="e.g. Indie" /></Field>
          <Field label="City"><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
          <div className="flex justify-end gap-3"><button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button><button className="btn-primary">Post alert</button></div>
        </form>
      </Modal>
    </div>
  )
}
