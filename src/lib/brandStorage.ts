const LEGACY_PREFIX = 'petnexa:'
const BRAND_PREFIX = 'vetzora:'

/**
 * One-time copy of old browser keys so existing logins, caches, carts and
 * reminders keep working after the Vetzora rebrand. New keys use vetzora:*.
 */
export function migrateLegacyStorage() {
  if (typeof window === 'undefined') return
  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      const legacyKeys: string[] = []
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i)
        if (key?.startsWith(LEGACY_PREFIX)) legacyKeys.push(key)
      }
      for (const key of legacyKeys) {
        const next = `${BRAND_PREFIX}${key.slice(LEGACY_PREFIX.length)}`
        try {
          if (storage.getItem(next) === null) storage.setItem(next, storage.getItem(key) ?? '')
          storage.removeItem(key)
        } catch {
          /* keep going if one key cannot be moved */
        }
      }
    } catch {
      /* storage blocked: nothing to migrate */
    }
  }
}
