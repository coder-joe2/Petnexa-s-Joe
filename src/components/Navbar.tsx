import { useEffect, useRef, useState } from 'react'
import { Bell, CalendarDays, CheckCheck, ClipboardList, Clock, Home, Info, LayoutGrid, LogIn, LogOut, Menu, PawPrint, QrCode, ShoppingBag, ShoppingCart, ShieldCheck, Sparkles, Syringe, Trash2, User as UserIcon, Users, X, type LucideIcon } from 'lucide-react'
import Logo from './Logo'
import UserAvatar from './UserAvatar'
import { useAuth } from '../context/AuthContext'
import { useCartOptional } from '../context/CartContext'
import { useNotifications } from '../context/NotificationContext'
import { usePetsOptional } from '../context/PetContext'
import { unviewedPinnedDateCount } from '../lib/calendarPins'
import { isNotificationDelivered } from '../lib/notifications'
import { formatDate, formatTimeLabel } from '../lib/utils'
import { homeRouteFor, isFarmer } from '../lib/roles'
import type { Route } from '../hooks/useRoute'

export const NAV: { route: Route; label: string; icon: LucideIcon }[] = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'vaccination', label: 'Calendar', icon: CalendarDays },
  { route: 'emergency', label: 'Emergency QR', icon: QrCode },
  { route: 'community', label: 'Community', icon: Users },
  { route: 'store', label: 'Store', icon: ShoppingBag },
  { route: 'analyzer', label: 'AI Analyzer', icon: Sparkles },
]

export const FARMER_NAV: { route: Route; label: string; icon: LucideIcon }[] = [
  { route: 'farm-addpet', label: 'Add Farm Pet', icon: PawPrint },
  { route: 'calendar', label: 'Calendar', icon: CalendarDays },
  { route: 'community', label: 'Community', icon: Users },
  { route: 'activity', label: 'Activity', icon: ClipboardList },
]

const PUBLIC_NAV: { route: Route; label: string; icon: LucideIcon }[] = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'features', label: 'Features', icon: LayoutGrid },
  { route: 'about', label: 'About', icon: Info },
]

interface Props { route: Route; onNavigate: (r: Route) => void }

const isActiveRoute = (current: Route, target: Route) =>
  current === target || (target === 'addpet' && (current === 'home' || current === 'login' || current === 'register'))

function PublicNavbar({ route, onNavigate }: Props) {
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    setMenu(false)
  }, [route])

  return (
    <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/85 backdrop-blur-lg">
      <div className="container-x flex h-16 items-center justify-between gap-2 sm:gap-4">
        <button onClick={() => onNavigate('home')} aria-label="Vetzora home">
          <Logo />
        </button>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {PUBLIC_NAV.map(({ route: r, label, icon: Icon }) => {
            const active = isActiveRoute(route, r)
            return (
              <button
                key={r}
                onClick={() => onNavigate(r)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  active ? 'bg-ink-900 text-white' : 'text-ink-700 hover:bg-ink-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            )
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button onClick={() => onNavigate('login')} className="btn-ghost whitespace-nowrap px-2.5 py-2 sm:px-5 sm:py-2.5">
            <LogIn className="hidden h-4 w-4 sm:block" /> Log in
          </button>
          <button onClick={() => onNavigate('register')} className="btn-primary whitespace-nowrap px-2.5 py-2 sm:px-5 sm:py-2.5">
            Sign up
          </button>
          <button onClick={() => setMenu((m) => !m)} className="rounded-xl p-2 text-ink-800 hover:bg-ink-50 sm:p-2.5 lg:hidden" aria-label="Toggle menu" aria-expanded={menu}>
            {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menu && (
        <nav className="animate-slide-down border-t border-ink-100 bg-white px-4 pb-5 pt-3 lg:hidden" aria-label="Mobile">
          <div className="grid gap-1">
            {PUBLIC_NAV.map(({ route: r, label, icon: Icon }) => {
              const active = isActiveRoute(route, r)
              return (
                <button
                  key={r}
                  onClick={() => onNavigate(r)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${active ? 'bg-ink-900 text-white' : 'text-ink-800 hover:bg-ink-50'}`}
                >
                  <Icon className="h-5 w-5" />
                  {label}
                </button>
              )
            })}
          </div>
        </nav>
      )}
    </header>
  )
}

function AuthedNavbar({ route, onNavigate }: Props) {
  const { user, logout } = useAuth()
  const cart = useCartOptional()
  const petsCtx = usePetsOptional()
  const calendarUnviewed = petsCtx ? unviewedPinnedDateCount(petsCtx.vaccines, petsCtx.unviewedPinIds) : 0
  const { notifications, unreadCount, permission, requestPermission, markAllRead, deleteNotification } = useNotifications()
  const [drop, setDrop] = useState(false)
  const [notif, setNotif] = useState(false)
  const [askingPermission, setAskingPermission] = useState(false)
  const dropRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)
  const count = cart?.count ?? 0
  const setOpen = cart?.setOpen ?? (() => {})

  const enableBrowserAlerts = async () => {
    setAskingPermission(true)
    try { await requestPermission() } finally { setAskingPermission(false) }
  }

  useEffect(() => {
    setDrop(false)
    setNotif(false)
  }, [route])

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDrop(false)
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotif(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  // Opening the notification panel immediately clears the unread badge and dots.
  useEffect(() => {
    if (notif && unreadCount > 0) markAllRead()
  }, [notif, unreadCount, markAllRead])

  if (!user) return null

  const farmer = isFarmer(user)
  const homeRoute = homeRouteFor(user)
  const authedNav: { route: Route; label: string; icon: LucideIcon }[] = farmer
    ? FARMER_NAV
    : [
        { route: 'addpet', label: 'Add Pet', icon: PawPrint },
        ...NAV.slice(1),
      ]
  const isAdmin = user.role === 'admin' || user.role === 'owner'

  return (
    <header className={`sticky top-0 z-40 border-b bg-white/85 backdrop-blur-lg ${farmer ? 'border-brand-100' : 'border-ink-100'}`}>
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <button onClick={() => onNavigate(homeRoute)} aria-label="Vetzora home">
          <Logo />
        </button>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {authedNav.map(({ route: r, label, icon: Icon }) => {
            const active = isActiveRoute(route, r)
            const showUnviewed = (r === 'vaccination' || r === 'calendar') && calendarUnviewed > 0
            return (
              <button
                key={r}
                data-tour={`tour-${r}`}
                onClick={() => onNavigate(r)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  active
                    ? farmer
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/25'
                      : 'bg-ink-900 text-white'
                    : farmer
                      ? 'text-ink-700 hover:bg-brand-50 hover:text-brand-700'
                      : 'text-ink-700 hover:bg-ink-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {showUnviewed && (
                  <span
                    data-unviewed-pins={calendarUnviewed}
                    aria-label={`${calendarUnviewed} unviewed pinned ${calendarUnviewed === 1 ? 'date' : 'dates'}`}
                    className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold leading-none ${
                      active ? 'bg-white text-brand-700' : 'bg-brand-500 text-white'
                    }`}
                  >
                    {calendarUnviewed > 9 ? '9+' : calendarUnviewed}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button onClick={() => setOpen(true)} className="relative rounded-xl p-2.5 text-ink-800 transition hover:bg-ink-50" aria-label={`Cart, ${count} items`}>
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[11px] font-bold text-white">{count}</span>
            )}
          </button>

          <div ref={dropRef} className="relative hidden lg:block">
            <button
              data-tour="tour-profile"
              onClick={() => { setDrop((d) => !d); setNotif(false) }}
              className={`flex items-center rounded-full ring-2 transition ${
                route === 'profile' ? 'ring-brand-500' : 'ring-transparent hover:ring-brand-500/40'
              }`}
              aria-label="Account menu"
              aria-current={route === 'profile' ? 'page' : undefined}
            >
              <UserAvatar user={user} />
            </button>
            {drop && (
              <div className="absolute right-0 mt-3 w-64 animate-slide-down rounded-2xl border border-ink-100 bg-white p-2 shadow-xl">
                <div className="border-b border-ink-100 px-3 pb-3 pt-2">
                  <p className="truncate font-semibold">{user.name}</p>
                  <p className="truncate text-xs text-ink-500">{user.email}</p>
                </div>
                <button onClick={() => onNavigate('profile')} className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-ink-50">
                  <UserIcon className="h-4 w-4" /> My profile
                </button>
                {isAdmin && (
                  <button onClick={() => onNavigate('admin')} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-ink-50">
                    <ShieldCheck className="h-4 w-4" /> Admin panel
                  </button>
                )}
                <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50">
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              </div>
            )}
          </div>

          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => { setNotif((n) => !n); setDrop(false) }}
              className={`relative rounded-xl p-2.5 text-ink-800 transition hover:bg-ink-50 ${
                notif ? 'bg-ink-50' : ''
              }`}
              aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
              aria-expanded={notif}
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[11px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {notif && (
              <div
                role="dialog"
                aria-label="Notifications"
                className="fixed inset-x-3 top-[4.25rem] z-50 max-h-[min(30rem,calc(100vh-10rem))] animate-slide-down overflow-y-auto rounded-3xl border border-ink-100 bg-white p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:max-h-[min(34rem,calc(100vh-6rem))] sm:w-[22rem]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">Notifications</p>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[11px] font-bold text-white">{unreadCount} new</span>
                    )}
                  </div>
                  <button type="button" onClick={() => setNotif(false)} aria-label="Close notifications" className="rounded-lg p-1 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {permission === 'default' && (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50 px-3 py-2.5">
                    <p className="text-xs leading-relaxed text-ink-700">
                      Get browser alerts 2 days and 1 day before a calendar entry is due.
                    </p>
                    <button
                      type="button"
                      onClick={enableBrowserAlerts}
                      disabled={askingPermission}
                      className="shrink-0 rounded-full bg-ink-900 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-ink-800 disabled:opacity-60"
                    >
                      {askingPermission ? 'Asking...' : 'Turn on'}
                    </button>
                  </div>
                )}
                {permission === 'denied' && (
                  <p className="mt-3 rounded-2xl border border-ink-100 bg-ink-50 px-3 py-2.5 text-xs leading-relaxed text-ink-500">
                    Browser alerts are blocked in your browser settings. Reminders will still show here in the app.
                  </p>
                )}
                {permission === 'unsupported' && (
                  <p className="mt-3 rounded-2xl border border-ink-100 bg-ink-50 px-3 py-2.5 text-xs leading-relaxed text-ink-500">
                    This browser does not support browser alerts. Reminders will still show here in the app.
                  </p>
                )}
                {permission === 'granted' && (
                  <p className="mt-3 flex items-center gap-2 rounded-2xl border border-leaf-100 bg-leaf-100/50 px-3 py-2.5 text-xs font-medium text-ink-700">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-leaf-500" />
                    Browser alerts are on for calendar reminders.
                  </p>
                )}

                {notifications.length === 0 ? (
                  <p className="mt-4 text-sm text-ink-500">
                    You&rsquo;re all caught up. New reminders and updates will appear here.
                  </p>
                ) : (
                  <ul className="mt-3 grid gap-2">
                    {notifications.map((n) => {
                      const delivered = isNotificationDelivered(n)
                      const unread = delivered && !n.readAt
                      return (
                        <li
                          key={n.id}
                          className={`rounded-2xl border p-3 transition ${
                            unread ? 'border-brand-100 bg-brand-50/50' : 'border-ink-100 bg-white'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl ${
                              delivered ? 'bg-brand-500/10 text-brand-600' : 'bg-ink-50 text-ink-500'
                            }`}>
                              {!delivered
                                ? <Clock className="h-4 w-4" />
                                : n.kind === 'welcome'
                                  ? <PawPrint className="h-4 w-4" />
                                  : n.emoji
                                    ? <span className="text-base leading-none" aria-hidden>{n.emoji}</span>
                                    : <Syringe className="h-4 w-4" />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className={`text-sm font-semibold ${unread ? 'text-ink-900' : 'text-ink-700'}`}>{n.title}</p>
                                {unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-label="Unread" />}
                              </div>
                              <p className="mt-0.5 text-xs leading-relaxed text-ink-500">{n.message}</p>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <span className="text-[11px] font-medium text-ink-500">
                                  {!delivered
                                    ? `Scheduled for ${formatDate(n.remindOn ?? '')}${n.remindTime ? `, ${formatTimeLabel(n.remindTime)}` : ''}`
                                    : n.kind === 'vaccine' && n.dueDate
                                      ? `Due ${formatDate(n.dueDate)}${n.remindTime ? `, ${formatTimeLabel(n.remindTime)}` : ''}`
                                      : 'Just now'}
                                </span>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  {delivered && !unread && (
                                    <span className="inline-flex items-center gap-1 text-[11px] text-ink-500">
                                      <CheckCheck className="h-3 w-3" /> Read
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => deleteNotification(n.id)}
                                    aria-label={`Delete ${n.title}`}
                                    className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-semibold text-red-600 transition hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3 w-3" /> Delete
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label="Profile"
            aria-current={route === 'profile' ? 'page' : undefined}
            className={`grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full p-0.5 ring-2 ring-offset-2 ring-offset-white transition lg:hidden ${
              route === 'profile'
                ? 'bg-ink-900 text-white ring-brand-500'
                : 'border border-ink-200 bg-white ring-transparent hover:border-brand-400 hover:ring-brand-500/20'
            }`}
          >
            <UserAvatar user={user} className="h-full w-full text-xs" />
          </button>
        </div>
      </div>
    </header>
  )
}

export default function Navbar(props: Props) {
  const { user } = useAuth()
  if (!user) return <PublicNavbar {...props} />
  return <AuthedNavbar {...props} />
}
