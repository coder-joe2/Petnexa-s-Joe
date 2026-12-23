import type { Pet, PetType, Vaccine } from '../types'
import { todayISO } from './utils'

/**
 * General starting schedule for dogs and cats (core list follows WSAVA 2024; booster gaps may differ by vet).
 * It is only a suggestion: the app always asks the owner to confirm with a vet.
 */
interface Plan {
  name: string
  match: string // used to find the same vaccine in saved records
  weeks: number[] // age (in weeks) for the early doses
  repeatWeeks: number // gap between boosters after the early doses
  adultDoses?: number // doses needed when starting late
  optional?: boolean
}

const PLANS: Partial<Record<PetType, Plan[]>> = {
  Dog: [
    { name: 'DHPP (Distemper, Parvo)', match: 'dhpp', weeks: [6, 9, 12, 16, 26], repeatWeeks: 156 },
    { name: 'Rabies', match: 'rabies', weeks: [12], repeatWeeks: 52 },
    { name: 'Leptospirosis', match: 'lepto', weeks: [8, 12], repeatWeeks: 52, adultDoses: 2 },
  ],
  Cat: [
    { name: 'FVRCP (Feline triple)', match: 'fvrcp', weeks: [8, 12, 16, 26], repeatWeeks: 156 },
    { name: 'Rabies', match: 'rabies', weeks: [12], repeatWeeks: 52 },
    { name: 'FeLV', match: 'felv', weeks: [8, 12], repeatWeeks: 52, adultDoses: 2, optional: true },
  ],
}

const BREED_TIPS: [string, string][] = [
  ['labrador', 'Labradors gain weight easily. Keep food portions measured.'],
  ['german shepherd', 'German Shepherds are prone to hip problems. Ask your vet about joint checks.'],
  ['golden', 'Golden Retrievers need regular ear cleaning and brushing.'],
  ['pug', 'Pugs overheat quickly. Avoid visits in the afternoon sun.'],
  ['rottweiler', 'Rottweilers need joint care and weight control.'],
  ['beagle', 'Beagles overeat and get ear infections. Check ears weekly.'],
  ['indie', 'Indian dogs are hardy, but they need the same core vaccines.'],
  ['persian', 'Persians need daily brushing and eye cleaning.'],
  ['siamese', 'Siamese cats benefit from regular dental checks.'],
]

export const breedTip = (breed: string) => BREED_TIPS.find(([k]) => breed.toLowerCase().includes(k))?.[1]

const DAY = 86_400_000
const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}
const addWeeks = (iso: string, weeks: number) => new Date(parse(iso) + weeks * 7 * DAY).toISOString().slice(0, 10)
const later = (a: string, b: string) => (a > b ? a : b)

export interface Suggestion {
  name: string
  dueDate: string
  optional: boolean
  /** true when a pending record for this vaccine is already saved */
  tracked: boolean
  reason: string
}

export function suggestVaccines(pet: Pet, records: Vaccine[]): Suggestion[] {
  const today = todayISO()
  const dob = pet.birthDate

  return (PLANS[pet.type] ?? []).flatMap((plan): Suggestion[] => {
    const same = records.filter((r) => r.name.toLowerCase().includes(plan.match))
    const base = { name: plan.name, optional: !!plan.optional }

    const pending = same.filter((r) => !r.givenDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
    if (pending) return [{ ...base, dueDate: pending.dueDate, tracked: true, reason: 'Already in your tracker' }]

    const given = same.map((r) => r.givenDate).filter((d): d is string => !!d).sort()
    const last = given[given.length - 1]

    if (!last) {
      if (!dob) return []
      const first = addWeeks(dob, plan.weeks[0])
      const reason = first >= today ? `First dose at ${plan.weeks[0]} weeks` : 'No record yet. Ask your vet about past shots'
      return [{ ...base, dueDate: later(first, today), tracked: false, reason }]
    }

    if (dob) {
      const ageAtLast = Math.floor((parse(last) - parse(dob)) / (7 * DAY))
      const next = plan.weeks.find((w) => w >= ageAtLast + 2)
      if (next !== undefined) {
        return [{ ...base, dueDate: later(addWeeks(dob, next), addWeeks(last, 2)), tracked: false, reason: `Next dose at about ${next} weeks` }]
      }
    }

    if (given.length < (plan.adultDoses ?? 1)) {
      return [{ ...base, dueDate: addWeeks(last, 3), tracked: false, reason: 'Second dose' }]
    }

    const years = Math.round(plan.repeatWeeks / 52)
    return [{ ...base, dueDate: addWeeks(last, plan.repeatWeeks), tracked: false, reason: `Booster every ${years === 1 ? 'year' : `${years} years`}` }]
  })
}
