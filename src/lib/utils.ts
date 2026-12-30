import type { Vaccine } from '../types'

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36)

export const dataKey = (userId: string) => `vetzora:data:${userId}`

const pad = (n: number) => String(n).padStart(2, '0')

export function todayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function daysUntil(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  const target = new Date(y, m - 1, d).getTime()
  const n = new Date()
  const start = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime()
  return Math.round((target - start) / 86400000)
}

export function formatDate(iso: string) {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Formats a 24-hour HH:MM time as a friendly 12-hour label, e.g. 09:30 -> 9:30 AM. */
export function formatTimeLabel(time?: string) {
  if (!time) return ''
  const [h, m] = time.split(':').map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time
  const suffix = h >= 12 ? 'PM' : 'AM'
  return `${h % 12 || 12}:${pad(m)} ${suffix}`
}

export function petAge(birth: string) {
  if (!birth) return 'Age not set'
  const [y, m, d] = birth.split('-').map(Number)
  const b = new Date(y, m - 1, d)
  const n = new Date()
  let months = (n.getFullYear() - b.getFullYear()) * 12 + (n.getMonth() - b.getMonth())
  if (n.getDate() < b.getDate()) months -= 1
  if (months < 0) return 'Not born yet'
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} old`
  const years = Math.floor(months / 12)
  return `${years} year${years === 1 ? '' : 's'} old`
}

export function timeAgo(iso: string) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.round(hrs / 24)}d ago`
}

export const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)

export const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || 'P'

export type VaccineStatus = 'done' | 'overdue' | 'soon' | 'upcoming'

export function vaccineStatus(v: Vaccine): VaccineStatus {
  if (v.givenDate) return 'done'
  const days = daysUntil(v.dueDate)
  if (days < 0) return 'overdue'
  if (days <= 14) return 'soon'
  return 'upcoming'
}

export async function hashText(text: string) {
  const subtle = window.crypto?.subtle
  if (subtle) {
    const buf = await subtle.digest('SHA-256', new TextEncoder().encode(text))
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  return btoa(unescape(encodeURIComponent(text)))
}

export function fileToAvatar(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          URL.revokeObjectURL(url)
          reject(new Error('Canvas not supported'))
          return
        }
        // Flatten transparent images onto white instead of JPEG's default black.
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, size, size)
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        const side = Math.min(img.width, img.height)
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
        URL.revokeObjectURL(url)
        if (!dataUrl.startsWith('data:image/')) {
          reject(new Error('Could not prepare that image'))
          return
        }
        resolve(dataUrl)
      } catch {
        URL.revokeObjectURL(url)
        reject(new Error('Could not prepare that image'))
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read that image'))
    }
    img.src = url
  })
}
