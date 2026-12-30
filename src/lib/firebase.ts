import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { GoogleAuthProvider, getAuth, type Auth } from 'firebase/auth'

const envValue = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

// Firebase web config is browser-safe, but it is deployment-specific. Read every
// value from VITE_FIREBASE_* env vars so no stale project keys live in source.
export const firebaseConfig = {
  apiKey: envValue(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: envValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: envValue(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: envValue(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: envValue(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: envValue(import.meta.env.VITE_FIREBASE_APP_ID),
  measurementId: envValue(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID),
}

const REQUIRED_KEYS = ['apiKey', 'authDomain', 'projectId', 'appId'] as const

export const FIREBASE_CONFIG_ERROR =
  'Firebase Authentication is not configured. Add the VITE_FIREBASE_* values to your .env or hosting environment.'

export const isFirebaseConfigured = () => REQUIRED_KEYS.every((key) => Boolean(firebaseConfig[key]))

let firebaseApp: FirebaseApp | null = null
let firebaseAuth: Auth | null = null

export function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseConfigured()) throw new Error(FIREBASE_CONFIG_ERROR)
  if (!firebaseApp) {
    firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig)
  }
  return firebaseApp
}

export function getFirebaseAuth(): Auth {
  if (!firebaseAuth) firebaseAuth = getAuth(getFirebaseApp())
  return firebaseAuth
}

// Always show the account chooser instead of silently reusing the last Google account.
export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })
