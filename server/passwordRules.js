// Keep in sync with src/lib/password.ts so every password-setting screen enforces the same rules.
export function validatePassword(password) {
  if (typeof password !== 'string') {
    return 'Password must include at least 8 characters, a mix of upper-case and lower-case characters, at least one number, and at least one special character.'
  }
  if (password.length > 200) return 'Password is too long.'
  const missing = []
  if (password.length < 8) missing.push('at least 8 characters')
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) missing.push('a mix of upper-case and lower-case characters')
  if (!/\d/.test(password)) missing.push('at least one number')
  if (!/[^A-Za-z0-9\s]/.test(password)) missing.push('at least one special character')
  if (missing.length) return `Password must include ${missing.join(', ')}.`
  return null
}
