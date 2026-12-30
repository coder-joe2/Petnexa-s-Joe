import type { Pet, PetType, Vaccine, VaccineRule } from '../types'
import { todayISO } from './utils'

/**
 * The schedule comes from the CSV uploaded to the database (see Admin > Schedule).
 * The list below is only used for dogs and cats that have no uploaded rows.
 *
 * General starting schedule for dogs and cats (core list follows WSAVA 2024; booster gaps may differ by vet).
 * It is only a suggestion: the app always asks the owner to confirm with a vet.
 */
interface Plan {
  name: string
  match: string // used to find the same vaccine in saved records
  weeks: number[] // age (in weeks) for the early doses
  repeatMonths: number // gap between boosters after the early doses, 0 = no booster
  notes?: string
  adultDoses?: number // doses needed when starting late
  optional?: boolean
}

const PLANS: Partial<Record<PetType, Plan[]>> = {
  Dog: [
    { name: 'DHPP (Distemper, Parvo)', match: 'dhpp', weeks: [6, 9, 12, 16, 26], repeatMonths: 36 },
    { name: 'Rabies', match: 'rabies', weeks: [12], repeatMonths: 12 },
    { name: 'Leptospirosis', match: 'lepto', weeks: [8, 12], repeatMonths: 12, adultDoses: 2 },
  ],
  Cat: [
    { name: 'FVRCP (Feline triple)', match: 'fvrcp', weeks: [8, 12, 16, 26], repeatMonths: 36 },
    { name: 'Rabies', match: 'rabies', weeks: [12], repeatMonths: 12 },
    { name: 'FeLV', match: 'felv', weeks: [8, 12], repeatMonths: 12, adultDoses: 2, optional: true },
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
const toISO = (time: number) => new Date(time).toISOString().slice(0, 10)
const addWeeks = (iso: string, weeks: number) => toISO(parse(iso) + weeks * 7 * DAY)
const addMonths = (iso: string, months: number) => {
  const [y, m, d] = iso.split('-').map(Number)
  // 31 Jan + 1 month stays in February instead of jumping to March.
  const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate()
  return toISO(Date.UTC(y, m - 1 + months, Math.min(d, lastDay)))
}
const later = (a: string, b: string) => (a > b ? a : b)

const clean = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ')
/** "DHPP (Distemper)" also matches a record typed as just "DHPP". */
const matchKey = (vaccine: string) => clean(vaccine.replace(/\(.*?\)/g, '')) || clean(vaccine)

/** Turns the uploaded rows for this pet into one plan per vaccine. Breed rows replace "All" rows. */
function plansFor(pet: Pet, rules: VaccineRule[]): Plan[] {
  const breed = clean(pet.breed)
  const groups = new Map<string, VaccineRule[]>()
  for (const rule of rules) {
    if (rule.petType !== pet.type || (rule.breed && clean(rule.breed) !== breed)) continue
    const key = clean(rule.vaccine)
    groups.set(key, [...(groups.get(key) ?? []), rule])
  }
  if (groups.size === 0) return PLANS[pet.type] ?? []

  return [...groups.values()].map((rows) => {
    const specific = rows.filter((r) => r.breed)
    const use = (specific.length ? specific : rows).sort((a, b) => a.ageWeeks - b.ageWeeks)
    const notes = use.map((r) => r.notes).filter(Boolean)[0] ?? ''
    return {
      name: use[0].vaccine,
      match: matchKey(use[0].vaccine),
      weeks: use.map((r) => r.ageWeeks),
      repeatMonths: use[use.length - 1].repeatMonths,
      notes,
      optional: /optional/i.test(notes),
    }
  })
}

/** Vaccine names and starting age for a pet type and breed. Needs no date of birth. */
export const vaccinePreview = (type: PetType, breed: string, rules: VaccineRule[]) =>
  plansFor({ type, breed } as Pet, rules).map((p) => ({ name: p.name, weeks: p.weeks[0], optional: !!p.optional }))

export const hasSchedule = (pet: Pet, rules: VaccineRule[]) => plansFor(pet, rules).length > 0

export interface Suggestion {
  name: string
  dueDate: string
  optional: boolean
  notes: string
  /** true when a pending record for this vaccine is already saved */
  tracked: boolean
  reason: string
}

const repeatText = (months: number) => {
  if (months % 12 === 0) return months === 12 ? 'year' : `${months / 12} years`
  return months === 1 ? 'month' : `${months} months`
}

export function suggestVaccines(pet: Pet, records: Vaccine[], rules: VaccineRule[] = []): Suggestion[] {
  const today = todayISO()
  const dob = pet.birthDate

  return plansFor(pet, rules).flatMap((plan): Suggestion[] => {
    const same = records.filter((r) => clean(r.name).includes(plan.match))
    const base = { name: plan.name, optional: !!plan.optional, notes: plan.notes ?? '' }

    const pending = same.filter((r) => !r.givenDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
    if (pending) return [{ ...base, dueDate: pending.dueDate, tracked: true, reason: 'Already added' }]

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

    if (!plan.repeatMonths) return []
    return [{ ...base, dueDate: addMonths(last, plan.repeatMonths), tracked: false, reason: `Booster every ${repeatText(plan.repeatMonths)}` }]
  })
}
