import mongoose from 'mongoose'
import { Alert, PasswordResetOtp, Pet, Post, User, Vaccine } from './models.js'

/**
 * Builds the connection string from MONGO_USERNAME + MONGO_PASSWORD + MONGO_HOST.
 * The password is URL-encoded, so special characters like @ or # are fine.
 * If you prefer, you can set one full MONGO_URI instead.
 */
export function mongoUri() {
  if (process.env.MONGO_URI) return process.env.MONGO_URI
  const { MONGO_USERNAME, MONGO_PASSWORD, MONGO_HOST } = process.env
  if (!MONGO_USERNAME || !MONGO_PASSWORD || !MONGO_HOST || MONGO_USERNAME.startsWith('your_') || MONGO_HOST.includes('xxxxx')) {
    throw new Error('Open server/.env and fill MONGO_USERNAME, MONGO_PASSWORD and MONGO_HOST.')
  }
  const host = MONGO_HOST.replace(/^mongodb(\+srv)?:\/\//, '').replace(/\/.*$/, '')
  return `mongodb+srv://${encodeURIComponent(MONGO_USERNAME)}:${encodeURIComponent(MONGO_PASSWORD)}@${host}/petnexa?retryWrites=true&w=majority&authSource=admin`
}

export async function connectDb() {
  await mongoose.connect(mongoUri(), { serverSelectionTimeoutMS: 15000 })
  // Make sure user/owner lookups and the pet/vaccine list queries have their indexes.
  await Promise.all([User.init(), Pet.init(), Vaccine.init(), Post.init(), Alert.init(), PasswordResetOtp.init()])
  console.log('MongoDB connected')
}
