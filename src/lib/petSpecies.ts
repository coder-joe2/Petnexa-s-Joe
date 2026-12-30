import type { PetType } from '../types'

export interface SpeciesMeta {
  emoji: string
  tone: string
}

/** One consistent species identity (emoji + tinted tile) for every supported pet and farm type. */
export const SPECIES_META: Record<PetType, SpeciesMeta> = {
  Dog: { emoji: '🐕', tone: 'bg-brand-100 text-brand-700' },
  Cat: { emoji: '🐈', tone: 'bg-violet-100 text-violet-700' },
  Bird: { emoji: '🐦', tone: 'bg-sky-100 text-sky-700' },
  Rabbit: { emoji: '🐇', tone: 'bg-pink-100 text-pink-700' },
  Other: { emoji: '🐾', tone: 'bg-leaf-100 text-leaf-700' },
  Cow: { emoji: '🐄', tone: 'bg-emerald-100 text-emerald-700' },
  'Bull / Ox': { emoji: '🐂', tone: 'bg-amber-100 text-amber-700' },
  Buffalo: { emoji: '🐃', tone: 'bg-slate-100 text-slate-700' },
  Goat: { emoji: '🐐', tone: 'bg-lime-100 text-lime-700' },
  Sheep: { emoji: '🐑', tone: 'bg-teal-100 text-teal-700' },
  Pig: { emoji: '🐖', tone: 'bg-rose-100 text-rose-700' },
  'Chicken / Poultry': { emoji: '🐔', tone: 'bg-orange-100 text-orange-700' },
  Duck: { emoji: '🦆', tone: 'bg-cyan-100 text-cyan-700' },
  Quail: { emoji: '🐤', tone: 'bg-yellow-100 text-yellow-700' },
  Turkey: { emoji: '🦃', tone: 'bg-stone-100 text-stone-700' },
}

export const speciesMeta = (type: PetType): SpeciesMeta =>
  SPECIES_META[type] ?? { emoji: '🐾', tone: 'bg-leaf-100 text-leaf-700' }

export const speciesEmoji = (type: PetType) => speciesMeta(type).emoji
