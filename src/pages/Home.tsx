import { ArrowRight, Baby, Check, ChevronRight, QrCode, ShoppingBag, Sparkles, Syringe, Users, Cloud, type LucideIcon } from 'lucide-react'
import CollarTag from '../components/CollarTag'
import Reveal from '../components/Reveal'
import { useAuth } from '../context/AuthContext'
import { usePetsOptional } from '../context/PetContext'
import type { Route } from '../hooks/useRoute'
import { daysUntil, vaccineStatus } from '../lib/utils'

interface Feature { route: Route; title: string; text: string; icon: LucideIcon; span: string; tone: string; dark?: boolean }

const FEATURES: Feature[] = [
  { route: 'vaccination', title: 'Vaccination tracker', text: 'Log every shot and see what is due next. Records are saved to your account, so they are there on every device.', icon: Syringe, span: 'lg:col-span-4', tone: 'bg-leaf-100' },
  { route: 'emergency', title: 'Emergency collar QR', text: 'Print a tag that shows your contact and medical notes when someone scans it.', icon: QrCode, span: 'lg:col-span-2', tone: 'bg-brand-100' },
  { route: 'store', title: 'Pet store', text: 'Food, toys and care items in one cart.', icon: ShoppingBag, span: 'lg:col-span-2', tone: 'bg-sky-100' },
  { route: 'analyzer', title: 'AI emotion analyzer', text: 'Upload a short video and see how your pet is feeling.', icon: Sparkles, span: 'lg:col-span-2', tone: 'bg-ink-900', dark: true },
  { route: 'community', title: 'Community', text: 'Ask questions, share tips and see newborn litter alerts near you.', icon: Users, span: 'lg:col-span-2', tone: 'bg-violet-100' },
]

const STEPS = [
  ['Create your profile', 'Sign up with your details. Add your pets any time from your profile.'],
  ['Log vaccinations', 'Add past shots and upcoming boosters for each pet.'],
  ['Generate the collar QR', 'Fill in emergency contacts and download your pet\u2019s tag.'],
  ['Stay on track', 'Check your dashboard for due dates and join the community.'],
]

export default function Home({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const { user } = useAuth()
  const petCtx = usePetsOptional()
  const pets = petCtx?.pets ?? []
  const vaccines = petCtx?.vaccines ?? []
  const due = vaccines.filter((v) => !v.givenDate && daysUntil(v.dueDate) <= 14)
  const overdue = vaccines.filter((v) => vaccineStatus(v) === 'overdue').length
  const first = user?.name.split(' ')[0] ?? ''

  return (
    <>
      <section className="relative overflow-hidden bg-ink-900 text-white">
        <span className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="container-x grid items-center gap-10 py-14 lg:grid-cols-[1.2fr_1fr] lg:py-20">
          <div>
            <p className="animate-fade-up text-sm font-semibold text-brand-400">{user ? `Welcome back, ${first}` : 'Welcome to Petnexa'}</p>
            <h1 className="mt-3 animate-fade-up text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl" style={{ animationDelay: '100ms' }}>
              Your pet&rsquo;s health and safety, always with you.
            </h1>
            <p className="mt-5 max-w-xl animate-fade-up text-base text-ink-300 sm:text-lg" style={{ animationDelay: '200ms' }}>
              Track vaccinations, put an emergency QR on the collar, shop essentials and talk to other pet parents.
            </p>
            <div className="mt-8 flex animate-fade-up flex-wrap gap-3" style={{ animationDelay: '300ms' }}>
              <button onClick={() => onNavigate('vaccination')} className="btn-primary px-6 py-3">Open vaccine tracker <ArrowRight className="h-4 w-4" /></button>
              <button onClick={() => onNavigate('emergency')} className="btn border border-white/20 px-6 py-3 text-white hover:bg-white/10">Create collar QR</button>
            </div>
            <div className="mt-4 flex animate-fade-up flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold" style={{ animationDelay: '350ms' }}>
              <button onClick={() => onNavigate('features')} className="inline-flex items-center gap-1.5 text-brand-400 hover:underline">Explore features <ArrowRight className="h-4 w-4" /></button>
              <button onClick={() => onNavigate('about')} className="inline-flex items-center gap-1.5 text-ink-300 hover:text-white hover:underline">About Petnexa</button>
            </div>
            <div className="mt-8 flex animate-fade-up flex-wrap gap-x-6 gap-y-2 text-sm text-ink-300" style={{ animationDelay: '400ms' }}>
              {['Vaccine calendar', 'Free QR tag', 'Synced across devices'].map((t) => (
                <span key={t} className="flex items-center gap-2"><Check className="h-4 w-4 text-leaf-500" />{t}</span>
              ))}
            </div>
          </div>

          <div className="relative mx-auto flex w-full max-w-sm justify-center pt-2 lg:justify-end">
            <CollarTag />
            <div className="absolute -left-2 bottom-4 w-56 animate-float rounded-2xl bg-white p-3.5 text-ink-900 shadow-xl sm:-left-10">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-leaf-100 text-leaf-600"><Syringe className="h-4 w-4" /></span>
                <div>
                  <p className="text-sm font-bold">Rabies booster</p>
                  <p className="text-xs text-ink-500">Due in 3 days</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container-x -mt-6 relative z-10">
        <div className="card grid animate-fade-up gap-4 p-5 sm:grid-cols-3" style={{ animationDelay: '500ms' }}>
          {[
            ['Pets', String(pets.length), 'Add more in Add Pet', 'addpet' as Route],
            ['Vaccines due soon', String(due.length - overdue), 'Within the next 14 days', 'vaccination' as Route],
            ['Overdue', String(overdue), overdue ? 'Please book a visit' : 'You are all caught up', 'vaccination' as Route],
          ].map(([label, value, note, route]) => (
            <button key={String(label)} onClick={() => onNavigate(route as Route)} className="group flex items-center justify-between rounded-xl p-3 text-left transition hover:bg-ink-50">
              <div>
                <p className="text-sm text-ink-500">{label}</p>
                <p className="font-display text-3xl font-extrabold">{value}</p>
                <p className="text-xs text-ink-500">{note}</p>
              </div>
              <ChevronRight className="h-5 w-5 text-ink-300 transition group-hover:translate-x-1 group-hover:text-brand-500" />
            </button>
          ))}
        </div>
      </div>

      <section className="container-x pt-20">
        <Reveal>
          <h2 className="max-w-2xl text-3xl font-extrabold sm:text-4xl">Five tools, one place for your pet&rsquo;s life.</h2>
        </Reveal>
        <div className="mt-10 grid gap-4 lg:grid-cols-6">
          {FEATURES.map((f, i) => (
            <Reveal key={f.route} delay={i * 80} className={f.span}>
              <button
                onClick={() => onNavigate(f.route)}
                className={`group flex h-full min-h-[200px] w-full flex-col rounded-3xl p-6 text-left transition duration-300 hover:-translate-y-1 hover:shadow-xl ${f.tone} ${f.dark ? 'text-white' : 'text-ink-900'}`}
              >
                <span className={`grid h-11 w-11 place-items-center rounded-2xl ${f.dark ? 'bg-white/10 text-brand-400' : 'bg-white/80'}`}>
                  <f.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-xl font-bold">{f.title}</h3>
                <p className={`mt-2 max-w-md text-sm ${f.dark ? 'text-ink-300' : 'text-ink-700'}`}>{f.text}</p>
                <span className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-semibold">
                  Open <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </button>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-x pt-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
          <Reveal>
            <h2 className="text-3xl font-extrabold sm:text-4xl">Set up in a few minutes.</h2>
            <p className="mt-4 max-w-md text-ink-500">Everything you enter is saved to your account, so your records follow you to any phone or laptop.</p>
            <div className="mt-6 flex items-center gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-brand-700">
              <Cloud className="h-5 w-5 shrink-0" /> Cloud-synced: log in anywhere and your records are there.
            </div>
          </Reveal>
          <ol className="grid gap-4">
            {STEPS.map(([title, text], i) => (
              <Reveal key={title} delay={i * 90}>
                <li className="card flex gap-4 p-5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-900 font-display font-bold text-white">{i + 1}</span>
                  <div>
                    <h3 className="font-bold">{title}</h3>
                    <p className="mt-1 text-sm text-ink-500">{text}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-x pt-20">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-brand-500 p-8 text-white sm:p-12">
            <Baby className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 rotate-12 text-white/10" />
            <h2 className="max-w-xl text-3xl font-extrabold">Looking for a new family member?</h2>
            <p className="mt-3 max-w-lg text-white/90">See newborn litter alerts from owners near you, or announce your own.</p>
            <button onClick={() => onNavigate('community')} className="btn mt-6 bg-white px-6 py-3 text-brand-700 hover:-translate-y-0.5">View alerts <ArrowRight className="h-4 w-4" /></button>
          </div>
        </Reveal>
      </section>
    </>
  )
}
