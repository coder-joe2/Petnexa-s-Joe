// Roles: 'owner' (from the OWNER_EMAIL env variable), 'admin', 'farmer', 'pet_owner'.
// Legacy 'user' accounts are treated as pet owners.
const ownerEmail = () => (process.env.OWNER_EMAIL ?? '').trim().toLowerCase()

export function roleOf(user) {
  if (ownerEmail() && user?.email === ownerEmail()) return 'owner'
  if (user?.role === 'admin') return 'admin'
  if (user?.role === 'farmer') return 'farmer'
  return 'pet_owner'
}

export const withRole = (user) => ({ ...user, role: roleOf(user) })

/** Only lets signup choose one of the two public workspaces. */
export function signupRole(value) {
  if (value === 'farmer') return 'farmer'
  if (value === 'pet_owner') return 'pet_owner'
  return null
}
