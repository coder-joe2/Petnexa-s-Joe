import { useEffect, useRef, useState } from 'react'
import { Home, Info, LayoutGrid, LogIn, LogOut, Menu, PawPrint, QrCode, ShoppingBag, ShoppingCart, ShieldCheck, Sparkles, Syringe, User as UserIcon, Users, X, type LucideIcon } from 'lucide-react'
import Logo from './Logo'
import UserAvatar from './UserAvatar'
import { useAuth } from '../context/AuthContext'
import { useCartOptional } from '../context/CartContext'
import type { Route } from '../hooks/useRoute'

export const NAV: { route: Route; label: string; icon: LucideIcon }[] = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'vaccination', label: 'Vaccines', icon: Syringe },
  { route: 'emergency', label: 'Emergency QR', icon: QrCode },
  { route: 'community', label: 'Community', icon: Users },
  { route: 'store', label: 'Store', icon: ShoppingBag },
  { route: 'analyzer', label: 'AI Analyzer', icon: Sparkles },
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
        <button onClick={() => onNavigate('home')} aria-label="Petnexa home">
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
  const [menu, setMenu] = useState(false)
  const [drop, setDrop] = useState(false)
  const dropRef = useRef<HTMLDivElement>(null)
  const count = cart?.count ?? 0
  const setOpen = cart?.setOpen ?? (() => {})

  useEffect(() => {
    setMenu(false)
    setDrop(false)
  }, [route])

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDrop(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  if (!user) return null

  const authedNav: { route: Route; label: string; icon: LucideIcon }[] = [
    { route: 'addpet', label: 'Add Pet', icon: PawPrint },
    ...NAV.slice(1),
  ]
  const isAdmin = user.role === 'admin' || user.role === 'owner'
  const extraNav: { route: Route; label: string; icon: LucideIcon }[] = isAdmin ? [{ route: 'admin', label: 'Admin panel', icon: ShieldCheck }] : []

  return (
    <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/85 backdrop-blur-lg">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <button onClick={() => onNavigate('addpet')} aria-label="Petnexa home">
          <Logo />
        </button>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {authedNav.map(({ route: r, label, icon: Icon }) => {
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

        <div className="flex items-center gap-2">
          <button onClick={() => setOpen(true)} className="relative rounded-xl p-2.5 text-ink-800 transition hover:bg-ink-50" aria-label={`Cart, ${count} items`}>
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[11px] font-bold text-white">{count}</span>
            )}
          </button>

          <div ref={dropRef} className="relative hidden lg:block">
            <button onClick={() => setDrop((d) => !d)} className="flex items-center rounded-full ring-2 ring-transparent transition hover:ring-brand-500/40" aria-label="Account menu">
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

          <button onClick={() => setMenu((m) => !m)} className="rounded-xl p-2.5 text-ink-800 hover:bg-ink-50 lg:hidden" aria-label="Toggle menu" aria-expanded={menu}>
            {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menu && (
        <nav className="animate-slide-down border-t border-ink-100 bg-white px-4 pb-5 pt-3 lg:hidden" aria-label="Mobile">
          <div className="mb-3 flex items-center gap-3 rounded-2xl bg-ink-50 p-3">
            <UserAvatar user={user} className="h-11 w-11" />
            <div className="min-w-0">
              <p className="truncate font-semibold">{user.name}</p>
              <p className="truncate text-xs text-ink-500">{user.email}</p>
            </div>
          </div>
          <div className="grid gap-1">
            {[...authedNav, { route: 'profile' as Route, label: 'My profile', icon: UserIcon }, ...extraNav].map(({ route: r, label, icon: Icon }) => {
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
            <button onClick={logout} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-600 hover:bg-red-50">
              <LogOut className="h-5 w-5" /> Log out
            </button>
          </div>
        </nav>
      )}
    </header>
  )
}

export default function Navbar(props: Props) {
  const { user } = useAuth()
  if (!user) return <PublicNavbar {...props} />
  return <AuthedNavbar {...props} />
}
