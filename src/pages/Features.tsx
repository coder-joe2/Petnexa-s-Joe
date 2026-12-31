import { Activity, CalendarDays, ClipboardList, PawPrint, QrCode, ShoppingBag, Sparkles, Syringe, Users, type LucideIcon } from 'lucide-react'
import type { Route } from '../hooks/useRoute'

const GROUPS: [string, [LucideIcon, string, string][]][] = [
  ['Health and safety', [
    [Syringe, 'Vaccine tracker', 'Past shots, upcoming boosters and due status for pets.'],
    [QrCode, 'Collar QR tag', 'A finder scans a pet’s tag to reach you.'],
    [Sparkles, 'AI emotion analyzer', 'A guide to your pet’s mood, not a diagnosis.'],
  ]],
  ['Records and planning', [
    [ClipboardList, 'Animal profiles', 'Each pet or farm animal with its breed and details.'],
    [CalendarDays, 'Farm calendar', 'See upcoming farm work and care dates.'],
    [Activity, 'Activity tracker', 'Record daily farm activities.'],
  ]],
  ['For everyone', [
    [Users, 'Community', 'Ask questions and share what worked.'],
    [PawPrint, 'Ask Vetzora', 'A chat assistant for quick questions.'],
    [ShoppingBag, 'Pet store', 'Food, toys and care items in one cart.'],
  ]],
]

export default function Features(_: { onNavigate: (r: Route) => void }) {
  return (
    <div className="flex-1 bg-[radial-gradient(circle_at_15%_12%,#17707a,transparent_45%),radial-gradient(circle_at_90%_55%,#3f7d46aa,transparent_45%)] bg-[#0a2a30] px-4 py-12 text-white sm:px-8">
      <header className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-extrabold sm:text-5xl">Features for pets and farm animals</h1>
        <p className="mt-4 leading-relaxed text-white/80">Tools to look after your pets and farm animals, all in one account.</p>
      </header>
      {GROUPS.map(([heading, cards]) => (
        <section key={heading} className="mx-auto mt-12 max-w-6xl">
          <h2 className="text-center text-2xl font-extrabold">{heading}</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {cards.map(([Icon, label, text], i) => (
              <div key={label} className="rounded-2xl border border-white/15 bg-white/5 p-6">
                <span className={`inline-flex rounded-xl p-2.5 text-[#0e2a30] ${i === 1 ? 'bg-[#b9df6a]' : 'bg-[#ff9f45]'}`}>
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-lg font-bold">{label}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{text}</p>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
