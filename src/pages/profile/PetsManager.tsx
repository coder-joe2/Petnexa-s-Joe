import { useState } from 'react'
import { PawPrint, Pencil, Plus, Trash2 } from 'lucide-react'
import EmptyState from '../../components/EmptyState'
import Modal from '../../components/Modal'
import PetAvatar from '../../components/PetAvatar'
import PetForm from '../../components/PetForm'
import { usePets } from '../../context/PetContext'
import { useToast } from '../../context/ToastContext'
import type { Pet } from '../../types'
import { FARM_PET_TYPES } from '../../data'
import { petAge } from '../../lib/utils'

export default function PetsManager({ variant = 'pet' }: { variant?: 'pet' | 'farm' }) {
  const { pets, addPet, updatePet, removePet } = usePets()
  const toast = useToast()
  const [editing, setEditing] = useState<Pet | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Pet | null>(null)
  const farm = variant === 'farm'
  const types = farm ? FARM_PET_TYPES : undefined
  const itemLabel = farm ? 'farm animal' : 'pet'

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">{farm ? 'My farm animals' : 'My pets'}</h2>
        <button className="btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> {farm ? 'Add farm animal' : 'Add pet'}</button>
      </div>

      {pets.length === 0 ? (
        <EmptyState
          icon={PawPrint}
          title={farm ? 'No farm animals yet' : 'No pets yet'}
          text={farm ? 'Add your farm animals to keep their care dates and reminders in one place.' : 'Add your pet to start tracking vaccines and make an emergency tag.'}
          action={<button className="btn-primary" onClick={() => setEditing('new')}>{farm ? 'Add your first animal' : 'Add your first pet'}</button>}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {pets.map((p) => (
            <li key={p.id} className="card flex items-center gap-4 p-4">
              <PetAvatar type={p.type} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold">{p.name}</p>
                <p className="truncate text-sm text-ink-500">{[p.breed || p.type, p.gender].join(' · ')}</p>
                <p className="text-xs text-ink-500">{petAge(p.birthDate)}</p>
              </div>
              <div className="flex flex-col gap-1">
                <button className="rounded-lg p-2 text-ink-500 hover:bg-ink-50 hover:text-ink-900" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Pencil className="h-4 w-4" /></button>
                <button className="rounded-lg p-2 text-ink-500 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${p.name}`} onClick={() => setDeleting(p)}><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? (farm ? 'Add a farm animal' : 'Add a pet') : (farm ? 'Edit farm animal' : 'Edit pet')}>
        {editing !== null && (
          <PetForm
            initial={editing === 'new' ? undefined : editing}
            types={types}
            nameLabel={farm ? 'Animal name' : 'Pet name'}
            namePlaceholder={farm ? 'e.g. Lakshmi' : 'e.g. Bruno'}
            submitLabel={farm ? 'Add farm animal' : 'Add pet'}
            onCancel={() => setEditing(null)}
            onSave={async (data) => {
              if (editing === 'new') {
                const workspace = farm ? 'farmer' : 'pet_owner'
                if (await addPet({ ...data, workspace })) toast(`${data.name} added`)
              } else { if (await updatePet(editing.id, data)) toast(`${data.name} updated`) }
              setEditing(null)
            }}
          />
        )}
      </Modal>

      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title={`Delete this ${itemLabel}?`}>
        <p className="text-sm text-ink-700">This also deletes all of {deleting?.name}&rsquo;s {farm ? 'calendar' : 'vaccination'} records. This cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-ghost" onClick={() => setDeleting(null)}>Keep {itemLabel}</button>
          <button className="btn bg-red-600 text-white hover:bg-red-700" onClick={() => { if (deleting) { removePet(deleting.id); toast(`${deleting.name} deleted`) } setDeleting(null) }}>Delete {itemLabel}</button>
        </div>
      </Modal>
    </div>
  )
}
