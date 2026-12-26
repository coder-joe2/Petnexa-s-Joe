export interface PasswordRule {
  key: 'length' | 'case' | 'number' | 'special'
  label: string
  test: (value: string) => boolean
}

export const PASSWORD_RULES: PasswordRule[] = [
  {
    key: 'length',
    label: 'At least 8 characters',
    test: (value) => value.length >= 8,
  },
  {
    key: 'case',
    label: 'A mix of upper-case and lower-case characters',
    test: (value) => /[a-z]/.test(value) && /[A-Z]/.test(value),
  },
  {
    key: 'number',
    label: 'At least one number',
    test: (value) => /\d/.test(value),
  },
  {
    key: 'special',
    label: 'At least one special character (e.g., - ! & *)',
    test: (value) => /[^A-Za-z0-9\s]/.test(value),
  },
]

export const PASSWORD_RULES_ERROR =
  'Password must include at least 8 characters, a mix of upper-case and lower-case characters, at least one number, and at least one special character.'

export function isStrongPassword(value: string) {
  return PASSWORD_RULES.every((rule) => rule.test(value))
}
