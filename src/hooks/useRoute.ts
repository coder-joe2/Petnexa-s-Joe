import { useCallback, useEffect, useRef, useState } from 'react'

export const ROUTES = [
  'home', 'features', 'about',
  'addpet', 'vaccination', 'emergency',
  'farm-addpet', 'calendar', 'activity',
  'community', 'store', 'analyzer', 'profile', 'admin',
  'login', 'register', 'privacy-policy',
] as const
export type Route = (typeof ROUTES)[number]

const KEY_FIELD = '__vetzoraRouteKey'
const URL_FIELD = '__vetzoraRouteUrl'
const SCROLL_KEY = 'vetzora:scroll-positions'
const ROUTE_SET = new Set<string>(ROUTES)

type HistoryState = { [KEY_FIELD]?: string; [URL_FIELD]?: string; scrollY?: number } & Record<string, unknown>

function normalizeRoute(raw: string): string {
  return raw
    .replace(/^#\/?/, '')
    .split(/[?#]/)[0]
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase()
}

function isRoute(value: string): value is Route {
  return ROUTE_SET.has(value)
}

/** Reads the current route from the hash, or from /addpet style paths when there is no hash. */
export function parseRoute(): Route {
  const fromHash = normalizeRoute(window.location.hash)
  if (fromHash) return isRoute(fromHash) ? fromHash : 'home'
  const path = window.location.pathname.replace(/\/+$/, '')
  const last = path.split('/').filter(Boolean).pop()?.toLowerCase() ?? ''
  return isRoute(last) ? last : 'home'
}

function readScrollMap(): Map<string, number> {
  const map = new Map<string, number>()
  try {
    const raw = sessionStorage.getItem(SCROLL_KEY)
    if (!raw) return map
    const parsed = JSON.parse(raw) as Record<string, unknown>
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'number' && Number.isFinite(value)) map.set(key, value)
    }
  } catch { /* storage blocked: scroll restoration stays in memory */ }
  return map
}

const scrollPositions = readScrollMap()
let persistTimer: number | undefined

function persistScrollPositions() {
  if (persistTimer !== undefined) return
  persistTimer = window.setTimeout(() => {
    persistTimer = undefined
    try {
      const data: Record<string, number> = {}
      scrollPositions.forEach((value, key) => { data[key] = value })
      sessionStorage.setItem(SCROLL_KEY, JSON.stringify(data))
    } catch { /* ignore */ }
  }, 150)
}

function newKey() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function readHistoryState(): HistoryState {
  const state = window.history.state
  return state && typeof state === 'object' ? (state as HistoryState) : {}
}

function writeHistoryState(state: HistoryState, url?: string) {
  try {
    window.history.replaceState(state, '', url)
  } catch { /* ignore */ }
}

/**
 * Returns the stable key for the current history entry, creating/replacing its
 * state (without adding a history entry) when it does not have one yet.
 */
function currentEntry(fallbackScroll = 0): { key: string; state: HistoryState; created: boolean } {
  const state = readHistoryState()
  const href = window.location.href
  if (typeof state[KEY_FIELD] === 'string' && state[URL_FIELD] === href) {
    return { key: state[KEY_FIELD], state, created: false }
  }
  const key = newKey()
  const nextState: HistoryState = { ...state, [KEY_FIELD]: key, [URL_FIELD]: href, scrollY: fallbackScroll }
  writeHistoryState(nextState, href)
  return { key, state: nextState, created: true }
}

/** Changes the URL for the current history entry (used after login or when canonicalizing a route). */
export function replaceRouteUrl(route: Route) {
  const url = `#/${route}`
  try {
    window.history.replaceState(window.history.state, '', url)
  } catch {
    window.location.hash = `/${route}`
  }
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(parseRoute)
  const routeRef = useRef(route)
  const currentKeyRef = useRef('')
  const lastSyncRef = useRef('')
  const restoringRef = useRef(false)
  const restoreFrameRef = useRef<number | null>(null)
  const scrollFrameRef = useRef<number | null>(null)

  const commitRoute = useCallback((next: Route) => {
    routeRef.current = next
    setRoute(next)
  }, [])

  const cancelPendingRestore = useCallback(() => {
    if (restoreFrameRef.current !== null) cancelAnimationFrame(restoreFrameRef.current)
    restoreFrameRef.current = null
    restoringRef.current = false
  }, [])

  const scrollToTop = useCallback((key: string) => {
    cancelPendingRestore()
    scrollPositions.set(key, 0)
    persistScrollPositions()
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [cancelPendingRestore])

  const restoreScroll = useCallback((key: string, state: HistoryState) => {
    if (restoreFrameRef.current !== null) cancelAnimationFrame(restoreFrameRef.current)
    const saved = scrollPositions.get(key) ?? state.scrollY ?? 0
    const y = typeof saved === 'number' && Number.isFinite(saved) ? saved : 0
    restoringRef.current = true
    restoreFrameRef.current = requestAnimationFrame(() => {
      restoreFrameRef.current = requestAnimationFrame(() => {
        restoreFrameRef.current = null
        window.scrollTo({ top: y, left: 0, behavior: 'auto' })
        restoringRef.current = false
      })
    })
  }, [])

  useEffect(() => {
    const previousRestoration = window.history.scrollRestoration
    try { window.history.scrollRestoration = 'manual' } catch { /* ignore */ }

    const entry = currentEntry(window.scrollY)
    currentKeyRef.current = entry.key
    lastSyncRef.current = `${entry.key}|${window.location.href}`

    const onScroll = () => {
      if (restoringRef.current) return
      if (scrollFrameRef.current !== null) return
      scrollFrameRef.current = requestAnimationFrame(() => {
        scrollFrameRef.current = null
        const key = currentKeyRef.current
        if (!key) return
        scrollPositions.set(key, window.scrollY)
        persistScrollPositions()
      })
    }

    const onPopState = () => {
      const target = currentEntry(0)
      currentKeyRef.current = target.key
      lastSyncRef.current = `${target.key}|${window.location.href}`
      const next = parseRoute()
      commitRoute(next)
      restoreScroll(target.key, readHistoryState())
    }

    const onHashChange = () => {
      const target = currentEntry(0)
      const signature = `${target.key}|${window.location.href}`
      // Browsers usually fire popstate and hashchange for the same history move.
      if (signature === lastSyncRef.current) return
      currentKeyRef.current = target.key
      lastSyncRef.current = signature
      const next = parseRoute()
      if (next !== routeRef.current) {
        commitRoute(next)
        const targetState = readHistoryState()
        const hasSaved = scrollPositions.has(target.key) || typeof targetState.scrollY === 'number'
        if (hasSaved) restoreScroll(target.key, targetState)
        else scrollToTop(target.key)
      }
    }

    const onPageHide = () => {
      const key = currentKeyRef.current
      if (!key) return
      scrollPositions.set(key, window.scrollY)
      persistScrollPositions()
    }

    window.addEventListener('popstate', onPopState)
    window.addEventListener('hashchange', onHashChange)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pagehide', onPageHide)
    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('hashchange', onHashChange)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pagehide', onPageHide)
      if (restoreFrameRef.current !== null) cancelAnimationFrame(restoreFrameRef.current)
      if (scrollFrameRef.current !== null) cancelAnimationFrame(scrollFrameRef.current)
      restoringRef.current = false
      try { window.history.scrollRestoration = previousRestoration } catch { /* ignore */ }
    }
  }, [commitRoute, restoreScroll, cancelPendingRestore, scrollToTop])

  // Clean up trailing slashes or other non-canonical hash forms without adding history entries.
  useEffect(() => {
    const raw = window.location.hash
    if (!raw) return
    const normalized = normalizeRoute(raw)
    if (!isRoute(normalized) || raw === `#/${normalized}`) return
    const entry = currentEntry(window.scrollY)
    const canonicalHref = new URL(`#/${normalized}`, window.location.href).href
    writeHistoryState({ ...readHistoryState(), [KEY_FIELD]: entry.key, [URL_FIELD]: canonicalHref }, `#/${normalized}`)
    lastSyncRef.current = `${entry.key}|${canonicalHref}`
  }, [route])

  const go = useCallback((r: Route) => {
    const current = currentEntry(window.scrollY)
    scrollPositions.set(current.key, window.scrollY)
    persistScrollPositions()
    writeHistoryState(
      { ...readHistoryState(), [KEY_FIELD]: current.key, [URL_FIELD]: window.location.href, scrollY: window.scrollY },
      window.location.href,
    )

    if (parseRoute() === r) {
      commitRoute(r)
      return
    }

    const nextKey = newKey()
    const url = `#/${r}`
    const nextHref = new URL(url, window.location.href).href
    const nextState: HistoryState = { [KEY_FIELD]: nextKey, [URL_FIELD]: nextHref, scrollY: 0 }
    try {
      window.history.pushState(nextState, '', url)
    } catch {
      window.location.hash = `/${r}`
      return
    }
    currentKeyRef.current = nextKey
    lastSyncRef.current = `${nextKey}|${nextHref}`
    scrollPositions.set(nextKey, 0)
    persistScrollPositions()
    cancelPendingRestore()
    commitRoute(r)
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [commitRoute, cancelPendingRestore])

  const replace = useCallback((r: Route) => {
    const current = currentEntry(window.scrollY)
    const url = `#/${r}`
    const nextHref = new URL(url, window.location.href).href
    writeHistoryState(
      { ...readHistoryState(), [KEY_FIELD]: current.key, [URL_FIELD]: nextHref, scrollY: window.scrollY },
      url,
    )
    lastSyncRef.current = `${current.key}|${nextHref}`
    commitRoute(r)
  }, [commitRoute])

  return { route, go, replace }
}
