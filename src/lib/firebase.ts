import { getApp, getApps, initializeApp } from 'firebase/app'
import { GoogleAuthProvider, getAuth } from 'firebase/auth'

// Firebase web config is browser-safe (it is not a server secret). Values can be
// overridden per deployment with VITE_FIREBASE_* variables in the root .env.
export const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim() || 'AIzaSyARl3wvs3ztJPcFi5F_HRMdlsf7KdRhv3s',
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim() || 'petnexa-s.firebaseapp.com',
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim() || 'petnexa-s',
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined)?.trim() || 'petnexa-s.firebasestorage.app',
  messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined)?.trim() || '982976981731',
  appId: (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined)?.trim() || '1:982976981731:web:9ac2b0a25949796046b3d6',
  measurementId: (import.meta.env.VITE_FIREBASE_MEASUREMENT_ID as string | undefined)?.trim() || 'G-5B0DMH90BK',
}

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig)
export const firebaseAuth = getAuth(firebaseApp)

// Always show the account chooser instead of silently reusing the last Google account.
export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })
