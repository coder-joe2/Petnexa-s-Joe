import { lazy, Suspense, useEffect, useState } from 'react'
import { LayoutDashboard, LogOut, Shield, ShieldCheck, User, type LucideIcon } from 'lucide-react'
import UserAvatar from '../components/UserAvatar'
import { useAuth } from '../context/AuthContext'
import { isFarmer } from '../lib/roles'
import type { Route } from '../hooks/useRoute'
import { AdminPanel } from './Admin'

const ProfileOverview = lazy(() => import('./profile/ProfileOverview'))
const AccountForm = lazy(() => import('./profile/AccountForm'))
const SecurityForm = lazy(() => import('./profile/SecurityForm'))

type Tab = 'overview' | 'account' | 'security' | 'admin'
const TABS: { key: Tab; label: string; icon: LucideIcon }[] = [
  { key: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'account', label: 'Account', icon: User },
  { key: 'security', label: 'Security', icon: ShieldCheck },
]
const ADMIN_TAB: { key: Tab; label: string; icon: LucideIcon } = { key: 'admin', label: 'Admin', icon: Shield }

const TAB_KEY_PREFIX = 'vetzora:profile-tab:'

function isTab(value: unknown): value is Tab {
  return value === 'overview' || value === 'account' || value === 'security' || value === 'admin'
}

function readSavedTab(userId?: string, isAdmin = false): Tab {
  if (!userId) return 'overview'
  try {
    const saved = sessionStorage.getItem(`${TAB_KEY_PREFIX}${userId}`)
    if (!isTab(saved)) return 'overview'
    return saved === 'admin' && !isAdmin ? 'overview' : saved
  } catch {
    return 'overview'
  }
}

function ProfileSkeleton({ variant }: { variant: Tab }) {
  if (variant === 'overview') {
    return (
      <div className="grid animate-pulse gap-5 sm:gap-6" role="status" aria-live="polite" aria-busy="true">
        <span className="sr-only">Loading profile dashboard</span>
        <div className="h-28 rounded-3xl bg-ink-200/70 sm:h-32" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card min-w-0 p-3.5 sm:p-4">
              <div className="h-9 w-9 rounded-xl bg-ink-100 sm:h-10 sm:w-10" />
              <div className="mt-3 h-7 w-12 rounded-lg bg-ink-100" />
              <div className="mt-2 h-3.5 w-20 max-w-full rounded bg-ink-100" />
            </div>
          ))}
        </div>
        <div className="card grid gap-3 p-5">
          <div className="h-5 w-40 rounded bg-ink-100" />
          <div className="h-4 w-full rounded bg-ink-100" />
          <div className="h-4 w-5/6 rounded bg-ink-100" />
        </div>
      </div>
    )
  }

  return (
    <div className="grid animate-pulse gap-5 sm:gap-6" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading profile {variant} settings</span>
      <div className="card grid gap-4 p-5 sm:p-7">
        <div className="h-6 w-44 max-w-full rounded-lg bg-ink-100" />
        <div className="h-4 w-64 max-w-full rounded bg-ink-100" />
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="grid gap-2">
              <div className="h-4 w-24 rounded bg-ink-100" />
              <div className="h-11 w-full rounded-xl bg-ink-100" />
            </div>
          ))}
        </div>
        <div className="ml-auto h-10 w-32 rounded-xl bg-ink-100" />
      </div>
      {variant === 'security' && <div className="h-36 rounded-2xl border border-ink-100 bg-white/70" />}
    </div>
  )
}

export default function Profile({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const { user, logout } = useAuth()
  const isAdmin = user?.role === 'admin' || user?.role === 'owner'
  const [tab, setTab] = useState<Tab>(() => readSavedTab(user?.id, user?.role === 'admin' || user?.role === 'owner'))
  const [visited, setVisited] = useState<Set<Tab>>(() => new Set([tab]))

  useEffect(() => {
    if (!user) return
    try {
      sessionStorage.setItem(`${TAB_KEY_PREFIX}${user.id}`, tab)
    } catch { /* storage blocked: tab still persists while the page stays mounted */ }
  }, [tab, user])

  useEffect(() => {
    if (!isAdmin && tab === 'admin') setTab('overview')
  }, [isAdmin, tab])

  if (!user) return null
  const farmer = isFarmer(user)
  const sections = isAdmin ? [...TABS, ADMIN_TAB] : TABS

  const selectTab = (next: Tab) => {
    if (next === 'admin' && !isAdmin) return
    setTab(next)
    setVisited((previous) => {
      if (previous.has(next)) return previous
      const updated = new Set(previous)
      updated.add(next)
      return updated
    })
  }

  return (
    <div className="container-x pt-6 sm:pt-10">
      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-6">
        <aside className="card animate-fade-up p-4 lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-center gap-3 lg:flex-col lg:items-stretch">
            <div className="flex min-w-0 flex-1 items-center gap-3 lg:flex-none">
              <UserAvatar user={user} className="h-11 w-11 shrink-0 text-sm sm:h-12 sm:w-12 sm:text-base" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{user.name}</p>
                <p className="truncate text-xs text-ink-500">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-red-100 bg-red-50/70 px-2.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 active:scale-95 sm:px-3 sm:text-sm lg:w-full lg:px-3 lg:text-xs xl:text-sm"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              Log out
            </button>
          </div>

          <nav
            className={`mt-4 grid gap-1 border-t border-ink-100 pt-4 lg:grid-cols-1 lg:gap-1.5 ${
              isAdmin ? 'grid-cols-4' : 'grid-cols-3'
            }`}
            aria-label="Profile sections"
          >
            {sections.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => selectTab(key)}
                aria-current={tab === key ? 'page' : undefined}
                className={`flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl py-2.5 font-semibold transition sm:gap-2 sm:text-sm lg:justify-start lg:gap-2.5 lg:px-3.5 ${
                  isAdmin ? 'px-1 text-[10px] min-[360px]:px-2 min-[360px]:text-[11px] min-[390px]:text-xs' : 'px-2 text-xs'
                } ${
                  tab === key
                    ? farmer
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/25'
                      : 'bg-ink-900 text-white shadow-sm'
                    : farmer
                      ? 'text-ink-700 hover:bg-brand-50 hover:text-brand-800'
                      : 'text-ink-700 hover:bg-ink-50'
                }`}
              >
                <Icon className="hidden h-4 w-4 shrink-0 sm:block" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <div className="min-w-0">
          {visited.has('overview') && (
            <div hidden={tab !== 'overview'} className="motion-safe:animate-fade-in">
              <Suspense fallback={<ProfileSkeleton variant="overview" />}>
                <ProfileOverview onNavigate={onNavigate} />
              </Suspense>
            </div>
          )}
          {visited.has('account') && (
            <div hidden={tab !== 'account'} className="motion-safe:animate-fade-in">
              <Suspense fallback={<ProfileSkeleton variant="account" />}>
                <AccountForm />
              </Suspense>
            </div>
          )}
          {visited.has('security') && (
            <div hidden={tab !== 'security'} className="motion-safe:animate-fade-in">
              <Suspense fallback={<ProfileSkeleton variant="security" />}>
                <SecurityForm />
              </Suspense>
            </div>
          )}
          {isAdmin && visited.has('admin') && (
            <div hidden={tab !== 'admin'} className="motion-safe:animate-fade-in">
              <AdminPanel />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
