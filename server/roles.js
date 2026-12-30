// Roles: 'owner' (from the OWNER_EMAIL env variable), 'admin', 'farmer', 'pet_owner'.
// Legacy 'user' accounts are treated as pet owners.
const ownerEmail = () => (process.env.OWNER_EMAIL ?? '').trim().toLowerCase()

/** Active workspace: Pet Owner or Farmer. Admin/owner privilege is tracked separately. */
export function accountTypeOf(user) {
  if (user?.accountType === 'farmer' || user?.accountType === 'pet_owner') return user.accountType
  return user?.role === 'farmer' ? 'farmer' : 'pet_owner'
}

export function roleOf(user) {
  if (ownerEmail() && user?.email === ownerEmail()) return 'owner'
  if (user?.role === 'admin') return 'admin'
  return accountTypeOf(user)
}

export const withRole = (user) => ({
  ...user,
  role: roleOf(user),
  accountType: accountTypeOf(user),
  // Older accounts predate onboarding and should not be forced through it again.
  onboardingCompleted: user?.onboardingCompleted !== false,
})

/** Only lets signup choose one of the two public workspaces. */
export function signupRole(value) {
  if (value === 'farmer') return 'farmer'
  if (value === 'pet_owner') return 'pet_owner'
  return null
}
