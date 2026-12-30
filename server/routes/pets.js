import { Router } from 'express'
import { Pet, Vaccine } from '../models.js'
import { requireAuth } from '../middleware.js'
import { toClient } from '../serialize.js'

const r = Router()
r.use(requireAuth)

// Only these fields can be changed by the client. ownerId and publicId are never accepted.
const FIELDS = ['name', 'type', 'breed', 'gender', 'birthDate', 'photo', 'emergency', 'isLost']
const pick = (body = {}) => Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]))

// Farm animal types keep older records (created before workspaces existed) in the farmer workspace.
const FARM_TYPES = new Set(['Cow', 'Bull / Ox', 'Buffalo', 'Goat', 'Sheep', 'Pig', 'Chicken / Poultry', 'Duck', 'Quail', 'Turkey'])
const workspaceFrom = (value, type) => (
  value === 'farmer' || value === 'pet_owner' ? value : FARM_TYPES.has(type) ? 'farmer' : 'pet_owner'
)

r.get('/', async (req, res) => {
  // Lean projection: only fields the app shows, served by the ownerId+createdAt index.
  const pets = await Pet.find({ ownerId: req.userId })
    .sort({ createdAt: 1 })
    .select('name type breed gender birthDate photo emergency isLost workspace publicId createdAt updatedAt')
    .lean()
  res.json(pets.map((p) => {
    const client = toClient(p)
    return { ...client, workspace: workspaceFrom(client.workspace, client.type) }
  }))
})

r.post('/', async (req, res) => {
  if (!req.body?.name?.trim()) return res.status(400).json({ error: 'Enter your pet\u2019s name.' })
  const data = pick(req.body)
  const created = await Pet.create({
    ...data,
    workspace: workspaceFrom(req.body.workspace, data.type),
    ownerId: req.userId,
  })
  res.json({ ...created.toJSON(), workspace: workspaceFrom(created.workspace, created.type) })
})

const updatePet = async (req, res) => {
  const pet = await Pet.findOneAndUpdate({ _id: req.params.id, ownerId: req.userId }, pick(req.body), { new: true })
  if (!pet) return res.status(404).json({ error: 'Pet not found.' })
  res.json({ ...pet.toJSON(), workspace: workspaceFrom(pet.workspace, pet.type) })
}

r.patch('/:id', updatePet)
r.put('/:id', updatePet)

r.delete('/:id', async (req, res) => {
  await Pet.deleteOne({ _id: req.params.id, ownerId: req.userId })
  await Vaccine.deleteMany({ petId: req.params.id, ownerId: req.userId })
  res.json({ ok: true })
})

export default r
