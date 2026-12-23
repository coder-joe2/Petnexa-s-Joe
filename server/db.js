import mongoose from 'mongoose'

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
  return `mongodb+srv://${encodeURIComponent(MONGO_USERNAME)}:${encodeURIComponent(MONGO_PASSWORD)}@${host}/petnexa?retryWrites=true&w=majority`
}

export async function connectDb() {
  await mongoose.connect(mongoUri(), { serverSelectionTimeoutMS: 15000 })
  console.log('MongoDB connected')
}
