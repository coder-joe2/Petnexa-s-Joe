import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { User } from './models.js'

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
    const user = await User.findById(payload.id).select('tokenVersion').lean()
    if (!user || (user.tokenVersion ?? 0) !== (payload.v ?? 0)) {
      return res.status(401).json({ error: 'Please log in again.' })
    }
    req.userId = String(payload.id)
    next()
  } catch {
    res.status(401).json({ error: 'Please log in again.' })
  }
}
