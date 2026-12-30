import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'
import { isFarmer } from '../lib/roles'

interface Props { icon: LucideIcon; title: string; subtitle: string; action?: ReactNode }

export default function PageHeader({ icon: Icon, title, subtitle, action }: Props) {
  const { user } = useAuth()
  const farmer = isFarmer(user)
  return (
    <div className="mb-8 flex animate-fade-up flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-4">
        <span
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${
            farmer
              ? 'bg-brand-600 text-white shadow-lg shadow-brand-500/25'
              : 'bg-ink-900 text-brand-400'
          }`}
        >
          <Icon className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
          <p className="mt-1 max-w-xl text-sm text-ink-500 sm:text-base">{subtitle}</p>
        </div>
      </div>
      {action}
    </div>
  )
}
