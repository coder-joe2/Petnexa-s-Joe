// Roles: 'owner' (from the OWNER_EMAIL env variable), 'admin', 'user'.
const ownerEmail = () => (process.env.OWNER_EMAIL ?? '').trim().toLowerCase()

export function roleOf(user) {
  if (ownerEmail() && user?.email === ownerEmail()) return 'owner'
  return user?.role === 'admin' ? 'admin' : 'user'
}

export const withRole = (user) => ({ ...user, role: roleOf(user) })
