// Reads the vaccine schedule CSV (exported from Google Sheets) and saves it in MongoDB.
import { VaccineRule } from './models.js'

const PET_TYPES = [
  'Dog', 'Cat', 'Bird', 'Rabbit', 'Other', 'Cow', 'Bull / Ox', 'Buffalo', 'Goat', 'Sheep', 'Pig',
  'Chicken / Poultry', 'Duck', 'Quail', 'Turkey',
]
const HEADERS = ['pet_type', 'breed', 'vaccine_name', 'age_weeks', 'repeat_months', 'notes']
const MAX_ROWS = 2000

/** Small CSV reader: handles quotes, commas inside quotes, Excel BOM and Windows line endings. */
function parseCsv(input) {
  const src = input.replace(/^\uFEFF/, '')
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (src[i + 1] === '"') { cell += '"'; i++ } else quoted = false
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  return rows
}

/** Returns { rules, errors }. Line numbers in errors match the row numbers in Google Sheets. */
export function readVaccineCsv(csv) {
  const [head = [], ...body] = parseCsv(String(csv ?? ''))
  const names = head.map((h) => h.trim().toLowerCase())
  const missing = HEADERS.filter((h) => h !== 'notes' && h !== 'breed' && !names.includes(h))
  if (missing.length) return { rules: [], errors: [`Missing column: ${missing.join(', ')}. First row must be: ${HEADERS.join(',')}`] }

  const rules = []
  const errors = []
  body.forEach((cells, i) => {
    if (cells.every((c) => !c.trim())) return
    const get = (h) => (names.includes(h) ? (cells[names.indexOf(h)] ?? '').trim() : '')
    const petType = PET_TYPES.find((t) => t.toLowerCase() === get('pet_type').toLowerCase())
    const breed = /^(all|any)?$/i.test(get('breed')) ? '' : get('breed').slice(0, 60)
    const vaccine = get('vaccine_name').slice(0, 80)
    const ageWeeks = Number(get('age_weeks') || NaN)
    const repeatMonths = Number(get('repeat_months') || 0)
    const problem = !petType ? `unknown pet_type "${get('pet_type')}"`
      : !vaccine ? 'vaccine_name is empty'
      : !Number.isInteger(ageWeeks) || ageWeeks < 0 || ageWeeks > 1040 ? 'age_weeks must be a whole number (0 to 1040)'
      : !Number.isInteger(repeatMonths) || repeatMonths < 0 || repeatMonths > 120 ? 'repeat_months must be a whole number (0 to 120)'
      : ''
    if (problem) errors.push(`Row ${i + 2}: ${problem}`)
    else rules.push({ petType, breed, vaccine, ageWeeks, repeatMonths, notes: get('notes').slice(0, 200) })
  })
  if (!errors.length && !rules.length) errors.push('The file has no vaccine rows.')
  if (rules.length > MAX_ROWS) errors.push(`Too many rows. The limit is ${MAX_ROWS}.`)
  return { rules, errors }
}

/** The sheet is the source of truth: a successful upload replaces the whole schedule. */
export async function replaceSchedule(rules) {
  // Insert first, then remove the old rows, so a failed upload never leaves the schedule empty.
  const added = await VaccineRule.insertMany(rules)
  await VaccineRule.deleteMany({ _id: { $nin: added.map((r) => r._id) } })
  return added.length
}
