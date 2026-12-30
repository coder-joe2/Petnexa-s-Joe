// Usage (inside the server folder):  npm run import:vaccines -- path/to/file.csv
import '../loadEnv.js'
import fs from 'fs'
import path from 'path'
import mongoose from 'mongoose'
import { connectDb } from '../db.js'
import { readVaccineCsv, replaceSchedule } from '../vaccineCsv.js'

const file = process.argv[2]
if (!file) {
  console.error('Give the CSV file: npm run import:vaccines -- ../public/vaccine-schedule-template.csv')
  process.exit(1)
}
const { rules, errors } = readVaccineCsv(fs.readFileSync(path.resolve(file), 'utf8'))
if (errors.length) {
  console.error(`Nothing was saved. Fix these first:\n${errors.slice(0, 20).join('\n')}`)
  process.exit(1)
}
await connectDb()
console.log(`Saved ${await replaceSchedule(rules)} vaccine rows.`)
await mongoose.disconnect()
