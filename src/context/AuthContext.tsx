import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser as deleteFirebaseUser,
  getRedirectResult,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updatePassword,
  type User as FirebaseUser,
} from 'firebase/auth'
import type { PetType, SignupRole, User } from '../types'
import { ApiError, api, errorText, getToken, setToken } from '../lib/api'
import { clearCachedAccount, readCachedUser, writeCachedUser } from '../lib/cache'
import { clearNotifications, clearPreferredReminderTime, ensureWelcomeNotification } from '../lib/notifications'
import { resetSessionSync, seedSession, startSessionSync } from '../lib/sessionSync'
import { FIREBASE_CONFIG_ERROR, getFirebaseAuth, isFirebaseConfigured, googleProvider } from '../lib/firebase'
import { PASSWORD_RULES_ERROR } from '../lib/password'
import { replaceRouteUrl } from '../hooks/useRoute'
import { homeRouteFor, isAdminRole, workspaceFor } from '../lib/roles'
import { clearFarmActivityStorage } from '../lib/farmActivities'
import { useToast } from './ToastContext'

export interface SignupInput {
  email: string
  password: string
}

type EditableProfile = Partial<Pick<User, 'name' | 'phone' | 'city' | 'avatar' | 'savedAlerts' | 'accountType' | 'onboardingCompleted'>>

export interface GoogleProfileHint {
  name?: string
  phone?: string
  city?: string
  petName?: string
  petType?: PetType
  role?: SignupRole
}

interface AuthContextValue {
  user: User | null
  /** True while we check a saved login with the server on first load. */
  loading: boolean
  /** Each of these returns an error message, or null when it worked. */
  signup: (input: SignupInput) => Promise<string | null>
  login: (email: string, password: string) => Promise<string | null>
  /** Opens Google sign-in via Firebase Authentication. Login mode only accepts existing accounts. */
  loginWithGoogle: (profile?: GoogleProfileHint, options?: { signUp?: boolean }) => Promise<string | null>
  /** Sends a 6-digit password reset OTP to an existing account. */
  requestPasswordReset: (email: string) => Promise<string | null>
  /** Checks the OTP with the server before showing the change-password step. */
  verifyResetOtp: (email: string, otp: string) => Promise<string | null>
  /** Updates the password, logs the user in and opens Add Pet. */
  resetPassword: (email: string, otp: string, password: string) => Promise<string | null>
  changePassword: (current: string, next: string) => Promise<string | null>
  updateProfile: (patch: EditableProfile) => Promise<boolean>
  logout: () => void
  deleteAccount: () => void
}

export const GOOGLE_NOT_FOUND_MESSAGE = 'User not found or create a account'
const GOOGLE_PENDING_KEY = 'vetzora:google-signin-pending'
const GOOGLE_ERROR_KEY = 'vetzora:google-signin-error'
export const GOOGLE_AUTH_ERROR_EVENT = 'vetzora:google-auth-error'

export function takeStoredGoogleError(): string {
  try {
    const message = sessionStorage.getItem(GOOGLE_ERROR_KEY) ?? ''
    sessionStorage.removeItem(GOOGLE_ERROR_KEY)
    return message
  } catch {
    return ''
  }
}

function saveGooglePending(pending: { signUp: boolean; hint?: GoogleProfileHint }) {
  try { sessionStorage.setItem(GOOGLE_PENDING_KEY, JSON.stringify(pending)) } catch { /* redirect still works */ }
}

function readGooglePending(): { signUp: boolean; hint?: GoogleProfileHint } | null {
  try {
    const raw = sessionStorage.getItem(GOOGLE_PENDING_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { signUp?: unknown; hint?: GoogleProfileHint }
    return { signUp: parsed.signUp === true, hint: parsed.hint }
  } catch {
    return null
  }
}

function clearGooglePending() {
  try { sessionStorage.removeItem(GOOGLE_PENDING_KEY) } catch { /* ignore */ }
}

function saveGoogleError(message: string) {
  try { sessionStorage.setItem(GOOGLE_ERROR_KEY, message) } catch { /* ignore */ }
}

const firebaseErrorCode = (e: unknown) =>
  typeof e === 'object' && e !== null && 'code' in e ? String((e as { code?: unknown }).code ?? '') : ''

const safeSignOut = async () => {
  if (!isFirebaseConfigured()) return
  try {
    await signOut(getFirebaseAuth())
  } catch {
    /* Firebase session cleanup is best-effort */
  }
}

function firebaseErrorText(e: unknown) {
  const code = firebaseErrorCode(e)
  if (code.includes('api-key-not-valid')) {
    return 'Firebase Authentication is not configured correctly: the web API key is invalid. Check the VITE_FIREBASE_* environment variables.'
  }
  if (code === 'auth/configuration-not-found') {
    return 'Firebase Authentication is not set up for this project. Enable Google and Email/Password providers in Firebase Console.'
  }
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Log in instead.'
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/weak-password':
      return PASSWORD_RULES_ERROR
    case 'auth/user-disabled':
      return 'This account has been disabled.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again in a few minutes.'
    case 'auth/network-request-failed':
      return 'Cannot reach Firebase. Check your internet and try again.'
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Authentication.'
    case 'auth/account-exists-with-different-credential':
      return 'An account with this email already exists using another sign-in method. Try logging in with email and password.'
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups and try again.'
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled.'
    case 'auth/unauthorized-domain':
      return 'This website is not authorized in Firebase Authentication. Add it in Firebase Console > Authentication > Settings > Authorized domains.'
    default:
      return e instanceof Error ? e.message : 'Something went wrong. Please try again.'
  }
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

interface AuthResponse { token: string; user: User; created?: boolean }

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
          void safeSignOut()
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

  const startSession = useCallback((res: AuthResponse) => {
    setToken(res.token)
    seedSession(res.token, res.user)
    if (res.created) ensureWelcomeNotification(res.user.id)
    writeCachedUser(res.user)
    setLoading(false)
    setUser(res.user)
    replaceRouteUrl(homeRouteFor(res.user))
    // When already inside the authed Shell (for example a reset from Profile > Security),
    // notify the mounted router so it opens the role's home page immediately.
    window.dispatchEvent(new PopStateEvent('popstate'))
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [])

  const exchangeFirebase = useCallback(async (fbUser: FirebaseUser, extra: Record<string, unknown> = {}) => {
    const idToken = await fbUser.getIdToken()
    return api<AuthResponse>('/auth/firebase', 'POST', { idToken, ...extra })
  }, [])

  // Completes the Google redirect flow when popups are blocked and the page reloads.
  useEffect(() => {
    if (!isFirebaseConfigured()) return
    let cancelled = false
    let auth: ReturnType<typeof getFirebaseAuth>
    try {
      auth = getFirebaseAuth()
    } catch (e) {
      toast(firebaseErrorText(e), 'error')
      return
    }
    getRedirectResult(auth)
      .then(async (result) => {
        if (cancelled || !result?.user) return
        const pending = readGooglePending()
        clearGooglePending()
        setLoading(true)
        try {
          const extra: Record<string, unknown> = { signUp: pending?.signUp === true }
          const hint = pending?.hint
          if (hint?.name?.trim()) extra.name = hint.name.trim()
          if (hint?.phone?.trim()) extra.phone = hint.phone.trim()
          if (hint?.city?.trim()) extra.city = hint.city.trim()
          if (hint?.petName?.trim()) extra.petName = hint.petName.trim()
          if (hint?.petType) extra.petType = hint.petType
          if (hint?.role) extra.role = hint.role
          const res = await exchangeFirebase(result.user, extra)
          if (!cancelled) startSession(res)
        } catch (e) {
          if (!cancelled) {
            await safeSignOut()
            const message = errorText(e)
            saveGoogleError(message)
            window.dispatchEvent(new CustomEvent(GOOGLE_AUTH_ERROR_EVENT, { detail: message }))
            toast(message, 'error')
          }
        } finally {
          if (!cancelled) setLoading(false)
        }
      })
      .catch((e) => {
        if (!cancelled) toast(firebaseErrorText(e), 'error')
      })
    return () => { cancelled = true }
  }, [exchangeFirebase, startSession, toast])

  const signup = useCallback(async (input: SignupInput) => {
    const cleanEmail = input.email.trim().toLowerCase()
    if (!isFirebaseConfigured()) return FIREBASE_CONFIG_ERROR
    let fbUser: FirebaseUser | null = null
    try {
      const credential = await createUserWithEmailAndPassword(getFirebaseAuth(), cleanEmail, input.password)
      fbUser = credential.user
      // Sign-up stays minimal: name, role, phone and city are collected in onboarding.
      const res = await exchangeFirebase(fbUser, {
        password: input.password,
        signUp: true,
      })
      // A brand-new Firebase email/password signup always gets the in-app welcome greeting.
      ensureWelcomeNotification(res.user.id)
      startSession(res)
      return null
    } catch (e) {
      if (fbUser) {
        // A rejected signup (for example an existing local account) must not leave a
        // duplicate Firebase email/password account behind.
        if (e instanceof ApiError && e.status >= 400 && e.status < 500) {
          await deleteFirebaseUser(fbUser).catch(() => {})
        }
        await safeSignOut()
        return e instanceof ApiError ? errorText(e) : firebaseErrorText(e)
      }
      return firebaseErrorText(e)
    }
  }, [exchangeFirebase, startSession])

  const login = useCallback(async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase()
    try {
      // Firebase Email/Password is the primary login for new accounts.
      const credential = await signInWithEmailAndPassword(getFirebaseAuth(), cleanEmail, password)
      try {
        const res = await exchangeFirebase(credential.user, { password })
        startSession(res)
        return null
      } catch (e) {
        // The API rejects a stale Firebase password after an in-app OTP reset, so never
        // fall back using that same rejected password.
        await safeSignOut()
        return errorText(e)
      }
    } catch (e) {
      const code = firebaseErrorCode(e)
      if (code === 'auth/invalid-email') return 'Enter a valid email address.'
      if (code === 'auth/too-many-requests') return firebaseErrorText(e)

      // Fallback for older local MongoDB accounts and for passwords changed through the
      // custom OTP reset flow (which updates the API's bcrypt hash).
      try {
        const res = await api<AuthResponse>('/auth/login', 'POST', { email: cleanEmail, password })
        await safeSignOut()
        startSession(res)
        return null
      } catch (apiErr) {
        return errorText(apiErr)
      }
    }
  }, [exchangeFirebase, startSession])

  const finishGoogleSignIn = useCallback(async (fbUser: FirebaseUser, hint: GoogleProfileHint | undefined, signUp: boolean) => {
    try {
      const extra: Record<string, unknown> = { signUp }
      if (hint?.name?.trim()) extra.name = hint.name.trim()
      if (hint?.phone?.trim()) extra.phone = hint.phone.trim()
      if (hint?.city?.trim()) extra.city = hint.city.trim()
      if (hint?.petName?.trim()) extra.petName = hint.petName.trim()
      if (hint?.petType) extra.petType = hint.petType
      if (hint?.role) extra.role = hint.role
      const res = await exchangeFirebase(fbUser, extra)
      startSession(res)
      return null
    } catch (e) {
      await safeSignOut()
      return errorText(e)
    }
  }, [exchangeFirebase, startSession])

  const loginWithGoogle = useCallback(async (hint?: GoogleProfileHint, options?: { signUp?: boolean }) => {
    const signUp = options?.signUp === true
    if (!isFirebaseConfigured()) return FIREBASE_CONFIG_ERROR
    try {
      const credential = await signInWithPopup(getFirebaseAuth(), googleProvider)
      return finishGoogleSignIn(credential.user, hint, signUp)
    } catch (e) {
      const code = firebaseErrorCode(e)
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          saveGooglePending({ signUp, hint })
          await signInWithRedirect(getFirebaseAuth(), googleProvider)
          return null
        } catch (redirectErr) {
          clearGooglePending()
          return firebaseErrorText(redirectErr)
        }
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return firebaseErrorText(e)
      }
      return firebaseErrorText(e)
    }
  }, [finishGoogleSignIn])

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
      const res = await api<AuthResponse>('/auth/reset-password', 'POST', { email, otp, password })
      // The custom OTP reset changes the API password; sign out any stale Firebase session.
      await safeSignOut()
      startSession(res)
      return null
    } catch (e) {
      return errorText(e)
    }
  }, [startSession])

  const updateProfile = useCallback(
    async (patch: EditableProfile) => {
      if (!user) return false
      const body = { ...patch }
      if ('avatar' in patch && !patch.avatar) body.avatar = '' // empty string clears the photo
      const nextAccountType = patch.accountType
      const previous = user
      const optimistic: User = {
        ...user,
        ...body,
        ...(nextAccountType
          ? { accountType: nextAccountType, role: isAdminRole(user) ? user.role : nextAccountType }
          : {}),
      }
      setUser(optimistic)
      writeCachedUser(optimistic)
      try {
        const saved = await api<User>('/auth/profile', 'PATCH', body)
        // Keep requested values if an older server omits the newly added fields.
        const normalized: User = {
          ...saved,
          ...(nextAccountType && !saved.accountType
            ? { accountType: nextAccountType, role: isAdminRole(saved) ? saved.role : nextAccountType }
            : {}),
          ...(typeof patch.onboardingCompleted === 'boolean' && typeof saved.onboardingCompleted !== 'boolean'
            ? { onboardingCompleted: patch.onboardingCompleted }
            : {}),
        }
        setUser(normalized)
        writeCachedUser(normalized)
        if (workspaceFor(previous) !== workspaceFor(normalized)) {
          replaceRouteUrl(homeRouteFor(normalized))
          window.dispatchEvent(new PopStateEvent('popstate'))
          window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
        }
        return true
      } catch (e) {
        setUser(previous)
        writeCachedUser(previous)
        toast(errorText(e), 'error')
        return false
      }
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
      setUser((u) => {
        if (!u) return u
        const fresh = { ...u, mustChangePassword: false }
        writeCachedUser(fresh)
        return fresh
      })
      // Best-effort sync with Firebase Email/Password. If Firebase is out of sync (for
      // example after an OTP reset), the API bcrypt hash remains authoritative and
      // /api/auth/firebase rejects stale Firebase passwords on the next login.
      if (isFirebaseConfigured()) {
        try {
          const fbUser = getFirebaseAuth().currentUser
          const fbEmail = fbUser?.email ?? user?.email
          if (fbUser && fbEmail) {
            await reauthenticateWithCredential(fbUser, EmailAuthProvider.credential(fbEmail, current))
            await updatePassword(fbUser, next)
          }
        } catch {
          /* keep the successful API password change */
        }
      }
      return null
    } catch (e) {
      return errorText(e)
    }
  }, [user])

  const logout = useCallback(() => {
    void safeSignOut()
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
        if (isFirebaseConfigured()) {
          try {
            const fbUser = getFirebaseAuth().currentUser
            if (fbUser) {
              void deleteFirebaseUser(fbUser)
                .catch(() => {})
                .finally(() => { void safeSignOut() })
            }
          } catch {
            /* account deletion on the API succeeded */
          }
        }
        try { localStorage.removeItem(`vetzora:cart:${user.id}`) } catch { /* ignore */ }
        clearFarmActivityStorage(user.id)
        clearNotifications(user.id)
        clearPreferredReminderTime(user.id)
        clearCachedAccount(user.id)
        logout()
      })
      .catch((e) => toast(errorText(e), 'error'))
  }, [user, logout, toast])

  const value = useMemo(
    () => ({
      user, loading, signup, login, loginWithGoogle, requestPasswordReset, verifyResetOtp, resetPassword,
      changePassword, updateProfile, logout, deleteAccount,
    }),
    [
      user, loading, signup, login, loginWithGoogle, requestPasswordReset, verifyResetOtp, resetPassword,
      changePassword, updateProfile, logout, deleteAccount,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
