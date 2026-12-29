import { PawPrint, Sprout } from 'lucide-react'
import type { SignupRole } from '../types'

const ROLE_OPTIONS: { value: SignupRole; label: string; hint: string; icon: typeof PawPrint }[] = [
  { value: 'pet_owner', label: 'Pet Owner', hint: 'Dogs, cats & small pets', icon: PawPrint },
  { value: 'farmer', label: 'Farmer', hint: 'Milk, eggs & livestock', icon: Sprout },
]

interface Props {
  value: SignupRole | ''
  onChange: (role: SignupRole) => void
  label: string
  labelId: string
  error?: string
  errorId?: string
  required?: boolean
  disabled?: boolean
  className?: string
}

/** Shared Pet Owner / Farmer selector used on Sign Up and Profile > Account. */
export default function AccountTypeSelector({
  value,
  onChange,
  label,
  labelId,
  error,
  errorId,
  required = false,
  disabled = false,
  className = '',
}: Props) {
  return (
    <div className={`grid gap-2 ${className}`}>
      <p id={labelId} className="text-sm font-semibold text-ink-800">
        {label}{required && <> <span className="text-red-500" aria-hidden>*</span></>}
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-required={required || undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error && errorId ? errorId : undefined}
        className="grid grid-cols-2 gap-3"
      >
        {ROLE_OPTIONS.map(({ value: option, label: optionLabel, hint, icon: Icon }) => {
          const selected = value === option
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option)}
              disabled={disabled}
              className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
                selected
                  ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/20'
                  : 'border-ink-200 bg-white hover:border-brand-300 hover:bg-ink-50'
              }`}
            >
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${selected ? 'bg-brand-500 text-white' : 'bg-ink-50 text-ink-600'}`}>
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-ink-900">{optionLabel}</span>
                <span className="block text-xs leading-snug text-ink-500">{hint}</span>
              </span>
            </button>
          )
        })}
      </div>
      {error && errorId && (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
