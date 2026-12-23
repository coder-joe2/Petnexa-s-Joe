import './loadEnv.js'
import { GoogleGenAI } from "@google/genai";
import rateLimit from 'express-rate-limit';
import { createApp } from './app.js'
import { connectDb } from './db.js'
import { seedIfEmpty } from './seed.js'

if (!(process.env.GEMINI_API_KEY_ANALYZER ?? '').trim() || !(process.env.GEMINI_API_KEY_CHAT ?? '').trim()) {
  console.warn('Warning: one or both Gemini keys are missing in server/.env; the related AI feature will answer 503.\n')
}

try {
  await connectDb()
  await seedIfEmpty()
} catch (e) {
  console.error('\nCould not start: MongoDB is not reachable.')
  console.error(e?.message ?? e)
  console.error('\nCheck MONGO_USERNAME, MONGO_PASSWORD and MONGO_HOST in server/.env, and allow your IP in MongoDB Atlas > Network Access.\n')
  process.exit(1)
}

const port = process.env.PORT || 4000
createApp().listen(port, () => console.log(`Petnexa API running on http://localhost:${port}`))
