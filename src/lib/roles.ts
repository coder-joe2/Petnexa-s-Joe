import type { User } from '../types'
import type { Route } from '../hooks/useRoute'

export type Workspace = 'pet_owner' | 'farmer'

export const isAdminRole = (user?: User | null) =>
  user?.role === 'admin' || user?.role === 'owner'

export const isFarmer = (user?: User | null) => user?.role === 'farmer'

export const workspaceFor = (user?: User | null): Workspace =>
  isFarmer(user) ? 'farmer' : 'pet_owner'

/** The first page a signed-in account should open. */
export const homeRouteFor = (user?: User | null): Route =>
  isFarmer(user) ? 'farm-addpet' : 'addpet'

const PET_OWNER_ONLY: Route[] = ['addpet', 'vaccination', 'emergency', 'store', 'analyzer']
const FARMER_ONLY: Route[] = ['farm-addpet', 'calendar', 'activity']
const SHARED: Route[] = ['community', 'profile', 'features', 'about', 'privacy-policy']

/**
 * Strict role isolation for signed-in pages. Pet owners never see farmer routes
 * and farmers never see pet-owner-only routes. Admin/owner accounts keep the
 * admin panel privilege.
 */
export function canAccessRoute(user: User | null | undefined, route: Route): boolean {
  if (route === 'admin') return isAdminRole(user)
  if (isFarmer(user)) return FARMER_ONLY.includes(route) || SHARED.includes(route)
  if (FARMER_ONLY.includes(route)) return false
  return PET_OWNER_ONLY.includes(route) || SHARED.includes(route)
}
