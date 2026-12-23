import type { User } from '../types'
import { initials } from '../lib/utils'

export default function UserAvatar({ user, className = 'h-9 w-9 text-sm' }: { user: User; className?: string }) {
  return user.avatar ? (
    <img src={user.avatar} alt={user.name} className={`${className} rounded-full object-cover`} />
  ) : (
    <span className={`${className} grid place-items-center rounded-full bg-brand-500 font-bold text-white`}>{initials(user.name)}</span>
  )
}
