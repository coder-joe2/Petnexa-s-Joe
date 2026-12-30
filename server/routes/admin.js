import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { Activity, Alert, PasswordResetOtp, Pet, Post, Product, User, Vaccine } from '../models.js'
import { requireAdmin, requireAuth, requireOwner } from '../middleware.js'
import { accountTypeOf, roleOf } from '../roles.js'
import { validatePassword } from '../passwordRules.js'
import { toClient } from '../serialize.js'
import { readVaccineCsv, replaceSchedule } from '../vaccineCsv.js'

const r = Router()
r.use(requireAuth, requireAdmin)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10) // India date

r.get('/stats', async (_req, res) => {
  const pending = { givenDate: { $in: [null, ''] } }
  const [users, pets, vaccines, overdue, products, posts] = await Promise.all([
    User.countDocuments(), Pet.countDocuments(), Vaccine.countDocuments(),
    Vaccine.countDocuments({ ...pending, dueDate: { $lt: today() } }),
    Product.countDocuments(), Post.countDocuments(),
  ])
  res.json({ users, pets, vaccines, overdue, products, posts })
})

// ---- Users ----
r.get('/users', async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).limit(1000)
    .select('name email phone city role accountType blocked createdAt').lean()
  res.json(users.map((u) => ({ ...toClient(u), role: roleOf(u), accountType: accountTypeOf(u) })))
})

r.post('/users', async (req, res) => {
  const name = text(req.body?.name, 80)
  const email = text(req.body?.email, 200).toLowerCase()
  const { password, role } = req.body ?? {}
  if (!name || !EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a name and a valid email.' })
  if (validatePassword(password)) return res.status(400).json({ error: validatePassword(password) })
  // Admins create normal accounts only; only the owner can make an admin.
  if (req.role !== 'owner' && (role === 'admin' || roleOf({ email }) === 'owner')) {
    return res.status(403).json({ error: 'Only the owner can do this.' })
  }
  if (await User.exists({ email })) {
    return res.status(409).json({ error: 'This email already has an account. Change its role in the list.' })
  }
  const createdRole = role === 'admin' ? 'admin' : role === 'farmer' ? 'farmer' : 'pet_owner'
  await User.create({
    name, email, phone: '', city: '',
    role: createdRole,
    accountType: createdRole === 'farmer' ? 'farmer' : 'pet_owner',
    mustChangePassword: true,
    passwordHash: await bcrypt.hash(password, 10),
  })
  res.json({ ok: true })
})

r.patch('/users/:id', async (req, res) => {
  const user = await User.findById(req.params.id)
  if (!user) return res.status(404).json({ error: 'User not found.' })
  if (roleOf(user) === 'owner') return res.status(403).json({ error: 'The owner account cannot be changed here.' })
  const { role, blocked, password } = req.body ?? {}
  // Admins may only block or unblock normal users. Everything else is owner only.
  if (req.role !== 'owner' && (role !== undefined || password !== undefined || user.role === 'admin')) {
    return res.status(403).json({ error: 'Only the owner can do this.' })
  }
  if (role === 'admin' || role === 'pet_owner' || role === 'farmer' || role === 'user') {
    const nextRole = role === 'user' ? 'pet_owner' : role
    user.role = nextRole
    if (nextRole !== 'admin') user.accountType = nextRole
  }
  if (typeof blocked === 'boolean') user.blocked = blocked
  if (password !== undefined) {
    if (validatePassword(password)) return res.status(400).json({ error: validatePassword(password) })
    user.passwordHash = await bcrypt.hash(password, 10)
    user.mustChangePassword = true
    user.tokenVersion = (user.tokenVersion ?? 0) + 1
  }
  await user.save()
  res.json({ ok: true })
})

r.delete('/users/:id', async (req, res) => {
  const user = await User.findById(req.params.id)
  if (!user) return res.status(404).json({ error: 'User not found.' })
  if (roleOf(user) === 'owner') return res.status(403).json({ error: 'The owner account cannot be deleted here.' })
  if (req.role !== 'owner' && roleOf(user) === 'admin') return res.status(403).json({ error: 'Only the owner can delete an admin.' })
  await Promise.all([
    Pet.deleteMany({ ownerId: user._id }),
    Vaccine.deleteMany({ ownerId: user._id }),
    Activity.deleteMany({ ownerId: user._id }),
    PasswordResetOtp.deleteMany({ userId: user._id }),
    user.deleteOne(),
  ])
  res.json({ ok: true })
})

// ---- Pets ----
r.get('/pets', async (_req, res) => {
  const pets = await Pet.find().sort({ createdAt: -1 }).limit(1000).populate('ownerId', 'name email phone').lean()
  res.json(pets.map((p) => ({
    id: String(p._id), name: p.name, type: p.type, breed: p.breed, isLost: p.isLost,
    owner: p.ownerId?.name ?? '-', email: p.ownerId?.email ?? '', phone: p.ownerId?.phone ?? '',
  })))
})

r.delete('/pets/:id', async (req, res) => {
  await Pet.deleteOne({ _id: req.params.id })
  await Vaccine.deleteMany({ petId: req.params.id })
  res.json({ ok: true })
})

// ---- Vaccinations ----
r.get('/vaccines', async (_req, res) => {
  const vaccines = await Vaccine.find().sort({ dueDate: 1 }).limit(2000).populate('ownerId', 'name').lean()
  const pets = await Pet.find({ _id: { $in: vaccines.map((v) => v.petId) } }).select('name').lean()
  const petName = new Map(pets.map((p) => [String(p._id), p.name]))
  res.json(vaccines.map((v) => ({
    id: String(v._id), name: v.name, dueDate: v.dueDate, givenDate: v.givenDate ?? '',
    pet: petName.get(v.petId) ?? '-', owner: v.ownerId?.name ?? '-',
    status: v.givenDate ? 'Done' : v.dueDate < today() ? 'Overdue' : 'Upcoming',
  })))
})

r.patch('/vaccines/:id', async (req, res) => {
  const update = req.body?.done ? { $set: { givenDate: today() } } : { $unset: { givenDate: 1 } }
  const v = await Vaccine.findByIdAndUpdate(req.params.id, update)
  if (!v) return res.status(404).json({ error: 'Vaccine not found.' })
  res.json({ ok: true })
})

// ---- Vaccine schedule (CSV from Google Sheets) ----
r.post('/vaccine-rules', async (req, res) => {
  const { rules, errors } = readVaccineCsv(req.body?.csv)
  if (errors.length) return res.status(400).json({ error: `Nothing was saved. ${errors.slice(0, 5).join(' | ')}` })
  res.json({ count: await replaceSchedule(rules) })
})

// ---- Store products ----
function readProduct(body = {}) {
  const url = (v) => {
    const s = text(v, 2000)
    return /^https:\/\//i.test(s) ? s : ''
  }
  const data = {
    name: text(body.name, 120), category: body.category, price: Number(body.price),
    blurb: text(body.blurb, 300), imageUrl: url(body.imageUrl), affiliateUrl: url(body.affiliateUrl),
  }
  const ok = data.name && ['Food', 'Toys', 'Care', 'Beds', 'Wear'].includes(data.category)
    && Number.isFinite(data.price) && data.price >= 0
  return ok ? data : null
}

r.post('/products', async (req, res) => {
  const data = readProduct(req.body)
  if (!data) return res.status(400).json({ error: 'Enter name, category and price.' })
  await Product.create(data)
  res.json({ ok: true })
})

r.patch('/products/:id', async (req, res) => {
  const data = readProduct(req.body)
  if (!data) return res.status(400).json({ error: 'Enter name, category and price.' })
  const p = await Product.findByIdAndUpdate(req.params.id, data)
  if (!p) return res.status(404).json({ error: 'Product not found.' })
  res.json({ ok: true })
})

r.delete('/products/:id', async (req, res) => {
  await Product.deleteOne({ _id: req.params.id })
  res.json({ ok: true })
})

// ---- Community moderation ----
r.get('/community', async (_req, res) => {
  const [posts, alerts] = await Promise.all([
    Post.find().sort({ createdAt: -1 }).limit(200),
    Alert.find().sort({ createdAt: -1 }).limit(200),
  ])
  res.json({ posts, alerts })
})

r.delete('/posts/:id', async (req, res) => {
  await Post.deleteOne({ _id: req.params.id })
  res.json({ ok: true })
})

r.delete('/posts/:id/comments/:commentId', async (req, res) => {
  await Post.updateOne({ _id: req.params.id }, { $pull: { comments: { _id: req.params.commentId } } })
  res.json({ ok: true })
})

r.delete('/alerts/:id', async (req, res) => {
  await Alert.deleteOne({ _id: req.params.id })
  res.json({ ok: true })
})

export default r
