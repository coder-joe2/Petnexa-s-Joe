import { api } from './api'
import type { PublicPet } from '../types'

/** The link stored in the collar QR. It never changes, only the data behind it does. */
export const publicLink = (publicId: string) =>
  `${window.location.origin}${import.meta.env.BASE_URL}#/pet/${publicId}`

export const loadPublicPet = (publicId: string) => api<PublicPet>(`/public/pet/${publicId}`)
