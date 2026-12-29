import type { Pet, SignupRole, User } from '../types'
import type { Route } from '../hooks/useRoute'
import { FARM_PET_TYPES } from '../data'

export type Workspace = SignupRole

export const isAdminRole = (user?: User | null) =>
  user?.role === 'admin' || user?.role === 'owner'

/** Active workspace. Admin/owner privilege lives in role and is never overwritten by switching. */
export const workspaceFor = (user?: User | null): Workspace => {
  if (user?.accountType === 'farmer' || user?.accountType === 'pet_owner') return user.accountType
  return user?.role === 'farmer' ? 'farmer' : 'pet_owner'
}

export const isFarmer = (user?: User | null) => workspaceFor(user) === 'farmer'

/** Which workspace a profile belongs to; older records without workspace fall back to their type. */
export const petWorkspace = (pet: Pick<Pet, 'workspace' | 'type'>): Workspace => {
  if (pet.workspace === 'farmer' || pet.workspace === 'pet_owner') return pet.workspace
  return FARM_PET_TYPES.includes(pet.type) && pet.type !== 'Rabbit' ? 'farmer' : 'pet_owner'
}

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
