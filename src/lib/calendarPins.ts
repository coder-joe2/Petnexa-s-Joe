import type { Vaccine } from '../types'

const UNVIEWED_PREFIX = 'vetzora:calendar-unviewed:'

const storageKey = (userId: string) => `${UNVIEWED_PREFIX}${userId}`

/** Pin IDs the user has not opened in Calendar Records yet, stored per account. */
export function loadUnviewedPinIds(userId: string): string[] {
  if (!userId) return []
  try {
    const raw = localStorage.getItem(storageKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return [...new Set(parsed.filter((id): id is string => typeof id === 'string'))]
  } catch {
    return []
  }
}

export function saveUnviewedPinIds(userId: string, ids: string[]) {
  if (!userId) return
  try {
    if (ids.length === 0) localStorage.removeItem(storageKey(userId))
    else localStorage.setItem(storageKey(userId), JSON.stringify(ids))
  } catch { /* storage blocked/full: badge still works in memory for this session */ }
}

/** Number of distinct pinned dates that have at least one unviewed entry. */
export function unviewedPinnedDateCount(records: Vaccine[], unviewedIds: Iterable<string>): number {
  const unviewed = unviewedIds instanceof Set ? unviewedIds : new Set(unviewedIds)
  const dates = new Set<string>()
  for (const record of records) {
    if (unviewed.has(record.id)) dates.add(record.dueDate)
  }
  return dates.size
}
