import { PawPrint } from 'lucide-react'

export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500 text-white shadow-lg shadow-brand-500/30">
        <PawPrint className="h-5 w-5" />
      </span>
      <span className={`font-display text-xl font-extrabold ${light ? 'text-white' : 'text-ink-900'}`}>Petnexa</span>
    </span>
  )
}
