import { ArrowRight, Check, Cloud, LayoutGrid, QrCode, ShoppingBag, Sparkles, Syringe, Users, WifiOff, type LucideIcon } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Reveal from '../components/Reveal'
import type { Route } from '../hooks/useRoute'

interface Feature {
  route: Route
  title: string
  text: string
  points: string[]
  icon: LucideIcon
  tone: string
  dark?: boolean
}

const FEATURES: Feature[] = [
  {
    route: 'vaccination',
    title: 'Vaccination tracker',
    text: 'Log every shot and see what is due next. Records are saved to your account, so they are there on every device.',
    points: ['Due and overdue reminders', 'Calendar view for each pet', 'Quick add for common vaccines'],
    icon: Syringe,
    tone: 'bg-leaf-100',
  },
  {
    route: 'emergency',
    title: 'Emergency collar QR',
    text: 'Print a tag that shows your contact and medical notes when someone scans it.',
    points: ['Your phone and alternate contact', 'Vet details and medical notes', 'One tap download as PNG'],
    icon: QrCode,
    tone: 'bg-brand-100',
  },
  {
    route: 'analyzer',
    title: 'AI emotion analyzer',
    text: 'Upload a short video and see how your pet is feeling.',
    points: ['Simple emotion summary', 'Confidence score and clues', 'Care tips based on the result'],
    icon: Sparkles,
    tone: 'bg-ink-900',
    dark: true,
  },
  {
    route: 'community',
    title: 'Community',
    text: 'Ask questions, share tips and see newborn litter alerts near you.',
    points: ['Posts and comments from pet parents', 'Newborn litter alerts in your city', 'Save the alerts you follow'],
    icon: Users,
    tone: 'bg-violet-100',
  },
  {
    route: 'store',
    title: 'Pet store',
    text: 'Food, toys and care items in one cart.',
    points: ['Everyday food and treats', 'Toys, beds and wear items', 'Cart saved to your account'],
    icon: ShoppingBag,
    tone: 'bg-sky-100',
  },
]

export default function Features({ onNavigate }: { onNavigate: (r: Route) => void }) {
  return (
    <div className="container-x py-10">
      <PageHeader
        icon={LayoutGrid}
        title="Features"
        subtitle="Five tools that keep your pet healthy, safe and easy to care for, all in one account."
        action={<button onClick={() => onNavigate('register')} className="btn-primary">Get started <ArrowRight className="h-4 w-4" /></button>}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {FEATURES.map((f, i) => (
          <Reveal key={f.route} delay={i * 70} className={i === 0 ? 'lg:col-span-2' : ''}>
            <button
              onClick={() => onNavigate(f.route)}
              className={`group flex h-full w-full flex-col rounded-3xl p-6 text-left transition duration-300 hover:-translate-y-1 hover:shadow-xl ${f.tone} ${f.dark ? 'text-white' : 'text-ink-900'}`}
            >
              <span className={`grid h-11 w-11 place-items-center rounded-2xl ${f.dark ? 'bg-white/10 text-brand-400' : 'bg-white/80'}`}>
                <f.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-5 text-xl font-bold">{f.title}</h2>
              <p className={`mt-2 max-w-xl text-sm ${f.dark ? 'text-ink-300' : 'text-ink-700'}`}>{f.text}</p>
              <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                {f.points.map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <Check className={`h-4 w-4 shrink-0 ${f.dark ? 'text-brand-400' : 'text-leaf-600'}`} />
                    {p}
                  </li>
                ))}
              </ul>
              <span className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-semibold">
                Open <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </button>
          </Reveal>
        ))}
      </div>

      <section className="mt-10 grid gap-4 sm:grid-cols-2">
        <Reveal>
          <div className="card flex h-full gap-4 p-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-600"><Cloud className="h-5 w-5" /></span>
            <div>
              <h3 className="font-bold">Synced across devices</h3>
              <p className="mt-1 text-sm text-ink-500">Your records are saved to your account, so your phone and laptop show the same details.</p>
            </div>
          </div>
        </Reveal>
        <Reveal delay={80}>
          <div className="card flex h-full gap-4 p-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-leaf-100 text-leaf-600"><WifiOff className="h-5 w-5" /></span>
            <div>
              <h3 className="font-bold">Works with low internet</h3>
              <p className="mt-1 text-sm text-ink-500">The collar QR page opens fast for anyone who scans it, even on a slow mobile connection.</p>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="mt-14">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-brand-500 p-8 text-white sm:p-12">
            <Sparkles className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 rotate-12 text-white/10" />
            <h2 className="max-w-xl text-3xl font-extrabold">Ready to try every feature?</h2>
            <p className="mt-3 max-w-lg text-white/90">Create your free account, add your pet and start tracking in a few minutes.</p>
            <button onClick={() => onNavigate('register')} className="btn mt-6 bg-white px-6 py-3 text-brand-700 hover:-translate-y-0.5">
              Create account <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
