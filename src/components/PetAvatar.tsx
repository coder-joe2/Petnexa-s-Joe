import { Bird, Cat, Dog, PawPrint, Rabbit, type LucideIcon } from 'lucide-react'
import type { PetType } from '../types'

const ICONS: Partial<Record<PetType, LucideIcon>> = { Dog, Cat, Bird, Rabbit, Other: PawPrint }
const TONES: Partial<Record<PetType, string>> = {
  Dog: 'bg-brand-100 text-brand-700',
  Cat: 'bg-violet-100 text-violet-700',
  Bird: 'bg-sky-100 text-sky-700',
  Rabbit: 'bg-pink-100 text-pink-700',
  Other: 'bg-leaf-100 text-leaf-600',
}

export default function PetAvatar({ type, size = 'md' }: { type: PetType; size?: 'sm' | 'md' | 'lg' }) {
  const Icon = ICONS[type] ?? PawPrint
  const tone = TONES[type] ?? 'bg-leaf-100 text-leaf-600'
  const box = size === 'sm' ? 'h-9 w-9 rounded-xl' : size === 'lg' ? 'h-16 w-16 rounded-2xl' : 'h-12 w-12 rounded-2xl'
  const icon = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-6 w-6'
  return (
    <span className={`grid shrink-0 place-items-center ${box} ${tone}`}>
      <Icon className={icon} />
    </span>
  )
}
