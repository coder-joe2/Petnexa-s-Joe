import path from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import rateLimit from 'express-rate-limit'
import { requireAuth } from '../middleware.js'
import { AiError, MAX_ANALYZE_PROMPT_CHARS, analyzePetVideo, chatAboutPetNexa } from '../gemini.js'

export const MAX_VIDEO_BYTES = 25 * 1024 * 1024
export const MAX_MESSAGE_CHARS = 1500
const MAX_HISTORY = 20

const EXT_MIME = { '.mp4': 'video/mp4', '.m4v': 'video/x-m4v', '.mov': 'video/quicktime', '.webm': 'video/webm' }
const ALLOWED_MIME = new Set([...Object.values(EXT_MIME), 'video/mov'])

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_BYTES, files: 1, fields: 4 },
})

const chatLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many chat messages. Please wait a few minutes and try again.' },
})

const analyzeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many video analyses. Please wait a few minutes and try again.' },
})

const r = Router()
r.use(requireAuth)

function fail(res, err) {
  if (!(err instanceof AiError)) throw err
  if (err.status >= 500) console.error(`[ai] ${err.message}`)
  return res.status(err.status).json({ error: err.message })
}

// Browsers usually send a video MIME type; fall back to the extension when they do not.
function resolveVideoMime(file) {
  const raw = String(file.mimetype || '').toLowerCase().split(';')[0].trim()
  if (raw === 'video/mov') return 'video/quicktime'
  if (ALLOWED_MIME.has(raw)) return raw
  const ext = path.extname(file.originalname || '').toLowerCase()
  if ((!raw || raw === 'application/octet-stream') && EXT_MIME[ext]) return EXT_MIME[ext]
  return null
}

function normalizeChatMessages(body) {
  const raw = body?.messages
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new AiError(400, 'Send a question about PetNexa first.')
  }

  const messages = []
  for (const item of raw.slice(-MAX_HISTORY)) {
    const text = typeof item?.text === 'string' ? item.text.trim() : ''
    if (!text) continue
    if (text.length > MAX_MESSAGE_CHARS) {
      throw new AiError(400, `Please keep messages under ${MAX_MESSAGE_CHARS.toLocaleString()} characters.`)
    }
    const role = item?.role === 'assistant' || item?.role === 'model' ? 'model' : item?.role === 'user' ? 'user' : null
    if (!role) throw new AiError(400, 'Invalid chat message.')
    const previous = messages[messages.length - 1]
    if (previous && previous.role === role) previous.text = `${previous.text}\n\n${text}`
    else messages.push({ role, text })
  }

  if (!messages.length) throw new AiError(400, 'Send a question about PetNexa first.')
  if (messages[messages.length - 1].role !== 'user') {
    throw new AiError(400, 'Ask a question about PetNexa to continue.')
  }
  return messages
}

r.post('/analyze-video', analyzeLimiter, upload.single('video'), async (req, res) => {
  const file = req.file
  if (!file) return res.status(400).json({ error: 'Choose a pet video to analyze.' })

  const mimeType = resolveVideoMime(file)
  if (!mimeType) {
    return res.status(415).json({ error: 'Unsupported video type. Please upload an MP4, MOV or WebM video.' })
  }
  if (!file.size) return res.status(400).json({ error: 'That video file is empty. Please choose another video.' })

  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : ''
  if (prompt.length > MAX_ANALYZE_PROMPT_CHARS) {
    return res.status(400).json({ error: `Please keep your question under ${MAX_ANALYZE_PROMPT_CHARS} characters.` })
  }

  try {
    const analysis = await analyzePetVideo({
      buffer: file.buffer,
      fileName: file.originalname,
      mimeType,
      prompt,
    })
    res.json({ analysis })
  } catch (err) {
    return fail(res, err)
  }
})

r.post('/chat', chatLimiter, async (req, res) => {
  let messages
  try {
    messages = normalizeChatMessages(req.body)
  } catch (err) {
    return fail(res, err)
  }

  try {
    const reply = await chatAboutPetNexa({ messages })
    res.json({ reply })
  } catch (err) {
    return fail(res, err)
  }
})

export default r
