import { useEffect, useState } from 'react'
import { AlertTriangle, Droplet, MapPin, MessageCircle, PawPrint, Phone, Stethoscope } from 'lucide-react'
import { loadPublicPet } from '../lib/publicPets'
import { errorText } from '../lib/api'
import type { PublicPet as Pet } from '../types'

export default function PublicPet({ id }: { id: string }) {
  const [pet, setPet] = useState<Pet | null | undefined>(undefined)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setPet(undefined)
    setError('')
    loadPublicPet(id)
      .then((p) => { if (active) setPet(p) })
      .catch((e) => { if (active) { setError(errorText(e)); setPet(null) } })
    return () => { active = false }
  }, [id])

  if (pet === undefined) return <p className="p-10 text-center text-ink-500">Loading...</p>
  if (pet === null) return <p className="mx-auto max-w-md p-10 text-center text-ink-500" role="alert">{error || 'Pet not found'}</p>

  const digits = pet.ownerPhone.replace(/\D/g, '')
  const wa = digits.length === 10 ? `91${digits}` : digits
  const e = pet.emergency

  return (
    <div className="min-h-screen bg-ink-50 p-4">
      <div className="mx-auto max-w-md overflow-hidden rounded-3xl bg-white shadow-xl">
        {pet.isLost && (
          <div className="flex items-center justify-center gap-2 bg-red-600 p-3 font-bold text-white">
            <AlertTriangle className="h-5 w-5" /> I am lost! Please call my owner
          </div>
        )}
        <div className="bg-ink-900 p-8 text-center text-white">
          <PawPrint className="mx-auto mb-2 h-10 w-10 text-brand-500" />
          <h1 className="font-display text-3xl font-extrabold">{pet.name}</h1>
          <p className="text-ink-300">{pet.type}{pet.breed && ` · ${pet.breed}`}</p>
        </div>
        <div className="grid gap-3 p-5">
          <p className="text-sm text-ink-500">Owner: <b className="text-ink-900">{pet.ownerName}</b></p>
          <a className="btn-primary justify-center" href={`tel:${pet.ownerPhone}`}><Phone className="h-4 w-4" /> Call owner</a>
          <a className="btn-dark justify-center" href={`https://wa.me/${wa}`}><MessageCircle className="h-4 w-4" /> WhatsApp</a>
          {e.altPhone && <a className="btn justify-center border border-ink-100" href={`tel:${e.altPhone}`}>Alt: {e.altPhone}</a>}
          {e.address && <p className="flex gap-2 text-sm"><MapPin className="h-4 w-4 shrink-0" /> {e.address}</p>}
          {e.vetName && <p className="flex gap-2 text-sm"><Stethoscope className="h-4 w-4 shrink-0" /> {e.vetName} {e.vetPhone && `(${e.vetPhone})`}</p>}
          {e.bloodGroup && <p className="flex gap-2 text-sm"><Droplet className="h-4 w-4 shrink-0" /> Blood group: {e.bloodGroup}</p>}
          {e.medical && <p className="rounded-xl bg-ink-50 p-3 text-sm">{e.medical}</p>}
        </div>
      </div>
    </div>
  )
}
