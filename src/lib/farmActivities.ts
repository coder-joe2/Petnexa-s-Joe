import type {
  FarmActivity,
  FarmActivityEntry,
  FarmActivityKind,
  FarmAnimalType,
  PoultryVariant,
} from '../types'

export interface FarmAnimalOption {
  key: FarmAnimalType
  label: string
  native: string
  emoji: string
  kind: FarmActivityKind
}

export const FARM_ANIMAL_OPTIONS: FarmAnimalOption[] = [
  { key: 'cow', label: 'Cow', native: 'Pasu Maadu', emoji: '🐄', kind: 'milk' },
  { key: 'bull_ox', label: 'Bull / Ox', native: 'Kaalai / Erudhu', emoji: '🐂', kind: 'livestock' },
  { key: 'buffalo', label: 'Buffalo', native: 'Erumai Maadu', emoji: '🐃', kind: 'livestock' },
  { key: 'goat', label: 'Goat', native: 'Velladu', emoji: '🐐', kind: 'livestock' },
  { key: 'sheep', label: 'Sheep', native: 'Semmari Aadu', emoji: '🐑', kind: 'livestock' },
  {
    key: 'chicken',
    label: 'Chicken / Poultry',
    native: 'Kozhi — Naattu Kozhi, Broiler, Layer',
    emoji: '🐔',
    kind: 'egg',
  },
  { key: 'duck', label: 'Duck', native: 'Vaathu', emoji: '🦆', kind: 'livestock' },
  { key: 'quail', label: 'Quail', native: 'Kaadai', emoji: '🐦', kind: 'livestock' },
  { key: 'turkey', label: 'Turkey', native: 'Vaan Kozhi', emoji: '🦃', kind: 'livestock' },
  { key: 'pig', label: 'Pig', native: 'Panri', emoji: '🐖', kind: 'livestock' },
  { key: 'rabbit', label: 'Rabbit', native: 'Muyal', emoji: '🐇', kind: 'livestock' },
]

export const POULTRY_VARIANTS: PoultryVariant[] = ['Naattu Kozhi', 'Broiler', 'Layer']

export const findAnimalOption = (key: FarmAnimalType): FarmAnimalOption =>
  FARM_ANIMAL_OPTIONS.find((animal) => animal.key === key) ?? FARM_ANIMAL_OPTIONS[0]

export const kindLabel = (kind: FarmActivityKind) =>
  kind === 'milk' ? 'Milk & revenue' : kind === 'egg' ? 'Egg & revenue' : 'Livestock log'

export const money = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0)

export const entryLitres = (entry: FarmActivityEntry) =>
  (entry.morningLitres ?? 0) + (entry.eveningLitres ?? 0)

export const entryNet = (entry: FarmActivityEntry) => entry.revenue - (entry.cost ?? 0)

export function newId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  } catch { /* fall through */ }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

const activitiesKey = (userId: string) => `vetzora:farm-activities:${userId}`
const priceKey = (userId: string, kind: 'milk' | 'egg') => `vetzora:farm-price:${userId}:${kind}`

export function readFarmActivities(userId: string): FarmActivity[] | null {
  try {
    const raw = localStorage.getItem(activitiesKey(userId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return null
    return parsed.filter((a): a is FarmActivity =>
      Boolean(a) && typeof a === 'object' && typeof (a as FarmActivity).id === 'string' && typeof (a as FarmActivity).animalType === 'string',
    ).map((a) => ({ ...a, entries: Array.isArray(a.entries) ? a.entries : [] }))
  } catch {
    return null
  }
}

export function writeFarmActivities(userId: string, activities: FarmActivity[]) {
  try {
    localStorage.setItem(activitiesKey(userId), JSON.stringify(activities))
  } catch { /* storage full or blocked: keep in memory for this session */ }
}

export function clearFarmActivityStorage(userId: string) {
  try {
    localStorage.removeItem(activitiesKey(userId))
    localStorage.removeItem(priceKey(userId, 'milk'))
    localStorage.removeItem(priceKey(userId, 'egg'))
  } catch { /* ignore */ }
}

export function readSavedPrice(userId: string | undefined, kind: 'milk' | 'egg'): string {
  if (!userId) return ''
  try { return localStorage.getItem(priceKey(userId, kind)) ?? '' } catch { return '' }
}

export function savePrice(userId: string | undefined, kind: 'milk' | 'egg', price: string) {
  if (!userId) return
  try { localStorage.setItem(priceKey(userId, kind), price) } catch { /* ignore */ }
}

const csvCell = (value: string | number | undefined | null) => {
  const text = value === undefined || value === null ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function activitiesToCsv(activities: FarmActivity[]) {
  const headers = [
    'Activity', 'Animal Type', 'Date', 'Entry Type', 'Animal Name / Variant',
    'Morning Litres', 'Evening Litres', 'Total Litres', 'Egg Count',
    'Price per Unit', 'Count', 'Revenue (INR)', 'Feed / Expense (INR)', 'Net (INR)', 'Notes',
  ]
  const rows: (string | number)[][] = [headers]
  for (const activity of activities) {
    const option = findAnimalOption(activity.animalType)
    const entries = [...activity.entries].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    for (const entry of entries) {
      const kind = option.kind
      const totalLitres = kind === 'milk' ? entryLitres(entry) : undefined
      const price = kind === 'milk' ? entry.pricePerLitre : kind === 'egg' ? entry.pricePerEgg : undefined
      rows.push([
        activity.name,
        `${option.label} (${option.native})`,
        entry.date,
        kind,
        kind === 'milk' ? (entry.animalName ?? '') : kind === 'egg' ? (entry.variant ?? '') : '',
        entry.morningLitres ?? '',
        entry.eveningLitres ?? '',
        totalLitres ?? '',
        entry.eggCount ?? '',
        price ?? '',
        entry.count ?? '',
        entry.revenue,
        entry.cost ?? '',
        entryNet(entry),
        entry.notes ?? '',
      ])
    }
  }
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function summarizeActivities(activities: FarmActivity[], today: string) {
  const month = today.slice(0, 7)
  const year = Number(today.slice(0, 4))
  const monthNumber = Number(today.slice(5, 7))
  const dayOfMonth = Number(today.slice(8, 10))
  const daysInMonth = new Date(year, monthNumber, 0).getDate()

  let todayRevenue = 0
  let todayLitres = 0
  let todayEggs = 0
  let todayEntries = 0
  let monthRevenue = 0
  let monthCost = 0
  let monthLitres = 0
  let monthEggs = 0
  let monthEntries = 0

  for (const activity of activities) {
    const kind = findAnimalOption(activity.animalType).kind
    for (const entry of activity.entries) {
      if (entry.date === today) {
        todayEntries += 1
        todayRevenue += entry.revenue
        if (kind === 'milk') todayLitres += entryLitres(entry)
        if (kind === 'egg') todayEggs += entry.eggCount ?? 0
      }
      if (entry.date.startsWith(month)) {
        monthEntries += 1
        monthRevenue += entry.revenue
        monthCost += entry.cost ?? 0
        if (kind === 'milk') monthLitres += entryLitres(entry)
        if (kind === 'egg') monthEggs += entry.eggCount ?? 0
      }
    }
  }

  const projectionFactor = dayOfMonth > 0 ? daysInMonth / dayOfMonth : 1
  const monthNet = monthRevenue - monthCost

  return {
    todayRevenue,
    todayLitres,
    todayEggs,
    todayEntries,
    monthRevenue,
    monthCost,
    monthNet,
    monthLitres,
    monthEggs,
    monthEntries,
    estimatedMonthlyRevenue: Math.round(monthRevenue * projectionFactor),
    estimatedMonthlyNet: Math.round(monthNet * projectionFactor),
  }
}
