import { Router } from 'express'
import { Product } from '../models.js'
import { toClient } from '../serialize.js'

const r = Router()

r.get('/', async (_req, res) => {
  const products = await Product.find().sort({ createdAt: 1, _id: 1 }).lean()
  res.json(products.map(toClient))
})

export default r
