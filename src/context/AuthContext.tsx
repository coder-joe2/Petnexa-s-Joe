import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PetType, User } from '../types'
import { api, errorText, getToken, setToken } from '../lib/api'
import { TEST_TOKEN } from '../lib/testingMode'
import { clearCachedAccount, readCachedUser, writeCachedUser } from '../lib/cache'
import { resetSessionSync, seedSession, startSessionSync } from '../lib/sessionSync'
import { replaceRouteUrl } from '../hooks/useRoute'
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
  /** Sends a 6-digit password reset OTP to an existing account. */
  requestPasswordReset: (email: string) => Promise<string | null>
  /** Checks the OTP with the server before showing the change-password step. */
  verifyResetOtp: (email: string, otp: string) => Promise<string | null>
  /** Updates the password, logs the user in and opens Add Pet. */
  resetPassword: (email: string, otp: string, password: string) => Promise<string | null>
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

const isUnauthorized = (e: unknown) => typeof e === 'object' && e !== null && (e as { status?: number }).status === 401

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  // Render a cached profile immediately, then validate it against MongoDB in the background.
  const [boot] = useState(() => {
    if (getToken() === null) return { user: null as User | null, loading: false }
    const cached = readCachedUser()
    return { user: cached, loading: cached === null }
  })
  const [user, setUser] = useState<User | null>(boot.user)
  const [loading, setLoading] = useState(boot.loading)

  // Restore the session from the saved token.
  useEffect(() => {
    if (getToken() === null) {
      setLoading(false)
      return
    }
    const sync = startSessionSync()
    if (!sync) {
      setLoading(false)
      return
    }
    let cancelled = false
    sync.user
      .then((fresh) => {
        if (cancelled) return
        writeCachedUser(fresh)
        setUser(fresh)
      })
      .catch((e) => {
        if (cancelled) return
        if (isUnauthorized(e)) {
          resetSessionSync()
          setToken(null)
          writeCachedUser(null)
          setUser(null)
        } else if (!readCachedUser()) {
          // No cached profile to fall back to. Stop the spinner so the user gets a
          // clear error instead of waiting forever when the API is waking up.
          setUser(null)
          toast(errorText(e), 'error')
        } else {
          toast('Showing saved data while the server reconnects.', 'error')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const startSession = (res: AuthResponse, nextRoute: 'addpet') => {
    setToken(res.token)
    seedSession(res.token, res.user)
    writeCachedUser(res.user)
    setLoading(false)
    setUser(res.user)
    replaceRouteUrl(nextRoute)
    // When already inside the authed Shell (for example a reset from Profile > Security),
    // notify the mounted router so it opens Add Pet immediately.
    window.dispatchEvent(new PopStateEvent('popstate'))
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }

  const loginTestMode = useCallback(async () => {
    try {
      setToken(TEST_TOKEN)
      // With the testing token saved, api() routes this call to localStorage.
      const testUser = await api<User>('/auth/me')
      seedSession(TEST_TOKEN, testUser)
      writeCachedUser(testUser)
      setLoading(false)
      setUser(testUser)
      replaceRouteUrl('addpet')
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
      return null
    } catch (e) {
      setToken(null)
      resetSessionSync()
      writeCachedUser(null)
      setLoading(false)
      return errorText(e)
    }
  }, [])

  const signup = useCallback(async (input: SignupInput) => {
    try {
      startSession(await api<AuthResponse>('/auth/signup', 'POST', input), 'addpet')
      return null
    } catch (e) {
      return errorText(e)
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    try {
      startSession(await api<AuthResponse>('/auth/login', 'POST', { email, password }), 'addpet')
      return null
    } catch (e) {
      return errorText(e)
    }
  }, [])

  const requestPasswordReset = useCallback(async (email: string) => {
    try {
      await api('/auth/forgot-password', 'POST', { email })
      return null
    } catch (e) {
      return errorText(e)
    }
  }, [])

  const verifyResetOtp = useCallback(async (email: string, otp: string) => {
    try {
      await api('/auth/verify-otp', 'POST', { email, otp })
      return null
    } catch (e) {
      return errorText(e)
    }
  }, [])

  const resetPassword = useCallback(async (email: string, otp: string, password: string) => {
    try {
      startSession(await api<AuthResponse>('/auth/reset-password', 'POST', { email, otp, password }), 'addpet')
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
      const optimistic = { ...user, ...body }
      setUser(optimistic)
      writeCachedUser(optimistic)
      api<User>('/auth/profile', 'PATCH', body)
        .then((saved) => {
          setUser(saved)
          writeCachedUser(saved)
        })
        .catch((e) => {
          setUser(previous)
          writeCachedUser(previous)
          toast(errorText(e), 'error')
        })
    },
    [user, toast],
  )

  const changePassword = useCallback(async (current: string, next: string) => {
    try {
      const res = await api<{ ok: boolean; token?: string }>('/auth/change-password', 'POST', { current, next })
      if (res?.token) {
        // The server rotates tokenVersion; keep this session logged in with the new token.
        setToken(res.token)
        resetSessionSync()
      }
      return null
    } catch (e) {
      return errorText(e)
    }
  }, [])

  const logout = useCallback(() => {
    setToken(null)
    resetSessionSync()
    writeCachedUser(null)
    setLoading(false)
    setUser(null)
    replaceRouteUrl('home')
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [])

  const deleteAccount = useCallback(() => {
    if (!user) return
    api('/auth/account', 'DELETE')
      .then(() => {
        try { localStorage.removeItem(`petnexa:cart:${user.id}`) } catch { /* ignore */ }
        clearCachedAccount(user.id)
        logout()
      })
      .catch((e) => toast(errorText(e), 'error'))
  }, [user, logout, toast])

  const isTesting = user !== null && getToken() === TEST_TOKEN
  const value = useMemo(
    () => ({
      user, loading, signup, login, loginTestMode, requestPasswordReset, verifyResetOtp, resetPassword,
      isTesting, changePassword, updateProfile, logout, deleteAccount,
    }),
    [
      user, loading, signup, login, loginTestMode, requestPasswordReset, verifyResetOtp, resetPassword,
      isTesting, changePassword, updateProfile, logout, deleteAccount,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
