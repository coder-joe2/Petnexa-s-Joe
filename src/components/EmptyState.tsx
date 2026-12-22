import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props { icon: LucideIcon; title: string; text: string; action?: ReactNode }

export default function EmptyState({ icon: Icon, title, text, action }: Props) {
  return (
    <div className="card flex animate-fade-up flex-col items-center px-6 py-14 text-center">
      <span className="relative mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-brand-100 text-brand-600">
        <span className="absolute inset-0 animate-ring-pulse rounded-2xl bg-brand-500/30" />
        <Icon className="relative h-8 w-8" />
      </span>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-ink-500">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
