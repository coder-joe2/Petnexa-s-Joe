import type { Pet, User, Vaccine } from '../types'

/**
 * Small localStorage helpers for stale-while-revalidate startup.
 * Cached data is only a display hint: Auth/Pet contexts revalidate with the
 * MongoDB API in the background and replace or clear a cache on auth errors.
 */
const USER_KEY = 'petnexa:cache:user'
const petsKey = (userId: string) => `petnexa:cache:pets:${userId}`

interface Envelope<T> {
  savedAt: number
  data: T
}

function readEnvelope<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Envelope<T>>
    if (!parsed || typeof parsed !== 'object' || !('data' in parsed)) return null
    return parsed.data as T
  } catch {
    return null
  }
}

function writeEnvelope<T>(key: string, data: T) {
  try {
    localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data } satisfies Envelope<T>))
  } catch { /* storage full or blocked: cache is optional */ }
}

function removeKey(key: string) {
  try { localStorage.removeItem(key) } catch { /* ignore */ }
}

function isUser(value: unknown): value is User {
  if (!value || typeof value !== 'object') return false
  const u = value as Partial<User>
  return typeof u.id === 'string' && typeof u.email === 'string' && typeof u.name === 'string'
}

export function readCachedUser(): User | null {
  const value = readEnvelope<unknown>(USER_KEY)
  return isUser(value) ? value : null
}

export function writeCachedUser(user: User | null) {
  if (!user) {
    removeKey(USER_KEY)
    return
  }
  writeEnvelope(USER_KEY, user)
}

export interface CachedPets {
  pets: Pet[]
  vaccines: Vaccine[]
}

export function readCachedPets(userId: string): CachedPets | null {
  const value = readEnvelope<unknown>(petsKey(userId))
  if (!value || typeof value !== 'object') return null
  const record = value as Partial<CachedPets>
  if (!Array.isArray(record.pets) || !Array.isArray(record.vaccines)) return null
  return { pets: record.pets, vaccines: record.vaccines }
}

export function writeCachedPets(userId: string, pets: Pet[], vaccines: Vaccine[]) {
  writeEnvelope<CachedPets>(petsKey(userId), { pets, vaccines })
}

export function clearCachedAccount(userId?: string) {
  writeCachedUser(null)
  if (userId) removeKey(petsKey(userId))
}
