import { Router } from 'express'
import crypto from 'node:crypto'
import { Activity } from '../models.js'
import { requireAuth } from '../middleware.js'
import { toClient } from '../serialize.js'

const r = Router()
r.use(requireAuth)

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const num = (value) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.min(value, 1e9) : undefined)

function cleanEntry(raw) {
  if (!raw || typeof raw !== 'object') return null
  const entry = {
    id: text(raw.id, 64) || crypto.randomBytes(8).toString('hex'),
    date: /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : new Date().toISOString().slice(0, 10),
    createdAt: text(raw.createdAt, 40) || new Date().toISOString(),
    revenue: num(raw.revenue) ?? 0,
  }
  const time = text(raw.time, 5)
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) entry.time = time
  const animalName = text(raw.animalName, 80)
  if (animalName) entry.animalName = animalName
  const notes = text(raw.notes, 300)
  if (notes) entry.notes = notes
  const variant = text(raw.variant, 30)
  if (variant) entry.variant = variant
  for (const key of ['litres', 'morningLitres', 'eveningLitres', 'pricePerLitre', 'eggCount', 'pricePerEgg', 'count', 'cost']) {
    const value = num(raw[key])
    if (value !== undefined) entry[key] = value
  }
  return entry
}

function cleanActivity(raw) {
  if (!raw || typeof raw !== 'object') return null
  const name = text(raw.name, 80)
  const animalType = text(raw.animalType, 30)
  if (!name || !animalType) return null
  const entries = Array.isArray(raw.entries)
    ? raw.entries.slice(0, 5000).map(cleanEntry).filter(Boolean)
    : []
  return {
    id: text(raw.id, 64) || crypto.randomBytes(8).toString('hex'),
    name,
    animalType,
    entries,
    createdAt: text(raw.createdAt, 40) || new Date().toISOString(),
    updatedAt: text(raw.updatedAt, 40) || new Date().toISOString(),
  }
}

r.get('/', async (req, res) => {
  const activities = await Activity.find({ ownerId: req.userId }).sort({ createdAt: 1 }).lean()
  res.json(activities.map((a) => {
    const client = toClient(a)
    return { ...client, entries: Array.isArray(client.entries) ? client.entries : [] }
  }))
})

// The app keeps a local copy and replaces the account's list in one call.
r.put('/', async (req, res) => {
  const raw = req.body?.activities
  if (!Array.isArray(raw)) return res.status(400).json({ error: 'Activities must be a list.' })
  const activities = raw.slice(0, 200).map(cleanActivity).filter(Boolean)
  await Activity.deleteMany({ ownerId: req.userId })
  if (activities.length) {
    await Activity.insertMany(activities.map((a) => ({ ...a, ownerId: req.userId })))
  }
  res.json({ ok: true })
})

export default r
