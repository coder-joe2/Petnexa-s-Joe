import { Router } from 'express'
import { Pet, Vaccine } from '../models.js'
import { requireAuth } from '../middleware.js'
import { toClient } from '../serialize.js'

const r = Router()
r.use(requireAuth)

r.get('/', async (req, res) => {
  const vaccines = await Vaccine.find({ ownerId: req.userId })
    .select('petId name dueDate givenDate createdAt updatedAt')
    .lean()
  res.json(vaccines.map(toClient))
})

r.post('/', async (req, res) => {
  const { petId, name, dueDate, givenDate } = req.body ?? {}
  if (!name?.trim() || !dueDate) return res.status(400).json({ error: 'Enter the vaccine name and date.' })
  if (!(await Pet.exists({ _id: petId, ownerId: req.userId }))) return res.status(404).json({ error: 'Pet not found.' })
  res.json(await Vaccine.create({ ownerId: req.userId, petId, name: name.trim(), dueDate, givenDate: givenDate || undefined }))
})

r.patch('/:id', async (req, res) => {
  const patch = {}
  for (const k of ['name', 'dueDate', 'givenDate']) if (req.body?.[k] !== undefined) patch[k] = req.body[k]
  const v = await Vaccine.findOneAndUpdate({ _id: req.params.id, ownerId: req.userId }, patch, { new: true })
  if (!v) return res.status(404).json({ error: 'Vaccine not found.' })
  res.json(v)
})

r.delete('/:id', async (req, res) => {
  await Vaccine.deleteOne({ _id: req.params.id, ownerId: req.userId })
  res.json({ ok: true })
})

export default r
