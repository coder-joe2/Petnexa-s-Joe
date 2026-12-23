import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { PawPrint } from 'lucide-react'
import type { Pet, Vaccine } from '../types'
import { api, errorText } from '../lib/api'
import { useToast } from './ToastContext'

interface PetContextValue {
  pets: Pet[]
  vaccines: Vaccine[]
  addPet: (pet: Omit<Pet, 'id'>) => Promise<Pet | null>
  /** Resolves true when the change was saved to the database. */
  updatePet: (id: string, patch: Partial<Omit<Pet, 'id'>>) => Promise<boolean>
  removePet: (id: string) => Promise<void>
  addVaccine: (v: Omit<Vaccine, 'id'>) => Promise<boolean>
  updateVaccine: (id: string, patch: Partial<Omit<Vaccine, 'id'>>) => Promise<void>
  removeVaccine: (id: string) => Promise<void>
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
export function PetProvider({ children }: { userId: string; children: ReactNode }) {
  const toast = useToast()
  const [pets, setPets] = useState<Pet[]>([])
  const [vaccines, setVaccines] = useState<Vaccine[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api<Pet[]>('/pets'), api<Vaccine[]>('/vaccines')])
      .then(([p, v]) => { setPets(p); setVaccines(v) })
      .catch((e) => toast(errorText(e), 'error'))
      .finally(() => setLoading(false))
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

  const value: PetContextValue = {
    pets,
    vaccines,

    addPet: async (pet) => {
      try {
        const created = await api<Pet>('/pets', 'POST', pet)
        setPets((ps) => [...ps, created])
        return created
      } catch (e) { fail(e); return null }
    },

    updatePet: async (id, patch) => {
      const before = pets
      setPets((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)))
      try {
        const saved = await api<Pet>(`/pets/${id}`, 'PATCH', patch)
        setPets((ps) => ps.map((p) => (p.id === id ? saved : p)))
        return true
      } catch (e) { setPets(before); fail(e); return false }
    },

    removePet: async (id) => {
      const before = { pets, vaccines }
      setPets((ps) => ps.filter((p) => p.id !== id))
      setVaccines((vs) => vs.filter((v) => v.petId !== id))
      try { await api(`/pets/${id}`, 'DELETE') }
      catch (e) { setPets(before.pets); setVaccines(before.vaccines); fail(e) }
    },

    addVaccine: async (v) => {
      try {
        const created = await api<Vaccine>('/vaccines', 'POST', v)
        setVaccines((vs) => [...vs, created])
        return true
      } catch (e) { fail(e); return false }
    },

    updateVaccine: async (id, patch) => {
      const before = vaccines
      setVaccines((vs) => vs.map((v) => (v.id === id ? { ...v, ...patch } : v)))
      try {
        const saved = await api<Vaccine>(`/vaccines/${id}`, 'PATCH', patch)
        setVaccines((vs) => vs.map((v) => (v.id === id ? saved : v)))
      } catch (e) { setVaccines(before); fail(e) }
    },

    removeVaccine: async (id) => {
      const before = vaccines
      setVaccines((vs) => vs.filter((v) => v.id !== id))
      try { await api(`/vaccines/${id}`, 'DELETE') }
      catch (e) { setVaccines(before); fail(e) }
    },
  }

  return <PetContext.Provider value={value}>{children}</PetContext.Provider>
}
