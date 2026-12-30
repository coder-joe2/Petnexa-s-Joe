import { useState } from 'react'
import { ChevronDown, Folder, FolderOpen, PawPrint, Pencil, Plus, Trash2 } from 'lucide-react'
import EmptyState from '../../components/EmptyState'
import Modal from '../../components/Modal'
import PetAvatar from '../../components/PetAvatar'
import PetForm from '../../components/PetForm'
import { usePets } from '../../context/PetContext'
import { useToast } from '../../context/ToastContext'
import type { Pet, PetType } from '../../types'
import { FARM_PET_TYPES } from '../../data'
import { speciesEmoji } from '../../lib/petSpecies'
import { petAge } from '../../lib/utils'

const FARM_FOLDER_LABELS: Record<PetType, string> = {
  Dog: 'Dogs',
  Cat: 'Cats',
  Bird: 'Birds',
  Rabbit: 'Rabbits',
  Other: 'Other',
  Cow: 'Cows',
  'Bull / Ox': 'Bulls / Oxen',
  Buffalo: 'Buffaloes',
  Goat: 'Goats',
  Sheep: 'Sheep',
  Pig: 'Pigs',
  'Chicken / Poultry': 'Chickens',
  Duck: 'Ducks',
  Quail: 'Quails',
  Turkey: 'Turkeys',
}

export default function PetsManager({ variant = 'pet' }: { variant?: 'pet' | 'farm' }) {
  const { pets, addPet, updatePet, removePet } = usePets()
  const toast = useToast()
  const [editing, setEditing] = useState<Pet | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Pet | null>(null)
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({})
  const farm = variant === 'farm'
  const types = farm ? FARM_PET_TYPES : undefined
  const itemLabel = farm ? 'farm animal' : 'pet'

  const toggleFolder = (type: string) => {
    setOpenFolders((current) => ({ ...current, [type]: !current[type] }))
  }

  const farmTypes: PetType[] = farm
    ? [...FARM_PET_TYPES, ...pets.map((p) => p.type).filter((t) => !FARM_PET_TYPES.includes(t))]
    : []
  const folders = farm
    ? farmTypes
      .map((type) => ({
        type,
        label: FARM_FOLDER_LABELS[type] ?? type,
        emoji: speciesEmoji(type),
        animals: pets.filter((p) => p.type === type),
      }))
      .filter((folder) => folder.animals.length > 0)
    : []

  const renderAnimal = (p: Pet) => (
    <li key={p.id} className="card flex items-center gap-4 p-4">
      <PetAvatar type={p.type} image={p.photo || undefined} alt={p.name} size="lg" />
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
  )

  return (
    <div className="grid gap-4">
      <div data-tour="tour-main" className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 text-lg font-bold">{farm ? 'My farm animals' : 'My pets'}</h2>
        <button className="btn-primary shrink-0" onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> {farm ? 'Add farm animal' : 'Add pet'}</button>
      </div>

      {pets.length === 0 ? (
        <EmptyState
          icon={PawPrint}
          title={farm ? 'No farm animals yet' : 'No pets yet'}
          text={farm ? 'Add your farm animals to keep their care dates and reminders in one place.' : 'Add your pet to start tracking vaccines and make an emergency tag.'}
          action={<button className="btn-primary" onClick={() => setEditing('new')}>{farm ? 'Add your first animal' : 'Add your first pet'}</button>}
        />
      ) : farm ? (
        <div className="grid gap-3">
          {folders.map((folder) => {
            const open = Boolean(openFolders[folder.type])
            const count = folder.animals.length
            return (
              <section
                key={folder.type}
                className={`animate-fade-up overflow-hidden rounded-3xl border bg-white transition ${
                  open ? 'border-brand-300 shadow-lg shadow-brand-500/10' : 'border-brand-100 shadow-sm'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleFolder(folder.type)}
                  aria-expanded={open}
                  aria-controls={`farm-folder-${folder.type.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`}
                  aria-label={`${open ? 'Close' : 'Open'} ${folder.label} folder`}
                  className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-ink-50 sm:p-4"
                >
                  <span
                    className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl leading-none ring-1 transition ${
                      open ? 'bg-brand-50 ring-brand-200' : 'bg-ink-50 ring-ink-100'
                    }`}
                    aria-hidden
                  >
                    {folder.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-bold sm:text-xl">{folder.label}</span>
                    <span className="mt-0.5 block text-xs text-ink-500">
                      {count} {count === 1 ? 'animal' : 'animals'}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-ink-50 px-2 py-1 text-xs font-semibold text-ink-500">
                    {open ? <FolderOpen className="h-4 w-4 text-brand-500" /> : <Folder className="h-4 w-4" />}
                    <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
                  </span>
                </button>
                {open && (
                  <div
                    id={`farm-folder-${folder.type.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`}
                    className="animate-slide-down border-t border-brand-100 bg-brand-50/40 p-3 sm:p-4"
                  >
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {folder.animals.map(renderAnimal)}
                    </ul>
                  </div>
                )}
              </section>
            )
          })}
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {pets.map(renderAnimal)}
        </ul>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? (farm ? 'Add a farm animal' : 'Add a pet') : (farm ? 'Edit farm animal' : 'Edit pet')}>
        {editing !== null && (
          <PetForm
            key={editing === 'new' ? 'new' : editing.id}
            initial={editing === 'new' ? undefined : editing}
            types={types}
            variant={farm ? 'farm' : 'pet'}
            nameLabel={farm ? 'Animal name' : 'Pet name'}
            namePlaceholder={farm ? 'e.g. Lakshmi' : 'e.g. Bruno'}
            submitLabel={farm ? 'Add farm animal' : 'Add pet'}
            onCancel={() => setEditing(null)}
            onSave={async (data) => {
              if (editing === 'new') {
                const workspace = farm ? 'farmer' : 'pet_owner'
                const created = await addPet({ ...data, workspace })
                if (!created) return
                if (farm) setOpenFolders((current) => ({ ...current, [data.type]: true }))
                toast(`${data.name} added`)
              } else {
                if (!(await updatePet(editing.id, data))) return
                toast(`${data.name} updated`)
              }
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
