import jwt from 'jsonwebtoken'
import crypto from 'crypto'

// JWT_SECRET is optional. If you do not set one, a stable secret is derived from the DB password.
export const jwtSecret = () =>
  process.env.JWT_SECRET ||
  crypto.createHash('sha256').update(`petnexa:${process.env.MONGO_PASSWORD ?? process.env.MONGO_URI ?? 'dev'}`).digest('hex')

export const signToken = (userId) => jwt.sign({ id: userId }, jwtSecret(), { expiresIn: '30d' })

export function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '')
  try {
    req.userId = jwt.verify(token, jwtSecret()).id
    next()
  } catch {
    res.status(401).json({ error: 'Please log in again.' })
  }
}
