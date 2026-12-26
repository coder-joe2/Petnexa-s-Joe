import { useRef, useState } from 'react'
import { Copy, Download, PawPrint, QrCode, Save, Search } from 'lucide-react'
import { QRCodeCanvas } from 'qrcode.react'
import PageHeader from '../components/PageHeader'
import PetPicker from '../components/PetPicker'
import EmptyState from '../components/EmptyState'
import Field from '../components/Field'
import { useAuth } from '../context/AuthContext'
import { usePets } from '../context/PetContext'
import { useToast } from '../context/ToastContext'
import type { Route } from '../hooks/useRoute'
import { publicLink } from '../lib/publicPets'
import type { EmergencyInfo, Pet } from '../types'

export default function EmergencyQR({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const { pets } = usePets()
  const [petId, setPetId] = useState(pets[0]?.id ?? '')
  const pet = pets.find((p) => p.id === petId) ?? pets[0]

  return (
    <div className="container-x py-10">
      <PageHeader icon={QrCode} title="Emergency collar QR" subtitle="Anyone who scans this tag opens your pet's page online and sees how to reach you. Update the details anytime and the same QR shows the latest." />
      {!pet ? (
        <EmptyState icon={PawPrint} title="Add a pet first" text="The tag is made for each pet. Add your first pet from the Add Pet tab." action={<button className="btn-primary" onClick={() => onNavigate('addpet')}>Add a pet</button>} />
      ) : (
        <>
          <PetPicker pets={pets} value={pet.id} onChange={setPetId} />
          <TagEditor key={pet.id} pet={pet} />
        </>
      )}
    </div>
  )
}

function TagEditor({ pet }: { pet: Pet }) {
  const { user } = useAuth()
  const { updatePet } = usePets()
  const toast = useToast()
  const wrap = useRef<HTMLDivElement>(null)
  const [form, setForm] = useState<EmergencyInfo>(
    pet.emergency ?? { altPhone: '', address: user?.city ?? '', vetName: '', vetPhone: '', bloodGroup: '', medical: '' },
  )

  const [isLost, setIsLost] = useState(pet.isLost ?? false)
  const [savingLost, setSavingLost] = useState(false)
  const link = publicLink(pet.publicId ?? '')

  const set = (k: keyof EmergencyInfo, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const toggleLost = async () => {
    if (savingLost) return
    const next = !isLost
    setIsLost(next)
    setSavingLost(true)
    const ok = await updatePet(pet.id, { isLost: next })
    setSavingLost(false)
    if (ok) toast(next ? `${pet.name} is marked as lost` : `${pet.name} is marked as found`)
    else setIsLost(!next)
  }

  const save = async () => {
    const ok = await updatePet(pet.id, { emergency: form, isLost })
    if (ok) toast('Saved online. Same QR now shows new details')
  }

  const download = () => {
    const canvas = wrap.current?.querySelector('canvas')
    if (!canvas) return
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `${pet.name}-petnexa-qr.png`
    a.click()
    toast('QR image downloaded')
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      toast('Link copied')
    } catch {
      toast('Could not copy on this browser', 'error')
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="card grid animate-fade-up gap-4 p-5 sm:p-7">
        <div>
          <h2 className="text-lg font-bold">Details on the tag</h2>
          <p className="text-sm text-ink-500">Your name and phone come from your profile. Fill in the rest.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Alternate phone"><input className="input" value={form.altPhone} onChange={(e) => set('altPhone', e.target.value)} placeholder="Family member" /></Field>
          <Field label="Blood group"><input className="input" value={form.bloodGroup} onChange={(e) => set('bloodGroup', e.target.value)} placeholder="If known" /></Field>
        </div>
        <Field label="Address / area"><input className="input" value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="Street, area, city" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Vet name"><input className="input" value={form.vetName} onChange={(e) => set('vetName', e.target.value)} /></Field>
          <Field label="Vet phone"><input className="input" value={form.vetPhone} onChange={(e) => set('vetPhone', e.target.value)} /></Field>
        </div>
        <Field label="Allergies and medical notes" hint={`${form.medical.length}/200 characters`}>
          <textarea className="input min-h-24 resize-y" maxLength={200} value={form.medical} onChange={(e) => set('medical', e.target.value)} placeholder="e.g. Allergic to chicken. On thyroid medicine." />
        </Field>
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-ink-100 bg-ink-50 p-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition ${isLost ? 'bg-red-100 text-red-600' : 'bg-white text-ink-500'}`}>
              <Search className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p id="find-my-dog-label" className="font-semibold text-ink-900">Find My Dog</p>
              <p className="mt-0.5 text-xs text-ink-500">
                {isLost
                  ? 'Lost mode is ON. The scan page shows the red lost-pet banner.'
                  : 'Turn this on if your dog is lost. The scan page will show the red banner.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isLost}
            aria-labelledby="find-my-dog-label"
            onClick={toggleLost}
            disabled={savingLost}
            className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-60 ${isLost ? 'bg-red-500' : 'bg-ink-300'}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${isLost ? 'left-6' : 'left-1'}`} />
          </button>
        </div>
        <div className="flex justify-end"><button className="btn-dark" onClick={save}><Save className="h-4 w-4" /> Save details</button></div>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="animate-fade-up rounded-3xl bg-ink-900 p-6 text-white" style={{ animationDelay: '100ms' }}>
          <div className="mx-auto mb-4 h-3 w-3 rounded-full bg-ink-700" />
          <div ref={wrap} className="mx-auto w-fit rounded-2xl bg-white p-3">
            <QRCodeCanvas value={link} size={220} level="M" includeMargin={false} fgColor="#0e2a30" />
          </div>
          <p className="mt-4 text-center font-display text-2xl font-extrabold">{pet.name}</p>
          <p className="text-center text-sm text-ink-300">Scan if found · {user?.phone}</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button className="btn-primary" onClick={download}><Download className="h-4 w-4" /> PNG</button>
            <button className="btn border border-white/20 text-white hover:bg-white/10" onClick={copy}><Copy className="h-4 w-4" /> Copy text</button>
          </div>
        </div>
        <p className="mt-4 break-all text-xs text-ink-500">{link}</p>
      </aside>
    </div>
  )
}
