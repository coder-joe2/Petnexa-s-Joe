import { Activity, CalendarDays, ClipboardList, PawPrint, QrCode, ShoppingBag, Sparkles, Syringe, Users, type LucideIcon } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import type { Route } from '../hooks/useRoute'

type Item = [LucideIcon, string, string]

const PET: Item[] = [
  [Syringe, 'Vaccine tracker', 'Booster dates and reminders.'],
  [QrCode, 'Collar QR tag', 'Finders can reach you fast.'],
  [Sparkles, 'Emotion analyzer', 'Understand your pet’s mood.'],
  [ShoppingBag, 'Pet store', 'Food, toys and care items.'],
]
const FARM: Item[] = [
  [ClipboardList, 'Animal profiles', 'Each animal and its breed.'],
  [CalendarDays, 'Farm calendar', 'Upcoming work and dates.'],
  [Activity, 'Activity records', 'Daily notes for your herd.'],
  [Users, 'Community', 'Ask and share with others.'],
]

function Chip({ icon: Icon, title, text, className }: { icon: LucideIcon; title: string; text: string; className: string }) {
  return (
    <div className={`absolute right-0 flex w-[150px] items-center gap-2 rounded-2xl bg-white p-2.5 text-[#0e2a30] shadow-xl ${className}`}>
      <span className="rounded-lg bg-[var(--a)] p-1.5"><Icon className="h-4 w-4" /></span>
      <div>
        <p className="whitespace-nowrap text-[11px] font-bold">{title}</p>
        <p className="whitespace-nowrap text-[10px] text-[#5b7a80]">{text}</p>
      </div>
    </div>
  )
}

function PetPreview() {
  return (
    <>
      <div className="absolute left-0 top-2 flex w-[132px] flex-col items-center rounded-[1.75rem] bg-white px-3 pb-3 pt-3 text-[#0e2a30] shadow-xl">
        <span className="h-3.5 w-3.5 rounded-full bg-[#0f444d]" />
        <QRCodeSVG value="https://coder-joe2.github.io/Vetzora-s-Joe/" size={96} fgColor="#0f444d" className="mt-3" />
        <p className="mt-2 text-base font-bold leading-tight">Bruno</p>
        <p className="text-[10px] text-[#5b7a80]">Scan to reach family</p>
      </div>
      <Chip icon={Sparkles} title="Mood: relaxed" text="AI reading" className="top-8" />
      <Chip icon={Syringe} title="Rabies booster" text="Due in 3 days" className="top-28" />
    </>
  )
}

function FarmPreview() {
  return (
    <>
      <div className="absolute left-0 top-2 h-[188px] w-[132px] rounded-3xl bg-white p-3 text-[#0e2a30] shadow-xl">
        <p className="text-sm font-bold">Milk record</p>
        <p className="text-[10px] text-[#5b7a80]">Sample week</p>
        <div className="mt-3 flex h-28 items-end gap-1.5">
          {[55, 70, 62, 82, 75, 96, 88].map((h, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <span style={{ height: h }} className="w-full rounded bg-gradient-to-b from-[#4e9a51] to-[#1f4a2b]" />
              <span className="text-[9px] text-[#5b7a80]">{'MTWTFSS'[i]}</span>
            </div>
          ))}
        </div>
      </div>
      <Chip icon={ClipboardList} title="Lakshmi, cow" text="Up to date" className="top-8" />
      <Chip icon={CalendarDays} title="Vet visit" text="Friday, 10:00" className="top-28" />
    </>
  )
}

const SIDES = [
  { title: 'Pet care', text: 'For dogs, cats and other companions.', items: PET, Preview: PetPreview, cta: 'Join as a pet parent',
    look: '[--a:#ff9f45] bg-[radial-gradient(circle_at_30%_35%,#17707a,#0f444d_45%,#092a31)]' },
  { title: 'Farm animal care', text: 'For cows, goats, sheep and poultry.', items: FARM, Preview: FarmPreview, cta: 'Join as a farmer',
    look: '[--a:#b9df6a] bg-[radial-gradient(circle_at_70%_35%,#3f7d46,#1f4a2b_45%,#10291a)]' },
]

export default function Home({ onNavigate }: { onNavigate: (r: Route) => void }) {
  return (
    <div className="relative flex flex-1 flex-col text-white">
      <header className="pointer-events-none absolute inset-x-0 top-4 z-20 px-4 text-center">
        <h1 className="text-xl font-extrabold sm:text-3xl lg:text-4xl">Care for every animal in your life</h1>
        <p className="mt-1 text-xs text-white/80 sm:text-base">From the pet on your sofa to the herd in your shed.</p>
      </header>
      <span className="absolute left-1/2 top-44 z-20 hidden h-14 w-14 -translate-x-1/2 place-items-center rounded-full border border-white/30 bg-[#081c20] md:grid">
        <PawPrint className="h-6 w-6" />
      </span>

      <div className="grid flex-1 grid-cols-2">
        {SIDES.map(({ title, text, items, Preview, cta, look }) => (
          <section key={title} className={`overflow-hidden px-3 pb-10 pt-28 sm:px-8 sm:pt-24 ${look}`}>
            <div className="mx-auto max-w-lg">
              <div className="relative h-[100px] md:h-[210px]">
                <div className="absolute left-1/2 top-0 h-[210px] w-72 origin-top -translate-x-1/2 scale-[0.48] md:scale-100">
                  <Preview />
                </div>
              </div>
              <div className="text-center">
                <h2 className="mt-3 flex min-h-[3.5rem] items-center justify-center text-lg font-extrabold leading-tight text-[var(--a)] sm:min-h-0 sm:text-3xl">{title}</h2>
                <p className="mt-1 min-h-[3rem] text-xs text-white/75 sm:min-h-0 sm:text-sm">{text}</p>
              </div>
              <button onClick={() => onNavigate('register')} className="mt-3 min-h-[3rem] w-full rounded-full bg-[var(--a)] px-2 py-3 text-xs font-bold text-[#081c20] transition hover:brightness-110 sm:text-sm">{cta}</button>
              <ul className="mt-5 grid gap-2 lg:grid-cols-2">
                {items.map(([Icon, name, info]) => (
                  <li key={name} className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-white/5 p-3 sm:flex-row">
                    <Icon className="h-5 w-5 shrink-0 text-[var(--a)]" />
                    <div>
                      <p className="text-xs font-bold sm:text-sm">{name}</p>
                      <p className="mt-1 hidden text-xs text-white/65 sm:block">{info}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
