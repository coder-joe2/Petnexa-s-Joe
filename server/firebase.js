import { initializeApp, getApps } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

// Verifying a Firebase ID token only needs the project ID (Google publishes the
// token-signing certificates), so no service-account key has to be stored here.
const projectId = (process.env.FIREBASE_PROJECT_ID || 'petnexa-s').trim()

if (!getApps().length) {
  initializeApp({ projectId })
}

export function verifyFirebaseIdToken(idToken) {
  return getAuth().verifyIdToken(idToken)
}
