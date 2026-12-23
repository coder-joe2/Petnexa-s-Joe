import { Router } from 'express'
import { Pet, Vaccine } from '../models.js'
import { requireAuth } from '../middleware.js'
import { toClient } from '../serialize.js'

const r = Router()
r.use(requireAuth)

// Only these fields can be changed by the client. ownerId and publicId are never accepted.
const FIELDS = ['name', 'type', 'breed', 'gender', 'birthDate', 'emergency', 'isLost']
const pick = (body = {}) => Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]))

r.get('/', async (req, res) => {
  // Lean projection: only fields the app shows, served by the ownerId+createdAt index.
  const pets = await Pet.find({ ownerId: req.userId })
    .sort({ createdAt: 1 })
    .select('name type breed gender birthDate emergency isLost publicId createdAt updatedAt')
    .lean()
  res.json(pets.map(toClient))
})

r.post('/', async (req, res) => {
  if (!req.body?.name?.trim()) return res.status(400).json({ error: 'Enter your pet\u2019s name.' })
  res.json(await Pet.create({ ...pick(req.body), ownerId: req.userId }))
})

r.patch('/:id', async (req, res) => {
  const pet = await Pet.findOneAndUpdate({ _id: req.params.id, ownerId: req.userId }, pick(req.body), { new: true })
  if (!pet) return res.status(404).json({ error: 'Pet not found.' })
  res.json(pet)
})

r.delete('/:id', async (req, res) => {
  await Pet.deleteOne({ _id: req.params.id, ownerId: req.userId })
  await Vaccine.deleteMany({ petId: req.params.id, ownerId: req.userId })
  res.json({ ok: true })
})

export default r
