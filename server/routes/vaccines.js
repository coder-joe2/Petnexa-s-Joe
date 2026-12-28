import { Router } from 'express'
import { Pet, Vaccine } from '../models.js'
import { requireAuth } from '../middleware.js'
import { toClient } from '../serialize.js'

const r = Router()
r.use(requireAuth)

r.get('/', async (req, res) => {
  const vaccines = await Vaccine.find({ ownerId: req.userId })
    .select('petId name dueDate givenDate emoji reminder reminderTime createdAt updatedAt')
    .lean()
  res.json(vaccines.map(toClient))
})

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

const cleanEntry = (body) => {
  const emoji = typeof body.emoji === 'string' ? body.emoji.trim().slice(0, 16) : ''
  const reminder = typeof body.reminder === 'boolean' ? body.reminder : undefined
  const reminderTime = typeof body.reminderTime === 'string' && TIME_RE.test(body.reminderTime)
    ? body.reminderTime
    : ''
  return { emoji, reminder, reminderTime }
}

r.post('/', async (req, res) => {
  const { petId, name, dueDate, givenDate } = req.body ?? {}
  if (!name?.trim() || !dueDate) return res.status(400).json({ error: 'Enter the entry name and date.' })
  if (!(await Pet.exists({ _id: petId, ownerId: req.userId }))) return res.status(404).json({ error: 'Pet not found.' })
  const entry = cleanEntry(req.body ?? {})
  res.json(await Vaccine.create({
    ownerId: req.userId,
    petId,
    name: name.trim(),
    dueDate,
    givenDate: givenDate || undefined,
    emoji: entry.emoji || undefined,
    reminder: entry.reminder ?? true,
    reminderTime: entry.reminderTime || undefined,
  }))
})

r.patch('/:id', async (req, res) => {
  const patch = {}
  for (const k of ['name', 'dueDate', 'givenDate']) if (req.body?.[k] !== undefined) patch[k] = req.body[k]
  if (req.body?.emoji !== undefined) patch.emoji = typeof req.body.emoji === 'string' ? req.body.emoji.trim().slice(0, 16) : ''
  if (req.body?.reminder !== undefined) patch.reminder = Boolean(req.body.reminder)
  if (req.body?.reminderTime !== undefined) {
    patch.reminderTime = typeof req.body.reminderTime === 'string' && TIME_RE.test(req.body.reminderTime)
      ? req.body.reminderTime
      : ''
  }
  const v = await Vaccine.findOneAndUpdate({ _id: req.params.id, ownerId: req.userId }, patch, { new: true })
  if (!v) return res.status(404).json({ error: 'Vaccine not found.' })
  res.json(v)
})

r.delete('/:id', async (req, res) => {
  await Vaccine.deleteOne({ _id: req.params.id, ownerId: req.userId })
  res.json({ ok: true })
})

export default r
