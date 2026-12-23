import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { User, Pet, Vaccine } from '../models.js'
import { requireAuth, signToken } from '../middleware.js'
import { toClient } from '../serialize.js'

const r = Router()

r.post('/signup', async (req, res) => {
  const { name, email, phone, city, password, petName, petType } = req.body ?? {}
  if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
    return res.status(400).json({ error: 'Fill all fields. Password needs at least 6 characters.' })
  }
  const mail = email.trim().toLowerCase()
  if (await User.exists({ email: mail })) {
    return res.status(409).json({ error: 'An account with this email already exists. Log in instead.' })
  }
  const user = await User.create({
    name: name.trim(), email: mail, phone: (phone ?? '').trim(), city: (city ?? '').trim(),
    passwordHash: await bcrypt.hash(password, 10),
  })
  if (petName?.trim()) {
    await Pet.create({ ownerId: user.id, name: petName.trim(), type: petType || 'Dog', breed: '', gender: 'Male', birthDate: '' })
  }
  res.json({ token: signToken(String(user._id)), user: toClient(user.toObject()) })
})

r.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {}
  // Lean lookup keeps the login response light; passwordHash is used for the
  // bcrypt comparison and removed by toClient before sending the user back.
  const user = await User.findOne({ email: (email ?? '').trim().toLowerCase() })
    .select('name email phone city avatar savedAlerts createdAt updatedAt passwordHash')
    .lean()
  if (!user) return res.status(404).json({ error: 'No account found with this email. Create one to get started.' })
  if (!(await bcrypt.compare(password ?? '', user.passwordHash))) {
    return res.status(401).json({ error: 'Incorrect password. Try again.' })
  }
  res.json({ token: signToken(String(user._id)), user: toClient(user) })
})

r.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId).select('-passwordHash -__v').lean()
  if (!user) return res.status(401).json({ error: 'Please log in again.' })
  res.json(toClient(user))
})

r.patch('/profile', requireAuth, async (req, res) => {
  const patch = {}
  for (const k of ['name', 'phone', 'city', 'avatar', 'savedAlerts']) {
    if (req.body?.[k] !== undefined) patch[k] = req.body[k]
  }
  const user = await User.findByIdAndUpdate(req.userId, patch, { new: true })
    .select('-passwordHash -__v')
    .lean()
  if (!user) return res.status(401).json({ error: 'Please log in again.' })
  res.json(toClient(user))
})

r.post('/change-password', requireAuth, async (req, res) => {
  const { current, next } = req.body ?? {}
  if (!next || next.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters.' })
  const user = await User.findById(req.userId)
  if (!user) return res.status(401).json({ error: 'Please log in again.' })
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
