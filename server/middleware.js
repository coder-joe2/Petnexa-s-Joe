import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { User } from './models.js'
import { roleOf } from './roles.js'

// JWT_SECRET is optional. If you do not set one, a stable secret is derived from the DB password.
export const jwtSecret = () =>
  process.env.JWT_SECRET ||
  crypto.createHash('sha256').update(`petnexa:${process.env.MONGO_PASSWORD ?? process.env.MONGO_URI ?? 'dev'}`).digest('hex')

export const signToken = (userId, tokenVersion = 0) =>
  jwt.sign({ id: userId, v: tokenVersion }, jwtSecret(), { expiresIn: '30d' })

export async function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '')
  let payload
  try {
    payload = jwt.verify(token, jwtSecret())
  } catch {
    return res.status(401).json({ error: 'Please log in again.' })
  }

  try {
    // Check the user's token version so password changes/resets invalidate old sessions.
    const user = await User.findById(payload.id).select('tokenVersion blocked').lean()
    if (!user || (user.tokenVersion ?? 0) !== (payload.v ?? 0)) {
      return res.status(401).json({ error: 'Please log in again.' })
    }
    if (user.blocked) return res.status(401).json({ error: 'This account is blocked.' })
    req.userId = String(payload.id)
    next()
  } catch {
    res.status(401).json({ error: 'Please log in again.' })
  }
}

/** Use after requireAuth. The role is read from the database on every request, never from the browser. */
export async function requireAdmin(req, res, next) {
  // Without a private JWT_SECRET, login tokens could be forged, so the admin panel stays closed.
  if (!process.env.JWT_SECRET) return res.status(503).json({ error: 'Admin panel is off. Set JWT_SECRET on the server.' })
  const user = await User.findById(req.userId).select('email role mustChangePassword').lean()
  const role = roleOf(user)
  if (!user || (role !== 'admin' && role !== 'owner')) return res.status(403).json({ error: 'Admin access only.' })
  if (user.mustChangePassword) return res.status(403).json({ error: 'Change your temporary password first.' })
  req.role = role
  next()
}

export function requireOwner(req, res, next) {
  if (req.role !== 'owner') return res.status(403).json({ error: 'Only the owner can do this.' })
  next()
}
