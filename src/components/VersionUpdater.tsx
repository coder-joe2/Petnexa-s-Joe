import { useEffect, useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'

// Injected by vite.config.ts at build time. It matches the `version` value in
// dist/version.json so each build can tell whether a newer deployment exists.
declare const __APP_BUILD_ID__: string

const BUILD_ID = typeof __APP_BUILD_ID__ === 'string' ? __APP_BUILD_ID__ : ''
const BASE_URL = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`
const VERSION_URL = `${BASE_URL}version.json`
const RELOAD_GUARD_KEY = 'petnexa:version-reload'
const RELOAD_GUARD_WINDOW_MS = 5 * 60 * 1000
const CHECK_INTERVAL_MS = 5 * 60 * 1000
const FETCH_TIMEOUT_MS = 10 * 1000

interface VersionPayload {
  version?: unknown
  buildId?: unknown
}

interface ReloadGuard {
  version: string
  at: number
}

function readReloadGuard(): ReloadGuard | null {
  try {
    const raw = sessionStorage.getItem(RELOAD_GUARD_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<ReloadGuard>
    if (typeof parsed.version !== 'string' || typeof parsed.at !== 'number') return null
    return { version: parsed.version, at: parsed.at }
  } catch {
    return null
  }
}

function writeReloadGuard(version: string) {
  try {
    sessionStorage.setItem(RELOAD_GUARD_KEY, JSON.stringify({ version, at: Date.now() }))
  } catch { /* session storage may be unavailable */ }
}

function clearReloadGuard() {
  try { sessionStorage.removeItem(RELOAD_GUARD_KEY) } catch { /* ignore */ }
}

function stripReloadParam() {
  try {
    const url = new URL(window.location.href)
    if (!url.searchParams.has('_v')) return
    url.searchParams.delete('_v')
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  } catch { /* ignore */ }
}

function reloadToVersion(version: string) {
  const url = new URL(window.location.href)
  // A fresh query string bypasses cached index.html on GitHub Pages, so the
  // reload fetches the HTML that points at the new content-hashed bundles.
  url.searchParams.set('_v', version)
  window.location.replace(url.toString())
}

export default function VersionUpdater() {
  const [state, setState] = useState<'idle' | 'updating' | 'available'>('idle')
  const [targetVersion, setTargetVersion] = useState('')

  useEffect(() => {
    if (!BUILD_ID) return
    let cancelled = false
    let checking = false
    let scheduledFor: string | null = null
    let reloadTimer: number | undefined

    const checkForUpdate = async () => {
      if (cancelled || checking) return
      checking = true
      const controller = new AbortController()
      const timeout = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
      try {
        const res = await fetch(`${VERSION_URL}?t=${Date.now()}`, {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        if (!res.ok) return
        const data = await res.json() as VersionPayload
        const remoteVersion = typeof data.version === 'string'
          ? data.version.trim()
          : typeof data.buildId === 'string' ? data.buildId.trim() : ''
        if (!remoteVersion || cancelled) return

        if (remoteVersion === BUILD_ID) {
          clearReloadGuard()
          stripReloadParam()
          if (!cancelled) {
            scheduledFor = null
            setState('idle')
          }
          return
        }

        setTargetVersion(remoteVersion)
        const guard = readReloadGuard()
        const alreadyTried = guard?.version === remoteVersion && Date.now() - guard.at < RELOAD_GUARD_WINDOW_MS
        if (alreadyTried) {
          // We already reloaded for this version and the page is still old
          // (for example a CDN/proxy served stale HTML). Ask instead of looping.
          if (!cancelled && scheduledFor !== remoteVersion) {
            setState('available')
          }
          return
        }

        if (scheduledFor === remoteVersion) return
        scheduledFor = remoteVersion
        writeReloadGuard(remoteVersion)
        if (!cancelled) setState('updating')
        reloadTimer = window.setTimeout(() => {
          if (!cancelled) reloadToVersion(remoteVersion)
        }, 900)
      } catch {
        // Offline, dev server without version.json, or aborted timeout: keep running.
      } finally {
        window.clearTimeout(timeout)
        checking = false
      }
    }

    void checkForUpdate()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void checkForUpdate()
    }
    const onFocus = () => { void checkForUpdate() }
    const onOnline = () => { void checkForUpdate() }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', onFocus)
    window.addEventListener('online', onOnline)
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void checkForUpdate()
    }, CHECK_INTERVAL_MS)

    return () => {
      cancelled = true
      window.clearTimeout(reloadTimer)
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  const manualReload = () => {
    if (!targetVersion) return
    writeReloadGuard(targetVersion)
    reloadToVersion(targetVersion)
  }

  if (state === 'idle') return null

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center px-4" role="status" aria-live="polite">
      <div className="pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-xl bg-ink-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
        {state === 'updating' ? (
          <>
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-400" />
            <span>Updating to latest version…</span>
          </>
        ) : (
          <>
            <RefreshCw className="h-4 w-4 shrink-0 text-brand-400" />
            <span>A new version is available.</span>
            <button
              type="button"
              onClick={manualReload}
              className="shrink-0 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600"
            >
              Reload
            </button>
          </>
        )}
      </div>
    </div>
  )
}
