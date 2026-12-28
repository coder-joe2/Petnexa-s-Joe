import type { AppNotification, Pet, Vaccine } from '../types'
import { formatDate, todayISO } from './utils'

const STORAGE_PREFIX = 'petnexa:notifications:'
const MAX_STORED = 80
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** Same paw mark as the site favicon, usable as a browser notification icon. */
export const NOTIFICATION_ICON = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='24' fill='%23f97316'/%3E%3Ccircle cx='50' cy='64' r='16' fill='white'/%3E%3Ccircle cx='27' cy='46' r='8' fill='white'/%3E%3Ccircle cx='42' cy='30' r='8' fill='white'/%3E%3Ccircle cx='58' cy='30' r='8' fill='white'/%3E%3Ccircle cx='73' cy='46' r='8' fill='white'/%3E%3C/svg%3E`

export type BrowserNotificationPermission = NotificationPermission | 'unsupported'

const storageKey = (userId: string) => `${STORAGE_PREFIX}${userId}`

const pad = (n: number) => String(n).padStart(2, '0')

export function addDaysISO(iso: string, delta: number) {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d + delta)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function isNotification(value: unknown): value is AppNotification {
  if (!value || typeof value !== 'object') return false
  const n = value as Partial<AppNotification>
  return typeof n.id === 'string' && (n.kind === 'welcome' || n.kind === 'vaccine') &&
    typeof n.title === 'string' && typeof n.message === 'string' && typeof n.createdAt === 'string'
}

export function loadNotifications(userId: string): AppNotification[] {
  if (!userId) return []
  try {
    const raw = localStorage.getItem(storageKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isNotification)
  } catch {
    return []
  }
}

export function saveNotifications(userId: string, notifications: AppNotification[]) {
  if (!userId) return
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(notifications.slice(0, MAX_STORED)))
  } catch { /* storage blocked/full: notifications still live in memory for this session */ }
}

export function clearNotifications(userId: string) {
  if (!userId) return
  try { localStorage.removeItem(storageKey(userId)) } catch { /* ignore */ }
}

export function isNotificationDelivered(notification: AppNotification, today = todayISO()) {
  return !notification.remindOn || notification.remindOn <= today
}

export function isNotificationUnread(notification: AppNotification, today = todayISO()) {
  return isNotificationDelivered(notification, today) && !notification.readAt
}

/**
 * Adds the one-time welcome notification right after signup. The ID is stable
 * so calling this twice never creates duplicate greetings.
 */
export function ensureWelcomeNotification(userId: string): AppNotification[] {
  const existing = loadNotifications(userId)
  if (existing.some((n) => n.kind === 'welcome')) return existing
  const welcome: AppNotification = {
    id: 'welcome',
    kind: 'welcome',
    title: 'Welcome to PetNexa!',
    message: 'Add your pet to start tracking vaccines and emergency QR tags.',
    createdAt: new Date().toISOString(),
  }
  const next = [welcome, ...existing]
  saveNotifications(userId, next)
  try {
    window.dispatchEvent(new CustomEvent('petnexa:notifications-updated', { detail: { userId } }))
  } catch { /* ignore */ }
  return next
}

function buildVaccineReminders(vaccines: Vaccine[], pets: Pet[]): AppNotification[] {
  const petNames = new Map(pets.map((pet) => [pet.id, pet.name]))
  const now = new Date().toISOString()
  const reminders: AppNotification[] = []

  for (const vaccine of vaccines) {
    if (vaccine.givenDate || !ISO_DATE_RE.test(vaccine.dueDate ?? '')) continue
    const petName = petNames.get(vaccine.petId) ?? 'Your pet'
    const dueText = formatDate(vaccine.dueDate)

    for (const daysBefore of [2, 1] as const) {
      reminders.push({
        id: `vaccine:${vaccine.id}:${daysBefore}d`,
        kind: 'vaccine',
        title: `${vaccine.name} vaccine reminder`,
        message: daysBefore === 1
          ? `${petName}'s ${vaccine.name} vaccination is due tomorrow (${dueText}).`
          : `${petName}'s ${vaccine.name} vaccination is due in 2 days (${dueText}).`,
        createdAt: now,
        remindOn: addDaysISO(vaccine.dueDate, -daysBefore),
        vaccineId: vaccine.id,
        petId: vaccine.petId,
        petName,
        vaccineName: vaccine.name,
        dueDate: vaccine.dueDate,
        daysBefore,
      })
    }
  }

  return reminders.sort((a, b) =>
    (a.dueDate ?? '').localeCompare(b.dueDate ?? '') ||
    (b.daysBefore ?? 0) - (a.daysBefore ?? 0) ||
    a.id.localeCompare(b.id))
}

function sameNotification(a: AppNotification, b: AppNotification) {
  return a.id === b.id && a.kind === b.kind && a.title === b.title && a.message === b.message &&
    a.createdAt === b.createdAt && a.remindOn === b.remindOn && a.readAt === b.readAt &&
    a.browserNotifiedAt === b.browserNotifiedAt && a.vaccineId === b.vaccineId &&
    a.petId === b.petId && a.petName === b.petName && a.vaccineName === b.vaccineName &&
    a.dueDate === b.dueDate && a.daysBefore === b.daysBefore
}

function sameList(a: AppNotification[], b: AppNotification[]) {
  return a.length === b.length && a.every((item, index) => sameNotification(item, b[index]))
}

/**
 * Keeps the 2-day and 1-day reminder entries in sync with the user's upcoming
 * vaccines. Existing read/browser-notified state is preserved unless the due
 * date or vaccine details changed.
 */
export function syncVaccineReminders(
  userId: string,
  vaccines: Vaccine[],
  pets: Pet[],
  today = todayISO(),
): AppNotification[] | null {
  const existing = loadNotifications(userId)
  const previousById = new Map(existing.filter((n) => n.kind === 'vaccine').map((n) => [n.id, n]))
  // Create reminders for upcoming vaccines, and keep already-created ones after the due date
  // passes so missed reminders stay in the bell until the vaccine is marked done or deleted.
  // Already-overdue vaccines that never had a reminder do not get back-filled.
  const freshReminders = buildVaccineReminders(vaccines, pets)
    .filter((fresh) => (fresh.dueDate ?? '') >= today || previousById.has(fresh.id))
  const next: AppNotification[] = existing.filter((n) => n.kind === 'welcome')

  for (const fresh of freshReminders) {
    const previous = previousById.get(fresh.id)
    if (!previous) {
      next.push(fresh)
      continue
    }
    const changed = previous.remindOn !== fresh.remindOn || previous.dueDate !== fresh.dueDate ||
      previous.title !== fresh.title || previous.message !== fresh.message ||
      previous.petName !== fresh.petName || previous.vaccineName !== fresh.vaccineName ||
      previous.daysBefore !== fresh.daysBefore
    next.push({
      ...fresh,
      createdAt: previous.createdAt,
      readAt: changed ? undefined : previous.readAt,
      browserNotifiedAt: changed ? undefined : previous.browserNotifiedAt,
    })
  }

  if (sameList(existing, next)) return null
  saveNotifications(userId, next)
  return next
}

export function getBrowserNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return Notification.permission
}

let registrationPromise: Promise<ServiceWorkerRegistration | null> | null = null

interface PeriodicSyncLike {
  register?: (tag: string, options: { minInterval: number }) => Promise<void>
}

/** Registers the notifications-only service worker and enables periodic background checks when supported. */
export function getNotificationRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return Promise.resolve(null)
  if (!registrationPromise) {
    const scope = import.meta.env.BASE_URL || '/'
    registrationPromise = navigator.serviceWorker.register(`${scope}sw.js`, { scope })
      .then((registration) => {
        const periodic = (registration as ServiceWorkerRegistration & { periodicSync?: PeriodicSyncLike }).periodicSync
        if (periodic?.register) {
          periodic.register('petnexa-reminders', { minInterval: 15 * 60 * 1000 }).catch(() => {})
        }
        return registration
      })
      .catch(() => {
        // Allow a later attempt (for example after the user comes back online).
        registrationPromise = null
        return null
      })
  }
  return registrationPromise
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (getBrowserNotificationPermission() === 'unsupported') return 'unsupported'
  try {
    const result = await Notification.requestPermission()
    if (result === 'granted') void getNotificationRegistration()
    return result
  } catch {
    return getBrowserNotificationPermission()
  }
}

function notificationUrl(notification: AppNotification) {
  const route = notification.kind === 'welcome' ? 'addpet' : 'vaccination'
  return `${window.location.origin}${import.meta.env.BASE_URL}#/${route}`
}

/** Shows a native browser notification via the service worker, falling back to the Notification constructor. */
export async function showBrowserNotification(notification: AppNotification): Promise<boolean> {
  if (getBrowserNotificationPermission() !== 'granted') return false
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false

  const url = notificationUrl(notification)
  const options: NotificationOptions = {
    body: notification.message,
    icon: NOTIFICATION_ICON,
    badge: NOTIFICATION_ICON,
    tag: notification.id,
    data: { url, notificationId: notification.id },
  }

  try {
    const registration = await getNotificationRegistration()
    if (registration) {
      await registration.showNotification(notification.title, options)
      return true
    }
  } catch {
    /* fall through to the page Notification API */
  }

  try {
    const fallback = new Notification(notification.title, options)
    fallback.onclick = () => {
      window.focus()
      window.location.assign(url)
      fallback.close()
    }
    return true
  } catch {
    return false
  }
}
