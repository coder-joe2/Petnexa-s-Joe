import { CalendarDays, ClipboardList, PawPrint, QrCode, Syringe, User as UserIcon, Users, type LucideIcon } from 'lucide-react'
import type { Route } from '../hooks/useRoute'
import { useAuth } from '../context/AuthContext'
import { isFarmer } from '../lib/roles'

interface Props {
  route: Route
  onNavigate: (r: Route) => void
}

interface NavItem {
  key: string
  label: string
  icon: LucideIcon
  active: boolean
  onClick: () => void
}

export default function BottomNav({ route, onNavigate }: Props) {
  const { user } = useAuth()
  const farmer = isFarmer(user)
  const addPetActive = route === 'addpet' || route === 'home' || route === 'login' || route === 'register'
  const farmPetActive = route === 'farm-addpet' || route === 'home' || route === 'login' || route === 'register'

  const items: NavItem[] = farmer
    ? [
        { key: 'farm-addpet', label: 'Add Farm Pet', icon: PawPrint, active: farmPetActive, onClick: () => onNavigate('farm-addpet') },
        { key: 'calendar', label: 'Calendar', icon: CalendarDays, active: route === 'calendar', onClick: () => onNavigate('calendar') },
        { key: 'community', label: 'Community', icon: Users, active: route === 'community', onClick: () => onNavigate('community') },
        { key: 'activity', label: 'Activity', icon: ClipboardList, active: route === 'activity', onClick: () => onNavigate('activity') },
        { key: 'profile', label: 'Profile', icon: UserIcon, active: route === 'profile', onClick: () => onNavigate('profile') },
      ]
    : [
        { key: 'addpet', label: 'Add Pet', icon: PawPrint, active: addPetActive, onClick: () => onNavigate('addpet') },
        { key: 'vaccination', label: 'Vaccination', icon: Syringe, active: route === 'vaccination', onClick: () => onNavigate('vaccination') },
        { key: 'community', label: 'Community', icon: Users, active: route === 'community', onClick: () => onNavigate('community') },
        { key: 'emergency', label: 'Emergency QR Code', icon: QrCode, active: route === 'emergency', onClick: () => onNavigate('emergency') },
        { key: 'profile', label: 'Profile', icon: UserIcon, active: route === 'profile', onClick: () => onNavigate('profile') },
      ]

  return (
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
  )
}
