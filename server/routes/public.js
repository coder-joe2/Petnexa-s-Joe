import { Router } from 'express'
import { Pet } from '../models.js'

const r = Router()

// Opened when someone scans the collar QR. No login needed, so only safe fields are returned.
r.get('/pet/:publicId', async (req, res) => {
  const pet = await Pet.findOne({ publicId: req.params.publicId }).populate('ownerId', 'name phone')
  if (!pet || !pet.ownerId) return res.status(404).json({ error: 'Pet not found' })
  res.json({
    name: pet.name,
    type: pet.type,
    breed: pet.breed,
    isLost: pet.isLost,
    emergency: pet.emergency ?? { altPhone: '', address: '', vetName: '', vetPhone: '', bloodGroup: '', medical: '' },
    ownerName: pet.ownerId.name,
    ownerPhone: pet.ownerId.phone,
    updatedAt: new Date(pet.updatedAt).getTime(),
  })
})

export default r
