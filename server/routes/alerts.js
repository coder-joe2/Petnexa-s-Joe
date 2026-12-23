import { Router } from 'express'
import { Alert, User } from '../models.js'
import { requireAuth } from '../middleware.js'

const r = Router()
r.use(requireAuth)

r.get('/', async (_req, res) => res.json(await Alert.find().sort({ createdAt: -1 }).limit(100)))

r.post('/', async (req, res) => {
  const { petType, breed, count, city } = req.body ?? {}
  if (!city?.trim()) return res.status(400).json({ error: 'Enter the city.' })
  const user = await User.findById(req.userId)
  res.json(await Alert.create({
    petType: petType || 'Dog', breed: (breed ?? '').trim() || 'Mixed',
    count: Math.min(20, Math.max(1, Number(count) || 1)), city: city.trim(),
    date: new Date().toISOString(), author: user.name,
  }))
})

export default r
