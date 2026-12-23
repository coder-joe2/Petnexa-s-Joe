import type { ReactNode } from 'react'

interface Props { label: string; error?: string; hint?: string; children: ReactNode; className?: string }

export default function Field({ label, error, hint, children, className = '' }: Props) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
    </label>
  )
}
