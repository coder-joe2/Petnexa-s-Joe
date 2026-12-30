import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { PawPrint } from 'lucide-react'
import type { Pet, Vaccine } from '../types'
import { api, errorText } from '../lib/api'
import { readCachedPets, writeCachedPets } from '../lib/cache'
import { loadUnviewedPinIds, saveUnviewedPinIds } from '../lib/calendarPins'
import { getSessionSync } from '../lib/sessionSync'
import { petWorkspace, workspaceFor } from '../lib/roles'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'

interface PetContextValue {
  pets: Pet[]
  vaccines: Vaccine[]
  addPet: (pet: Omit<Pet, 'id'>) => Promise<Pet | null>
  /** Resolves true when the change was saved to the database. */
  updatePet: (id: string, patch: Partial<Omit<Pet, 'id'>>) => Promise<boolean>
  removePet: (id: string) => Promise<void>
  addVaccine: (v: Omit<Vaccine, 'id'>) => Promise<boolean>
  updateVaccine: (id: string, patch: Partial<Omit<Vaccine, 'id'>>) => Promise<boolean>
  removeVaccine: (id: string) => Promise<void>
  /** IDs of newly pinned calendar entries that have not been opened in Calendar Records. */
  unviewedPinIds: string[]
  /** Clears the unviewed state for the given pinned entries. */
  markPinsViewed: (ids: string[]) => void
}

const PetContext = createContext<PetContextValue | null>(null)

export function usePets() {
  const ctx = useContext(PetContext)
  if (!ctx) throw new Error('usePets must be used inside PetProvider')
  return ctx
}

/** Returns null on public pages, where no pet data is loaded. */
export function usePetsOptional() {
  return useContext(PetContext)
}

/** Mount this with key={userId} so data reloads when the account changes. */
export function PetProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const toast = useToast()
  const { user } = useAuth()
  const workspace = workspaceFor(user)
  // Show cached pets and vaccines immediately; refresh them in the background.
  const [initial] = useState(() => readCachedPets(userId))
  // Keep both workspaces in memory and in cache so switching roles never loses data.
  const [allPets, setAllPets] = useState<Pet[]>(initial?.pets ?? [])
  const [allVaccines, setAllVaccines] = useState<Vaccine[]>(initial?.vaccines ?? [])
  const [loading, setLoading] = useState(initial === null)
  const [unviewedPinIds, setUnviewedPinIds] = useState<string[]>(() => loadUnviewedPinIds(userId))
  const petsRef = useRef(allPets)
  const vaccinesRef = useRef(allVaccines)
  const unviewedPinsRef = useRef(unviewedPinIds)

  const applyUnviewedPins = useCallback((next: string[]) => {
    unviewedPinsRef.current = next
    setUnviewedPinIds(next)
    saveUnviewedPinIds(userId, next)
  }, [userId])

  const markPinsViewed = useCallback((ids: string[]) => {
    if (ids.length === 0) return
    const remove = new Set(ids)
    const current = unviewedPinsRef.current
    const next = current.filter((id) => !remove.has(id))
    if (next.length !== current.length) applyUnviewedPins(next)
  }, [applyUnviewedPins])

  const apply = useCallback((nextPets: Pet[], nextVaccines: Vaccine[]) => {
    petsRef.current = nextPets
    vaccinesRef.current = nextVaccines
    setAllPets(nextPets)
    setAllVaccines(nextVaccines)
    writeCachedPets(userId, nextPets, nextVaccines)
  }, [userId])

  useEffect(() => {
    const sync = getSessionSync()
    if (!sync) {
      setLoading(false)
      return
    }
    let cancelled = false
    Promise.allSettled([sync.pets, sync.vaccines]).then(([petsResult, vaccinesResult]) => {
      if (cancelled) return
      let nextPets = petsRef.current
      let nextVaccines = vaccinesRef.current
      let changed = false
      if (petsResult.status === 'fulfilled') {
        nextPets = petsResult.value
        changed = true
      }
      if (vaccinesResult.status === 'fulfilled') {
        nextVaccines = vaccinesResult.value
        changed = true
      }
      if (changed) apply(nextPets, nextVaccines)

      const failures = [petsResult, vaccinesResult].filter((r): r is PromiseRejectedResult => r.status === 'rejected')
      if (failures.length > 0) {
        const first = failures[0].reason
        const unauthorized = typeof first === 'object' && first !== null && (first as { status?: number }).status === 401
        if (!unauthorized) {
          if (initial !== null) toast('Showing saved pet data. Could not reach the server right now.', 'error')
          else toast(errorText(first), 'error')
        }
      }
      setLoading(false)
    })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center text-center">
        <div>
          <PawPrint className="mx-auto h-10 w-10 animate-float text-brand-500" />
          <p className="mt-4 font-semibold">Loading your pets...</p>
          <p className="mt-1 text-sm text-ink-500">The first load can take a few seconds.</p>
        </div>
      </div>
    )
  }

  const fail = (e: unknown) => toast(errorText(e), 'error')

  // Only show the active workspace's profiles and their calendar records.
  const workspaceByPetId = new Map(allPets.map((pet) => [pet.id, petWorkspace(pet)]))
  const pets = allPets.filter((pet) => petWorkspace(pet) === workspace)
  const vaccines = allVaccines.filter((vaccine) => (workspaceByPetId.get(vaccine.petId) ?? 'pet_owner') === workspace)

  const value: PetContextValue = {
    pets,
    vaccines,

    addPet: async (pet) => {
      try {
        const created = await api<Pet>('/pets', 'POST', pet)
        // Merge over the submitted pet so an older API that omits `photo` from its
        // response never drops the uploaded image from React state or the cache.
        const saved = { ...pet, ...created, workspace: created.workspace ?? pet.workspace ?? workspace }
        apply([...petsRef.current, saved], vaccinesRef.current)
        return saved
      } catch (e) { fail(e); return null }
    },

    updatePet: async (id, patch) => {
      const before = petsRef.current
      const optimistic = before.map((p) => (p.id === id ? { ...p, ...patch } : p))
      apply(optimistic, vaccinesRef.current)
      try {
        const saved = await api<Pet>(`/pets/${id}`, 'PATCH', patch)
        apply(
          petsRef.current.map((p) => (p.id === id ? { ...p, ...patch, ...saved, workspace: saved.workspace ?? p.workspace } : p)),
          vaccinesRef.current,
        )
        return true
      } catch (e) {
        apply(before, vaccinesRef.current)
        fail(e)
        return false
      }
    },

    removePet: async (id) => {
      const beforePets = petsRef.current
      const beforeVaccines = vaccinesRef.current
      apply(beforePets.filter((p) => p.id !== id), beforeVaccines.filter((v) => v.petId !== id))
      const removedPinIds = new Set(beforeVaccines.filter((v) => v.petId === id).map((v) => v.id))
      if (removedPinIds.size > 0) {
        const nextUnviewed = unviewedPinsRef.current.filter((pinId) => !removedPinIds.has(pinId))
        if (nextUnviewed.length !== unviewedPinsRef.current.length) applyUnviewedPins(nextUnviewed)
      }
      try { await api(`/pets/${id}`, 'DELETE') }
      catch (e) { apply(beforePets, beforeVaccines); fail(e) }
    },

    addVaccine: async (v) => {
      try {
        const created = await api<Vaccine>('/vaccines', 'POST', v)
        apply(petsRef.current, [...vaccinesRef.current, created])
        if (!unviewedPinsRef.current.includes(created.id)) {
          applyUnviewedPins([...unviewedPinsRef.current, created.id])
        }
        return true
      } catch (e) { fail(e); return false }
    },

    updateVaccine: async (id, patch) => {
      const before = vaccinesRef.current
      apply(petsRef.current, before.map((v) => (v.id === id ? { ...v, ...patch } : v)))
      try {
        const saved = await api<Vaccine>(`/vaccines/${id}`, 'PATCH', patch)
        apply(petsRef.current, vaccinesRef.current.map((v) => (v.id === id ? saved : v)))
        return true
      } catch (e) {
        apply(petsRef.current, before)
        fail(e)
        return false
      }
    },

    removeVaccine: async (id) => {
      const before = vaccinesRef.current
      apply(petsRef.current, before.filter((v) => v.id !== id))
      if (unviewedPinsRef.current.includes(id)) {
        applyUnviewedPins(unviewedPinsRef.current.filter((pinId) => pinId !== id))
      }
      try { await api(`/vaccines/${id}`, 'DELETE') }
      catch (e) { apply(petsRef.current, before); fail(e) }
    },

    unviewedPinIds,
    markPinsViewed,
  }

  return <PetContext.Provider value={value}>{children}</PetContext.Provider>
}
