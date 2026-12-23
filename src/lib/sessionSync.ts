import { api, getToken } from './api'
import type { Pet, User, Vaccine } from '../types'

/**
 * Starts the initial authenticated requests in parallel instead of waiting for
 * /auth/me before asking for /pets and /vaccines. AuthContext consumes `user`
 * and PetContext consumes `pets`/`vaccines` from the same cached promises.
 */
export interface SessionSync {
  token: string
  user: Promise<User>
  pets: Promise<Pet[]>
  vaccines: Promise<Vaccine[]>
}

let active: SessionSync | null = null

function ignore<T>(promise: Promise<T>): Promise<T> {
  // Consumers can attach later; avoid unhandled rejection warnings in the meantime.
  promise.catch(() => {})
  return promise
}

export function startSessionSync(): SessionSync | null {
  const token = getToken()
  if (!token) return null
  if (active && active.token === token) return active
  active = {
    token,
    user: ignore(api<User>('/auth/me')),
    pets: ignore(api<Pet[]>('/pets')),
    vaccines: ignore(api<Vaccine[]>('/vaccines')),
  }
  return active
}

/** Called right after login/signup so only pets/vaccines still need fetching. */
export function seedSession(token: string, user: User): SessionSync {
  active = {
    token,
    user: Promise.resolve(user),
    pets: ignore(api<Pet[]>('/pets')),
    vaccines: ignore(api<Vaccine[]>('/vaccines')),
  }
  return active
}

export function getSessionSync(): SessionSync | null {
  const token = getToken()
  if (!token) {
    active = null
    return null
  }
  if (active?.token === token) return active
  return startSessionSync()
}

export function resetSessionSync() {
  active = null
}
