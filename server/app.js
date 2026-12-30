import './loadEnv.js'
import express from 'express'
import cors from 'cors'
import multer from 'multer'
import rateLimit from 'express-rate-limit'
import { GoogleGenAI } from '@google/genai'
import auth from './routes/auth.js'
import pets from './routes/pets.js'
import vaccines from './routes/vaccines.js'
import posts from './routes/posts.js'
import alerts from './routes/alerts.js'
import pub from './routes/public.js'
import ai from './routes/ai.js'
import admin from './routes/admin.js'
import products from './routes/products.js'
import activities from './routes/activities.js'
import vaccineRules from './routes/vaccineRules.js'

export function createApp() {
  const app = express()
  // Render/reverse proxies forward client IPs via X-Forwarded-For; trust the first hop for rate limiting.
  app.set('trust proxy', 1)

  // Set FRONTEND_ORIGIN (comma separated) to lock the API to your website. Empty means any site can call it.
  const origins = (process.env.FRONTEND_ORIGIN ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  const corsOrigin = origins.length ? Array.from(new Set([...origins, 'https://coder-joe2.github.io'])) : true
  app.use(cors({ origin: corsOrigin }))
  // Profile photos are sent as small base64 images; AI analysis uses multipart form data.
  app.use(express.json({ limit: '2mb' }))

  app.get('/api/health', (_req, res) => res.json({ ok: true }))
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false }), auth)
  app.use('/api/pets', pets)
  app.use('/api/vaccines', vaccines)
  app.use('/api/posts', posts)
  app.use('/api/alerts', alerts)
  app.use('/api/public', pub)
  app.use('/api/ai', ai)
  app.use('/api/admin', admin)
  app.use('/api/products', products)
  app.use('/api/activities', activities)
  app.use('/api/vaccine-rules', vaccineRules)

  const petCareChatLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please wait a minute and try again.' },
  })

  app.post('/api/chat', petCareChatLimiter, async (req, res, next) => {
    try {
      const rawMessage = req.body?.message
      if (typeof rawMessage !== 'string') {
        return res.status(400).json({ error: 'Message must be a non-empty string.' })
      }
      const message = rawMessage.trim()
      if (!message) {
        return res.status(400).json({ error: 'Message cannot be empty.' })
      }
      if (message.length > 500) {
        return res.status(400).json({ error: 'Message must be 500 characters or fewer.' })
      }

      const apiKey = (process.env.GEMINI_API_KEY ?? '').trim()
      if (!apiKey) {
        return res.status(503).json({ error: 'Chat service is not configured.' })
      }

      const genAI = new GoogleGenAI({ apiKey })
      const response = await genAI.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: message,
        config: {
          systemInstruction:
            'You are a helpful pet care assistant. Keep replies short and practical. Always advise seeing a veterinarian for any health problems or medical symptoms.',
        },
      })

      const reply = response.text?.trim()
      if (!reply) {
        return res.status(502).json({ error: 'Could not generate a reply. Please try again.' })
      }

      return res.json({ reply })
    } catch (err) {
      return next(err)
    }
  })

  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err)
    if (err?.name === 'CastError') return res.status(400).json({ error: 'Invalid id.' })
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'Video is too large. Please upload a video under 25 MB.' })
      }
      return res.status(400).json({ error: 'Could not read the upload. Please send one video file in the "video" field.' })
    }
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' })
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' })
    if (err?.code === 11000) return res.status(409).json({ error: 'An account with this email already exists. Log in instead.' })
    console.error(err)
    res.status(500).json({ error: 'Server error. Please try again.' })
  })

  return app
}

export default createApp()
