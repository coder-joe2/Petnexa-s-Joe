import { Router } from 'express'
import { VaccineRule } from '../models.js'
import { requireAuth } from '../middleware.js'
import { toClient } from '../serialize.js'

const r = Router()
r.use(requireAuth)

r.get('/', async (_req, res) => {
  const rules = await VaccineRule.find()
    .sort({ petType: 1, vaccine: 1, breed: 1, ageWeeks: 1 })
    .select('petType breed vaccine ageWeeks repeatMonths notes')
    .lean()
  res.json(rules.map(toClient))
})

export default r
