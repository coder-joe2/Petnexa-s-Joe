import { SEED_ALERTS, SEED_POSTS } from '../data'
import type { EmergencyInfo, LitterAlert, Pet, PetType, Post, PublicPet, User, Vaccine } from '../types'

/** Saved in localStorage in place of a real JWT while the app is in testing mode. */
export const TEST_TOKEN = 'vetzora:testing-mode'
const STORAGE_KEY = 'vetzora:testing-data'
const TEST_USER_ID = 'test-user'

// Extra fields kept only in the local testing store so public QR details have an update time.
type StoredPet = Pet & { ownerId: string; createdAt: string; updatedAt: string }

interface TestingStore {
  version: 1
  user: User
  pets: StoredPet[]
  vaccines: Vaccine[]
  posts: Post[]
  alerts: LitterAlert[]
  activities?: import('../types').FarmActivity[]
  passwordUpdatedAt?: string
}

class LocalApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

function randomHex(bytes: number) {
  const values = new Uint8Array(bytes)
  globalThis.crypto.getRandomValues(values)
  return Array.from(values, (b) => b.toString(16).padStart(2, '0')).join('')
}

function isoInDays(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}

function createSeedStore(): TestingStore {
  const now = new Date().toISOString()
  const petId = '64b7a1c2e4f5a6b7c8d9e0f1'
  return {
    version: 1,
    user: {
      id: TEST_USER_ID,
      name: 'Testing User',
      email: 'testing@vetzora.local',
      phone: '9876543210',
      city: 'Salem',
      savedAlerts: [],
      role: 'pet_owner',
      accountType: 'pet_owner',
      onboardingCompleted: true,
      createdAt: now,
    },
    pets: [
      {
        id: petId,
        ownerId: TEST_USER_ID,
        name: 'Bruno',
        type: 'Dog',
        breed: 'Labrador',
        gender: 'Male',
        birthDate: isoInDays(-900),
        emergency: {
          altPhone: '',
          address: 'Fairlands, Salem',
          vetName: 'Dr. Meera',
          vetPhone: '9876500011',
          bloodGroup: 'DEA 1+',
          medical: 'No known allergies.',
        },
        isLost: false,
        publicId: 'a1b2c3d4e5f6',
        createdAt: now,
        updatedAt: now,
      },
    ],
    vaccines: [
      { id: 'demo-vaccine-rabies', petId, name: 'Rabies', dueDate: isoInDays(300), givenDate: isoInDays(-30) },
      { id: 'demo-vaccine-dhpp', petId, name: 'DHPP (Distemper, Parvo)', dueDate: isoInDays(10) },
    ],
    posts: clone(SEED_POSTS),
    alerts: clone(SEED_ALERTS),
  }
}

function loadStore(): TestingStore | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<TestingStore>
    if (
      parsed.version !== 1 ||
      !parsed.user ||
      !Array.isArray(parsed.pets) ||
      !Array.isArray(parsed.vaccines) ||
      !Array.isArray(parsed.posts) ||
      !Array.isArray(parsed.alerts)
    ) {
      return null
    }
    return parsed as TestingStore
  } catch {
    return null
  }
}

function saveStore(store: TestingStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    throw new LocalApiError(500, 'Testing data could not be saved in this browser. Check that local storage is allowed.')
  }
}

function getStore(): TestingStore {
  const existing = loadStore()
  if (existing) return existing
  const seeded = createSeedStore()
  saveStore(seeded)
  return seeded
}

function getPetFields(payload: Record<string, unknown>) {
  const fields = ['name', 'type', 'breed', 'gender', 'birthDate', 'photo', 'emergency', 'isLost'] as const
  const patch: Record<string, unknown> = {}
  for (const key of fields) {
    if (payload[key] !== undefined) patch[key] = clone(payload[key])
  }
  return patch
}

function publicPet(store: TestingStore, pet: StoredPet): PublicPet {
  return {
    name: pet.name,
    type: pet.type,
    breed: pet.breed,
    isLost: Boolean(pet.isLost),
    emergency: pet.emergency ?? { altPhone: '', address: '', vetName: '', vetPhone: '', bloodGroup: '', medical: '' },
    ownerName: store.user.name,
    ownerPhone: store.user.phone ?? '',
    updatedAt: new Date(pet.updatedAt).getTime() || Date.now(),
  }
}

/**
 * Handles every API request made while testing mode is active.
 * Data is read from and written to localStorage, so nothing reaches MongoDB.
 */
export function localApiRequest<T>(path: string, method = 'GET', body?: unknown): T {
  const cleanPath = path.split('?')[0].replace(/^\/+|\/+$/g, '')
  const parts = cleanPath ? cleanPath.split('/').map((p) => decodeURIComponent(p)) : []
  const verb = method.toUpperCase()
  const payload = asRecord(body)
  const now = () => new Date().toISOString()

  // auth
  if (parts[0] === 'auth') {
    if (parts[1] === 'me' && verb === 'GET') {
      return clone(getStore().user) as T
    }
    if (parts[1] === 'profile' && verb === 'PATCH') {
      const store = getStore()
      const user = store.user as unknown as Record<string, unknown>
      for (const key of ['name', 'phone', 'city', 'avatar', 'savedAlerts'] as const) {
        if (payload[key] !== undefined) user[key] = clone(payload[key])
      }
      if (typeof payload.onboardingCompleted === 'boolean') {
        store.user.onboardingCompleted = payload.onboardingCompleted
      }
      const rawMode = payload.accountType ?? payload.role
      if (rawMode !== undefined) {
        if (rawMode !== 'pet_owner' && rawMode !== 'farmer') {
          throw new LocalApiError(400, 'Choose Pet Owner or Farmer to continue.')
        }
        store.user.accountType = rawMode
        if (store.user.role !== 'admin' && store.user.role !== 'owner') store.user.role = rawMode
      }
      saveStore(store)
      return clone(store.user) as T
    }
    if (parts[1] === 'change-password' && verb === 'POST') {
      const next = typeof payload.next === 'string' ? payload.next : ''
      if (next.length < 6) throw new LocalApiError(400, 'New password must be at least 6 characters.')
      const store = getStore()
      store.passwordUpdatedAt = now()
      saveStore(store)
      return { ok: true } as T
    }
    if (parts[1] === 'account' && verb === 'DELETE') {
      try { localStorage.removeItem(STORAGE_KEY) } catch { /* storage blocked */ }
      return { ok: true } as T
    }
  }

  // pets
  if (parts[0] === 'pets') {
    if (parts.length === 1 && verb === 'GET') {
      const pets = [...getStore().pets].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      return clone(pets) as T
    }
    if (parts.length === 1 && verb === 'POST') {
      const store = getStore()
      const name = typeof payload.name === 'string' ? payload.name.trim() : ''
      if (!name) throw new LocalApiError(400, 'Enter your pet\u2019s name.')
      const timestamp = now()
      const fields = getPetFields(payload)
      const pet: StoredPet = {
        ...(fields as unknown as Partial<StoredPet>),
        id: randomHex(12),
        ownerId: store.user.id,
        name,
        type: (fields.type as PetType | undefined) ?? 'Dog',
        breed: (fields.breed as string | undefined) ?? '',
        gender: (fields.gender as Pet['gender'] | undefined) ?? 'Male',
        birthDate: (fields.birthDate as string | undefined) ?? '',
        emergency: fields.emergency as EmergencyInfo | undefined,
        isLost: fields.isLost === true,
        workspace: payload.workspace === 'farmer' || payload.workspace === 'pet_owner' ? payload.workspace : 'pet_owner',
        publicId: randomHex(6),
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      store.pets.push(pet)
      saveStore(store)
      return clone(pet) as T
    }
    if (parts.length === 2 && (verb === 'PATCH' || verb === 'PUT')) {
      const store = getStore()
      const pet = store.pets.find((p) => p.id === parts[1])
      if (!pet) throw new LocalApiError(404, 'Pet not found.')
      Object.assign(pet, getPetFields(payload), { updatedAt: now() })
      saveStore(store)
      return clone(pet) as T
    }
    if (parts.length === 2 && verb === 'DELETE') {
      const store = getStore()
      store.pets = store.pets.filter((p) => p.id !== parts[1])
      store.vaccines = store.vaccines.filter((v) => v.petId !== parts[1])
      saveStore(store)
      return { ok: true } as T
    }
  }

  // vaccines
  if (parts[0] === 'vaccines') {
    if (parts.length === 1 && verb === 'GET') {
      return clone(getStore().vaccines) as T
    }
    if (parts.length === 1 && verb === 'POST') {
      const store = getStore()
      const name = typeof payload.name === 'string' ? payload.name.trim() : ''
      const dueDate = typeof payload.dueDate === 'string' ? payload.dueDate : ''
      if (!name || !dueDate) throw new LocalApiError(400, 'Enter the vaccine name and date.')
      const petId = typeof payload.petId === 'string' ? payload.petId : ''
      if (!store.pets.some((p) => p.id === petId)) throw new LocalApiError(404, 'Pet not found.')
      const vaccine: Vaccine = { id: randomHex(12), petId, name, dueDate }
      if (typeof payload.givenDate === 'string' && payload.givenDate) vaccine.givenDate = payload.givenDate
      if (typeof payload.emoji === 'string' && payload.emoji.trim()) vaccine.emoji = payload.emoji.trim()
      if (typeof payload.reminder === 'boolean') vaccine.reminder = payload.reminder
      if (typeof payload.reminderTime === 'string' && payload.reminderTime) vaccine.reminderTime = payload.reminderTime
      store.vaccines.push(vaccine)
      saveStore(store)
      return clone(vaccine) as T
    }
    if (parts.length === 2 && verb === 'PATCH') {
      const store = getStore()
      const vaccine = store.vaccines.find((v) => v.id === parts[1])
      if (!vaccine) throw new LocalApiError(404, 'Vaccine not found.')
      for (const key of ['name', 'dueDate', 'givenDate', 'emoji', 'reminder', 'reminderTime'] as const) {
        if (payload[key] !== undefined) (vaccine as unknown as Record<string, unknown>)[key] = payload[key]
      }
      saveStore(store)
      return clone(vaccine) as T
    }
    if (parts.length === 2 && verb === 'DELETE') {
      const store = getStore()
      store.vaccines = store.vaccines.filter((v) => v.id !== parts[1])
      saveStore(store)
      return { ok: true } as T
    }
  }

  // community posts
  if (parts[0] === 'posts') {
    if (parts.length === 1 && verb === 'GET') {
      const posts = [...getStore().posts]
        .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
        .slice(0, 100)
      return clone(posts) as T
    }
    if (parts.length === 1 && verb === 'POST') {
      const store = getStore()
      const text = (typeof payload.text === 'string' ? payload.text : '').trim().slice(0, 400)
      if (!text) throw new LocalApiError(400, 'Write something first.')
      const post: Post = {
        id: randomHex(12),
        authorId: store.user.id,
        author: store.user.name,
        authorRole: store.user.accountType === 'farmer' || store.user.role === 'farmer' ? 'farmer' : 'pet_owner',
        text,
        tag: typeof payload.tag === 'string' && payload.tag ? payload.tag : 'Question',
        time: now(),
        likedBy: [],
        comments: [],
      }
      store.posts.unshift(post)
      saveStore(store)
      return clone(post) as T
    }
    if (parts.length === 3 && parts[2] === 'like' && verb === 'POST') {
      const store = getStore()
      const post = store.posts.find((p) => p.id === parts[1])
      if (!post) throw new LocalApiError(404, 'Post not found.')
      const index = post.likedBy.indexOf(store.user.id)
      if (index >= 0) post.likedBy.splice(index, 1)
      else post.likedBy.push(store.user.id)
      saveStore(store)
      return clone(post) as T
    }
    if (parts.length === 3 && parts[2] === 'comments' && verb === 'POST') {
      const store = getStore()
      const text = (typeof payload.text === 'string' ? payload.text : '').trim().slice(0, 300)
      if (!text) throw new LocalApiError(400, 'Write a comment first.')
      const post = store.posts.find((p) => p.id === parts[1])
      if (!post) throw new LocalApiError(404, 'Post not found.')
      post.comments.push({ id: randomHex(8), author: store.user.name, text })
      saveStore(store)
      return clone(post) as T
    }
  }

  // newborn litter alerts
  if (parts[0] === 'alerts') {
    if (parts.length === 1 && verb === 'GET') {
      const alerts = [...getStore().alerts]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 100)
      return clone(alerts) as T
    }
    if (parts.length === 1 && verb === 'POST') {
      const store = getStore()
      const city = typeof payload.city === 'string' ? payload.city.trim() : ''
      if (!city) throw new LocalApiError(400, 'Enter the city.')
      const alert: LitterAlert = {
        id: randomHex(12),
        petType: (typeof payload.petType === 'string' && payload.petType ? payload.petType : 'Dog') as PetType,
        breed: (typeof payload.breed === 'string' ? payload.breed.trim() : '') || 'Mixed',
        count: Math.min(20, Math.max(1, Number(payload.count) || 1)),
        city,
        date: now(),
        author: store.user.name,
      }
      store.alerts.unshift(alert)
      saveStore(store)
      return clone(alert) as T
    }
  }

  // farm activities
  if (parts[0] === 'activities') {
    if (parts.length === 1 && verb === 'GET') {
      return clone(getStore().activities ?? []) as T
    }
    if (parts.length === 1 && verb === 'PUT') {
      const store = getStore()
      const activities = Array.isArray(payload.activities) ? clone(payload.activities) : []
      store.activities = activities as import('../types').FarmActivity[]
      saveStore(store)
      return { ok: true } as T
    }
  }

  // public QR page (no login needed; still reads the local testing store while testing mode is on)
  if (parts[0] === 'public' && parts[1] === 'pet' && parts[2] && verb === 'GET') {
    const store = getStore()
    const pet = store.pets.find((p) => p.publicId === parts[2])
    if (!pet) throw new LocalApiError(404, 'Pet not found')
    return clone(publicPet(store, pet)) as T
  }

  // AI calls still go to the real server and need a real account.
  if (parts[0] === 'ai') {
    throw new LocalApiError(403, 'AI features need a real account, so they are not available in testing mode.')
  }

  throw new LocalApiError(404, 'This feature is not available in testing mode.')
}
