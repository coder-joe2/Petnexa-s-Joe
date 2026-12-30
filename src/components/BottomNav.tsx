import { CalendarDays, ClipboardList, PawPrint, QrCode, User as UserIcon, Users, type LucideIcon } from 'lucide-react'
import type { Route } from '../hooks/useRoute'
import { useAuth } from '../context/AuthContext'
import { usePetsOptional } from '../context/PetContext'
import { unviewedPinnedDateCount } from '../lib/calendarPins'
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
  const petsCtx = usePetsOptional()
  const farmer = isFarmer(user)
  const calendarUnviewed = petsCtx ? unviewedPinnedDateCount(petsCtx.vaccines, petsCtx.unviewedPinIds) : 0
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
        { key: 'vaccination', label: 'Calendar', icon: CalendarDays, active: route === 'vaccination', onClick: () => onNavigate('vaccination') },
        { key: 'community', label: 'Community', icon: Users, active: route === 'community', onClick: () => onNavigate('community') },
        { key: 'emergency', label: 'Emergency QR Code', icon: QrCode, active: route === 'emergency', onClick: () => onNavigate('emergency') },
        { key: 'profile', label: 'Profile', icon: UserIcon, active: route === 'profile', onClick: () => onNavigate('profile') },
      ]

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className={`fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden ${
        farmer
          ? 'border-brand-100 bg-white/95 shadow-[0_-8px_24px_rgba(55,206,142,0.16)]'
          : 'border-ink-100 bg-white/95 shadow-[0_-8px_24px_rgba(14,42,48,0.08)]'
      }`}
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-3 py-2">
        {items.map(({ key, label, icon: Icon, active, onClick }) => {
          const showUnviewed = (key === 'vaccination' || key === 'calendar') && calendarUnviewed > 0
          return (
            <button
              key={key}
              type="button"
              data-tour={`tour-${key}`}
              onClick={onClick}
              aria-label={label}
              title={label}
              aria-current={active ? 'page' : undefined}
              className={`relative grid h-11 place-items-center rounded-xl transition active:scale-95 ${
                active
                  ? farmer
                    ? 'bg-brand-600 text-white shadow-md shadow-brand-500/25'
                    : 'bg-ink-900 text-white shadow-md'
                  : farmer
                    ? 'text-ink-500 hover:bg-brand-50 hover:text-brand-700'
                    : 'text-ink-500 hover:bg-ink-50 hover:text-ink-900'
              }`}
            >
              <Icon className="h-5 w-5" />
              {showUnviewed && (
                <span
                  data-unviewed-pins={calendarUnviewed}
                  aria-label={`${calendarUnviewed} unviewed pinned ${calendarUnviewed === 1 ? 'date' : 'dates'}`}
                  className="absolute right-1.5 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white"
                >
                  {calendarUnviewed > 9 ? '9+' : calendarUnviewed}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
