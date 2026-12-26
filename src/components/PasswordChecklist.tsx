import { Check } from 'lucide-react'
import { PASSWORD_RULES } from '../lib/password'

export default function PasswordChecklist({ value, className = '' }: { value: string; className?: string }) {
  return (
    <div className={`rounded-xl border border-ink-100 bg-ink-50/60 p-3 ${className}`} aria-label="Password requirements">
      <p className="text-xs font-semibold text-ink-700">Password must include:</p>
      <ul className="mt-2 grid gap-1.5">
        {PASSWORD_RULES.map((rule) => {
          const met = rule.test(value)
          return (
            <li key={rule.key} className={`flex items-center gap-2 text-xs transition-colors ${met ? 'text-leaf-600' : 'text-ink-500'}`}>
              <span
                className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${met ? 'border-leaf-500 bg-leaf-100 text-leaf-600' : 'border-ink-200 bg-white text-transparent'}`}
                aria-hidden="true"
              >
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              <span>{rule.label}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
