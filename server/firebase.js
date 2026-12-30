import { getApp, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

// Verifying a Firebase ID token only needs the project ID (Google publishes the
// token-signing certificates), so no service-account key has to be stored here.
// Read it from the environment so a stale project ID is never baked into source.
export const isFirebaseAdminConfigured = () => Boolean((process.env.FIREBASE_PROJECT_ID ?? '').trim())

function firebaseAdminAuth() {
  const projectId = (process.env.FIREBASE_PROJECT_ID ?? '').trim()
  if (!projectId) throw new Error('Firebase project ID is not configured. Set FIREBASE_PROJECT_ID on the API server.')
  const app = getApps().length ? getApp() : initializeApp({ projectId })
  return getAuth(app)
}

export function verifyFirebaseIdToken(idToken) {
  return firebaseAdminAuth().verifyIdToken(idToken)
}
