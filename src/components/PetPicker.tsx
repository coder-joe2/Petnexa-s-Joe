import type { Pet } from '../types'
import { useAuth } from '../context/AuthContext'
import { isFarmer } from '../lib/roles'
import PetAvatar from './PetAvatar'

interface Props { pets: Pet[]; value: string; onChange: (id: string) => void; className?: string }

export default function PetPicker({ pets, value, onChange, className = 'mb-6' }: Props) {
  const { user } = useAuth()
  const farmer = isFarmer(user)
  return (
    <div className={`-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 ${className}`} role="tablist">
      {pets.map((p) => {
        const active = p.id === value
        return (
          <button
            key={p.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(p.id)}
            className={`flex shrink-0 items-center gap-2.5 rounded-2xl border py-1.5 pl-1.5 pr-4 text-sm font-semibold transition ${
              active
                ? farmer
                  ? 'border-brand-600 bg-brand-600 text-white shadow-lg shadow-brand-500/20'
                  : 'border-ink-900 bg-ink-900 text-white shadow-lg'
                : farmer
                  ? 'border-brand-100 bg-white text-ink-800 hover:border-brand-300 hover:bg-brand-50'
                  : 'border-ink-100 bg-white text-ink-800 hover:border-ink-300'
            }`}
          >
            <PetAvatar type={p.type} image={p.photo || undefined} size="sm" />
            {p.name}
          </button>
        )
      })}
    </div>
  )
}
