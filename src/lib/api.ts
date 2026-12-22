// All data lives in MongoDB, reached through the Node API in /server.
// Local dev default is http://localhost:4000/api. For the live site set VITE_API_URL.
import { TEST_TOKEN, localApiRequest } from './testingMode'

const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000/api').replace(/\/+$/, '')
const TOKEN_KEY = 'petnexa:token'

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
  if (!res.ok) throw new Error((data as { error?: string }).error ?? 'Something went wrong. Please try again.')
  return data as T
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  // Testing mode keeps everything on this device instead of calling MongoDB.
  if (getToken() === TEST_TOKEN) return localApiRequest<T>(path, method, body)
  let res: Response
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('Cannot reach the server. Check your internet and try again.')
  }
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
    throw new Error('Cannot reach the server. Check your internet and try again.')
  }
  return readJson<T>(res)
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.')
