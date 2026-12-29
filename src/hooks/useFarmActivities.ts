import { useCallback, useEffect, useRef, useState } from 'react'
import type { FarmActivity, FarmActivityEntry, FarmAnimalType } from '../types'
import { api } from '../lib/api'
import {
  findAnimalOption,
  newId,
  readFarmActivities,
  writeFarmActivities,
} from '../lib/farmActivities'

interface AddEntryInput {
  date: string
  animalName?: string
  morningLitres?: number
  eveningLitres?: number
  pricePerLitre?: number
  variant?: FarmActivityEntry['variant']
  eggCount?: number
  pricePerEgg?: number
  count?: number
  notes?: string
  revenue: number
  cost?: number
}

function nextActivityName(activities: FarmActivity[]) {
  const used = new Set(activities.map((a) => a.name.trim().toLowerCase()))
  let max = 0
  for (const activity of activities) {
    const match = activity.name.trim().match(/^activity\s+(\d+)$/i)
    if (match) max = Math.max(max, Number(match[1]))
  }
  let next = Math.max(max, activities.length) + 1
  while (used.has(`activity ${next}`)) next += 1
  return `Activity ${next}`
}

/**
 * Farm activities are saved locally straight away for offline use and synced to
 * the account's `/activities` endpoint in the background.
 */
export function useFarmActivities(userId: string) {
  const [activities, setActivities] = useState<FarmActivity[]>(() => readFarmActivities(userId) ?? [])
  const activitiesRef = useRef(activities)
  const syncTimer = useRef<number | undefined>(undefined)
  const hadLocal = useRef(readFarmActivities(userId) !== null)

  const persist = useCallback((next: FarmActivity[], sync = true) => {
    activitiesRef.current = next
    setActivities(next)
    writeFarmActivities(userId, next)
    if (!sync) return
    window.clearTimeout(syncTimer.current)
    syncTimer.current = window.setTimeout(() => {
      void api('/activities', 'PUT', { activities: next }).catch(() => {
        // Keep the local copy; it will sync on the next change when online.
      })
    }, 400)
  }, [userId])

  useEffect(() => {
    if (hadLocal.current) return
    let cancelled = false
    api<FarmActivity[]>('/activities')
      .then((remote) => {
        if (cancelled || !Array.isArray(remote)) return
        persist(remote.map((a) => ({ ...a, entries: Array.isArray(a.entries) ? a.entries : [] })), false)
      })
      .catch(() => { /* offline or first load: start with local data */ })
    return () => { cancelled = true }
  }, [persist])

  useEffect(() => () => window.clearTimeout(syncTimer.current), [])

  const addActivity = useCallback((animalType: FarmAnimalType) => {
    const now = new Date().toISOString()
    const activity: FarmActivity = {
      id: newId(),
      name: nextActivityName(activitiesRef.current),
      animalType,
      entries: [],
      createdAt: now,
      updatedAt: now,
    }
    persist([...activitiesRef.current, activity])
    return activity
  }, [persist])

  const renameActivity = useCallback((id: string, name: string) => {
    const clean = name.trim().slice(0, 80)
    if (!clean) return
    persist(activitiesRef.current.map((a) => (
      a.id === id ? { ...a, name: clean, updatedAt: new Date().toISOString() } : a
    )))
  }, [persist])

  const deleteActivity = useCallback((id: string) => {
    persist(activitiesRef.current.filter((a) => a.id !== id))
  }, [persist])

  const addEntry = useCallback((activityId: string, input: AddEntryInput) => {
    const entry: FarmActivityEntry = {
      id: newId(),
      createdAt: new Date().toISOString(),
      ...input,
    }
    persist(activitiesRef.current.map((a) => (
      a.id === activityId
        ? { ...a, entries: [...a.entries, entry], updatedAt: new Date().toISOString() }
        : a
    )))
    return entry
  }, [persist])

  const removeEntry = useCallback((activityId: string, entryId: string) => {
    persist(activitiesRef.current.map((a) => (
      a.id === activityId
        ? { ...a, entries: a.entries.filter((entry) => entry.id !== entryId), updatedAt: new Date().toISOString() }
        : a
    )))
  }, [persist])

  return { activities, addActivity, renameActivity, deleteActivity, addEntry, removeEntry }
}

export const activityKindFor = (animalType: FarmAnimalType) => findAnimalOption(animalType).kind
