import { useState } from 'react'
import { LayoutDashboard, LogOut, ShieldCheck, User, UserCog, type LucideIcon } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import UserAvatar from '../components/UserAvatar'
import ProfileOverview from './profile/ProfileOverview'
import AccountForm from './profile/AccountForm'
import SecurityForm from './profile/SecurityForm'
import { useAuth } from '../context/AuthContext'
import type { Route } from '../hooks/useRoute'

type Tab = 'overview' | 'account' | 'security'
const TABS: { key: Tab; label: string; icon: LucideIcon }[] = [
  { key: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'account', label: 'Account', icon: User },
  { key: 'security', label: 'Security', icon: ShieldCheck },
]

export default function Profile({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const { user, logout } = useAuth()
  const [tab, setTab] = useState<Tab>('overview')
  if (!user) return null

  return (
    <div className="container-x py-10">
      <PageHeader icon={UserCog} title="Owner profile" subtitle="Manage your details and your account settings." />

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="card animate-fade-up p-4 lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-center gap-3 border-b border-ink-100 pb-4">
            <UserAvatar user={user} className="h-12 w-12 text-base" />
            <div className="min-w-0">
              <p className="truncate font-bold">{user.name}</p>
              <p className="truncate text-xs text-ink-500">{user.email}</p>
            </div>
          </div>
          <nav className="-mx-1 mt-3 flex gap-1 overflow-x-auto px-1 lg:flex-col" aria-label="Profile sections">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                aria-current={tab === key}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${tab === key ? 'bg-ink-900 text-white' : 'text-ink-700 hover:bg-ink-50'}`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
            <button onClick={logout} className="flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 lg:mt-2">
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </nav>
        </aside>

        <div key={tab} className="min-w-0 animate-fade-up">
          {tab === 'overview' && <ProfileOverview onNavigate={onNavigate} />}
          {tab === 'account' && <AccountForm />}
          {tab === 'security' && <SecurityForm />}
        </div>
      </div>
    </div>
  )
}
