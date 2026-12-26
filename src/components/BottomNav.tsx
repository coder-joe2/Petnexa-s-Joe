import { useEffect, useState } from 'react'
import { Baby, MessageSquare, PawPrint, QrCode, ShoppingBag, Syringe, User as UserIcon, Users, X, type LucideIcon } from 'lucide-react'
import type { Route } from '../hooks/useRoute'

type CommunityTab = 'feed' | 'alerts'

interface Props {
  route: Route
  onNavigate: (r: Route) => void
  onOpenCommunity?: (tab: CommunityTab) => void
}

interface NavItem {
  key: string
  label: string
  icon: LucideIcon
  active: boolean
  onClick: () => void
}

const SHEET_SHORTCUTS: { key: CommunityTab | 'store'; label: string; icon: LucideIcon }[] = [
  { key: 'feed', label: 'Feed', icon: MessageSquare },
  { key: 'alerts', label: 'Newborn Alerts', icon: Baby },
  { key: 'store', label: 'Store', icon: ShoppingBag },
]

export default function BottomNav({ route, onNavigate, onOpenCommunity }: Props) {
  const [sheet, setSheet] = useState(false)

  useEffect(() => {
    setSheet(false)
  }, [route])

  useEffect(() => {
    if (!sheet) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSheet(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet])

  const addPetActive = route === 'addpet' || route === 'home' || route === 'login' || route === 'register'

  const items: NavItem[] = [
    { key: 'addpet', label: 'Add Pet', icon: PawPrint, active: addPetActive, onClick: () => onNavigate('addpet') },
    { key: 'vaccination', label: 'Vaccination', icon: Syringe, active: route === 'vaccination', onClick: () => onNavigate('vaccination') },
    { key: 'community', label: 'Community', icon: Users, active: route === 'community', onClick: () => setSheet(true) },
    { key: 'emergency', label: 'Emergency QR Code', icon: QrCode, active: route === 'emergency', onClick: () => onNavigate('emergency') },
    { key: 'profile', label: 'Profile', icon: UserIcon, active: route === 'profile', onClick: () => onNavigate('profile') },
  ]

  const openShortcut = (key: CommunityTab | 'store') => {
    setSheet(false)
    if (key === 'store') {
      onNavigate('store')
      return
    }
    onOpenCommunity?.(key)
    if (route !== 'community') onNavigate('community')
  }

  return (
    <>
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(14,42,48,0.08)] backdrop-blur-lg lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-3 py-2">
          {items.map(({ key, label, icon: Icon, active, onClick }) => (
            <button
              key={key}
              type="button"
              onClick={onClick}
              aria-label={label}
              title={label}
              aria-current={active ? 'page' : undefined}
              className={`grid h-11 place-items-center rounded-xl transition active:scale-95 ${
                active ? 'bg-ink-900 text-white shadow-md' : 'text-ink-500 hover:bg-ink-50 hover:text-ink-900'
              }`}
            >
              <Icon className="h-5 w-5" />
            </button>
          ))}
        </div>
      </nav>

      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Community shortcuts">
          <button
            type="button"
            aria-label="Close community shortcuts"
            onClick={() => setSheet(false)}
            className="absolute inset-0 animate-fade-in bg-ink-900/50 backdrop-blur-sm"
          />
          <div className="absolute inset-x-0 bottom-0 animate-sheet rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl">
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-ink-200" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Community</h2>
              <button
                type="button"
                onClick={() => setSheet(false)}
                aria-label="Close community shortcuts"
                className="rounded-lg p-1.5 text-ink-500 transition hover:bg-ink-50 hover:text-ink-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {SHEET_SHORTCUTS.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => openShortcut(key)}
                  aria-label={label}
                  title={label}
                  className="grid aspect-square place-items-center rounded-2xl border border-ink-100 bg-ink-50 text-ink-800 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-600 active:scale-95"
                >
                  <Icon className="h-7 w-7" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
