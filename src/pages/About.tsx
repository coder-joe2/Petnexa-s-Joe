import { CalendarDays, ClipboardList, PawPrint, QrCode, Sparkles, Syringe, Users, type LucideIcon } from 'lucide-react'
import type { Route } from '../hooks/useRoute'

const GROUPS: [string, [LucideIcon, string, string][]][] = [
  ['Why Vetzora', [
    [ClipboardList, 'Records get lost', 'A vaccine card is misplaced or a care date slips by, for a pet or a farm animal.'],
    [QrCode, 'Help comes late', 'A lost pet is found, but nobody knows whom to call.'],
    [PawPrint, 'One place for all', 'Vetzora keeps each animal’s details, dates and notes together.'],
  ]],
  ['How it works', [
    [Users, '1. Create your account', 'Choose pet parent or farmer.'],
    [PawPrint, '2. Add your animals', 'Save name, type, breed and key details.'],
    [CalendarDays, '3. Keep records current', 'Track care dates and check what comes next.'],
  ]],
  ['What we stand for', [
    [Sparkles, 'Clarity', 'Important details are easy to find, even when you are worried.'],
    [Syringe, 'Responsibility', 'Timely care and up to date records protect animals.'],
    [Users, 'Community', 'One person’s experience can help many others.'],
  ]],
]

export default function About(_: { onNavigate: (r: Route) => void }) {
  return (
    <div className="flex-1 bg-[radial-gradient(circle_at_15%_12%,#17707a,transparent_45%),radial-gradient(circle_at_90%_55%,#3f7d46aa,transparent_45%)] bg-[#0a2a30] px-4 py-12 text-white sm:px-8">
      <header className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-extrabold sm:text-5xl">About Vetzora</h1>
        <p className="mt-4 leading-relaxed text-white/80">One place for the health and daily care of the animals who depend on you, at home and on the farm.</p>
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
