import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PetType, User } from '../types'
import { api, errorText, getToken, setToken } from '../lib/api'
import { TEST_TOKEN } from '../lib/testingMode'
import { useToast } from './ToastContext'

export interface SignupInput {
  name: string
  email: string
  phone: string
  city: string
  password: string
  petName?: string
  petType?: PetType
}

type EditableProfile = Partial<Pick<User, 'name' | 'phone' | 'city' | 'avatar' | 'savedAlerts'>>

interface AuthContextValue {
  user: User | null
  /** True while we check a saved login with the server on first load. */
  loading: boolean
  /** Each of these returns an error message, or null when it worked. */
  signup: (input: SignupInput) => Promise<string | null>
  login: (email: string, password: string) => Promise<string | null>
  /** Logs in instantly to a browser-only testing account; its data never leaves this device. */
  loginTestMode: () => Promise<string | null>
  /** True while a testing-mode account is logged in. */
  isTesting: boolean
  changePassword: (current: string, next: string) => Promise<string | null>
  updateProfile: (patch: EditableProfile) => void
  logout: () => void
  deleteAccount: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

interface AuthResponse { token: string; user: User }

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => getToken() !== null)

  // Restore the session from the saved token.
  useEffect(() => {
    if (!getToken()) return
    api<User>('/auth/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setLoading(false))
  }, [])

  const startSession = (res: AuthResponse, nextRoute: string) => {
    setToken(res.token)
    setUser(res.user)
    window.location.hash = nextRoute
  }

  const loginTestMode = useCallback(async () => {
    try {
      setToken(TEST_TOKEN)
      // With the testing token saved, api() routes this call to localStorage.
      setUser(await api<User>('/auth/me'))
      setLoading(false)
      window.location.hash = '/addpet'
      return null
    } catch (e) {
      setToken(null)
      setLoading(false)
      return errorText(e)
    }
  }, [])

  const signup = useCallback(async (input: SignupInput) => {
    try {
      startSession(await api<AuthResponse>('/auth/signup', 'POST', input), '/addpet')
      return null
    } catch (e) {
      return errorText(e)
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    try {
      startSession(await api<AuthResponse>('/auth/login', 'POST', { email, password }), '/addpet')
      return null
    } catch (e) {
      return errorText(e)
    }
  }, [])

  const updateProfile = useCallback(
    (patch: EditableProfile) => {
      if (!user) return
      const body = { ...patch }
      if ('avatar' in patch && !patch.avatar) body.avatar = '' // empty string clears the photo
      const previous = user
      setUser({ ...user, ...body })
      api<User>('/auth/profile', 'PATCH', body)
        .then(setUser)
        .catch((e) => { setUser(previous); toast(errorText(e), 'error') })
    },
    [user, toast],
  )

  const changePassword = useCallback(async (current: string, next: string) => {
    try {
      await api('/auth/change-password', 'POST', { current, next })
      return null
    } catch (e) {
      return errorText(e)
    }
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    window.location.hash = ''
  }, [])

  const deleteAccount = useCallback(() => {
    if (!user) return
    api('/auth/account', 'DELETE')
      .then(() => {
        try { localStorage.removeItem(`petnexa:cart:${user.id}`) } catch { /* ignore */ }
        logout()
      })
      .catch((e) => toast(errorText(e), 'error'))
  }, [user, logout, toast])

  const isTesting = user !== null && getToken() === TEST_TOKEN
  const value = useMemo(
    () => ({ user, loading, signup, login, loginTestMode, isTesting, changePassword, updateProfile, logout, deleteAccount }),
    [user, loading, signup, login, loginTestMode, isTesting, changePassword, updateProfile, logout, deleteAccount],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
