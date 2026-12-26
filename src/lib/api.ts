// All data lives in MongoDB, reached through the Node API in /server.
// Local dev default is http://localhost:4000/api. For the live site set VITE_API_URL.
import { TEST_TOKEN, localApiRequest } from './testingMode'

const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000/api').replace(/\/+$/, '')
const TOKEN_KEY = 'petnexa:token'
const REQUEST_TIMEOUT_MS = 20000

export class ApiError extends Error {
  status: number
  constructor(message: string, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
}

export const setToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch { /* storage blocked: user will need to log in again next visit */ }
}

const authHeaders = (): Record<string, string> => {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function readJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const serverMessage = (data as { error?: string }).error
    const waking = res.status === 502 || res.status === 503 || res.status === 504
    const message = serverMessage ?? (waking
      ? 'The server is waking up. Please try again in a moment.'
      : 'Something went wrong. Please try again.')
    throw new ApiError(message, res.status)
  }
  return data as T
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController()
  let timedOut = false
  const timer = globalThis.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } catch (err) {
    if (timedOut) throw new ApiError('The server is taking too long to respond. Please try again in a moment.')
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError('Cannot reach the server. Check your internet and try again.')
  } finally {
    globalThis.clearTimeout(timer)
  }
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  // Testing mode keeps everything on this device instead of calling MongoDB.
  if (getToken() === TEST_TOKEN) return localApiRequest<T>(path, method, body)
  const res = await fetchWithTimeout(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return readJson<T>(res)
}

/** POST a multipart form (for example an uploaded video). The browser sets the boundary header. */
export async function apiForm<T>(path: string, form: FormData, signal?: AbortSignal): Promise<T> {
  if (getToken() === TEST_TOKEN) {
    throw new Error('AI features need a real account, so they are not available in testing mode.')
  }
  let res: Response
  try {
    res = await fetch(BASE + path, {
      method: 'POST',
      headers: authHeaders(),
      body: form,
      signal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError('Cannot reach the server. Check your internet and try again.')
  }
  return readJson<T>(res)
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.')
