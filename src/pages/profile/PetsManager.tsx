import { useState } from 'react'
import { PawPrint, Pencil, Plus, Trash2 } from 'lucide-react'
import EmptyState from '../../components/EmptyState'
import Modal from '../../components/Modal'
import PetAvatar from '../../components/PetAvatar'
import PetForm from '../../components/PetForm'
import { usePets } from '../../context/PetContext'
import { useToast } from '../../context/ToastContext'
import type { Pet } from '../../types'
import { petAge } from '../../lib/utils'

export default function PetsManager() {
  const { pets, addPet, updatePet, removePet } = usePets()
  const toast = useToast()
  const [editing, setEditing] = useState<Pet | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Pet | null>(null)

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">My pets</h2>
        <button className="btn-primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add pet</button>
      </div>

      {pets.length === 0 ? (
        <EmptyState icon={PawPrint} title="No pets yet" text="Add your pet to start tracking vaccines and make an emergency tag." action={<button className="btn-primary" onClick={() => setEditing('new')}>Add your first pet</button>} />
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

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add a pet' : 'Edit pet'}>
        {editing !== null && (
          <PetForm
            initial={editing === 'new' ? undefined : editing}
            onCancel={() => setEditing(null)}
            onSave={async (data) => {
              if (editing === 'new') { if (await addPet(data)) toast(`${data.name} added`) }
              else { if (await updatePet(editing.id, data)) toast(`${data.name} updated`) }
              setEditing(null)
            }}
          />
        )}
      </Modal>

      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title="Delete this pet?">
        <p className="text-sm text-ink-700">This also deletes all of {deleting?.name}&rsquo;s vaccination records. This cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-ghost" onClick={() => setDeleting(null)}>Keep pet</button>
          <button className="btn bg-red-600 text-white hover:bg-red-700" onClick={() => { if (deleting) { removePet(deleting.id); toast(`${deleting.name} deleted`) } setDeleting(null) }}>Delete pet</button>
        </div>
      </Modal>
    </div>
  )
}
