import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'

// Always read server/.env next to this file, no matter which folder the server is started from.
dotenv.config({ path: fileURLToPath(new URL('./.env', import.meta.url)), quiet: true })
