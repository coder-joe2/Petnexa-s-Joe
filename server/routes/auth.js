import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { User, Pet, Vaccine } from '../models.js'
import { requireAuth, signToken } from '../middleware.js'

const r = Router()

r.post('/signup', async (req, res) => {
  const { name, email, phone, city, password, petName, petType } = req.body ?? {}
  if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
    return res.status(400).json({ error: 'Fill all fields. Password needs at least 6 characters.' })
  }
  const mail = email.trim().toLowerCase()
  if (await User.findOne({ email: mail })) {
    return res.status(409).json({ error: 'An account with this email already exists. Log in instead.' })
  }
  const user = await User.create({
    name: name.trim(), email: mail, phone: (phone ?? '').trim(), city: (city ?? '').trim(),
    passwordHash: await bcrypt.hash(password, 10),
  })
  if (petName?.trim()) {
    await Pet.create({ ownerId: user.id, name: petName.trim(), type: petType || 'Dog', breed: '', gender: 'Male', birthDate: '' })
  }
  res.json({ token: signToken(user.id), user })
})

r.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {}
  const user = await User.findOne({ email: (email ?? '').trim().toLowerCase() })
  if (!user) return res.status(404).json({ error: 'No account found with this email. Create one to get started.' })
  if (!(await bcrypt.compare(password ?? '', user.passwordHash))) {
    return res.status(401).json({ error: 'Incorrect password. Try again.' })
  }
  res.json({ token: signToken(user.id), user })
})

r.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId)
  if (!user) return res.status(401).json({ error: 'Please log in again.' })
  res.json(user)
})

r.patch('/profile', requireAuth, async (req, res) => {
  const patch = {}
  for (const k of ['name', 'phone', 'city', 'avatar', 'savedAlerts']) {
    if (req.body?.[k] !== undefined) patch[k] = req.body[k]
  }
  const user = await User.findByIdAndUpdate(req.userId, patch, { new: true })
  res.json(user)
})

r.post('/change-password', requireAuth, async (req, res) => {
  const { current, next } = req.body ?? {}
  if (!next || next.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters.' })
  const user = await User.findById(req.userId)
  if (!(await bcrypt.compare(current ?? '', user.passwordHash))) {
    return res.status(401).json({ error: 'Your current password is incorrect.' })
  }
  user.passwordHash = await bcrypt.hash(next, 10)
  await user.save()
  res.json({ ok: true })
})

r.delete('/account', requireAuth, async (req, res) => {
  await Promise.all([
    Pet.deleteMany({ ownerId: req.userId }),
    Vaccine.deleteMany({ ownerId: req.userId }),
    User.findByIdAndDelete(req.userId),
  ])
  res.json({ ok: true })
})

export default r
