import { ArrowRight, Cloud, Heart, Info, PawPrint, ShieldCheck, Users, type LucideIcon } from 'lucide-react'
import CollarTag from '../components/CollarTag'
import PageHeader from '../components/PageHeader'
import Reveal from '../components/Reveal'
import type { Route } from '../hooks/useRoute'

const VALUES: { icon: LucideIcon; title: string; text: string; tone: string }[] = [
  { icon: Heart, title: 'Pet parents first', text: 'Every screen is made for busy owners who want clear answers in a few taps.', tone: 'bg-brand-100 text-brand-700' },
  { icon: ShieldCheck, title: 'Safety in an emergency', text: 'A scanned collar tag must show the right contact and medical notes at once.', tone: 'bg-leaf-100 text-leaf-600' },
  { icon: Cloud, title: 'One account, every device', text: 'Vaccines, pets and tags stay in sync, so records follow you anywhere.', tone: 'bg-sky-100 text-sky-700' },
  { icon: Users, title: 'A helpful community', text: 'Pet parents share tips, ask questions and post newborn litter alerts nearby.', tone: 'bg-violet-100 text-violet-700' },
]

export default function About({ onNavigate }: { onNavigate: (r: Route) => void }) {
  return (
    <div className="container-x py-10">
      <PageHeader
        icon={Info}
        title="About Petnexa"
        subtitle="We build simple tools that help pet parents track health, stay safe and find support."
        action={<button onClick={() => onNavigate('features')} className="btn-ghost">See features <ArrowRight className="h-4 w-4" /></button>}
      />

      <section className="relative overflow-hidden rounded-3xl bg-ink-900 p-8 text-white sm:p-12">
        <span className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-sm font-semibold text-brand-400">Our story</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Every pet deserves a safe, healthy life.</h2>
            <p className="mt-4 max-w-xl text-ink-300">
              Petnexa started with a common worry: when a pet is lost or needs care, the right details should be easy to find. So we put vaccination records, an emergency collar QR, a pet store and a community in one place.
            </p>
            <p className="mt-3 max-w-xl text-ink-300">
              Today, Petnexa helps owners keep every shot on record, share contact details on a collar tag, and talk to other pet parents in their city.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => onNavigate('register')} className="btn-primary px-6 py-3">Create account <ArrowRight className="h-4 w-4" /></button>
              <button onClick={() => onNavigate('home')} className="btn border border-white/20 px-6 py-3 text-white hover:bg-white/10">Back to home</button>
            </div>
          </div>
          <div className="relative mx-auto hidden max-w-xs justify-center lg:flex">
            <CollarTag />
          </div>
        </div>
      </section>

      <section className="mt-14">
        <Reveal>
          <h2 className="max-w-2xl text-3xl font-extrabold sm:text-4xl">What we care about.</h2>
        </Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {VALUES.map((v, i) => (
            <Reveal key={v.title} delay={i * 80}>
              <div className="card flex h-full gap-4 p-5">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${v.tone}`}><v.icon className="h-5 w-5" /></span>
                <div>
                  <h3 className="font-bold">{v.title}</h3>
                  <p className="mt-1 text-sm text-ink-500">{v.text}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mt-14 grid gap-4 sm:grid-cols-3">
        {[
          ['5', 'tools in one account'],
          ['1', 'QR tag for every pet'],
          ['24/7', 'access to your records'],
        ].map(([value, label], i) => (
          <Reveal key={label} delay={i * 80}>
            <div className="card p-6 text-center">
              <p className="font-display text-4xl font-extrabold text-brand-600">{value}</p>
              <p className="mt-1 text-sm text-ink-500">{label}</p>
            </div>
          </Reveal>
        ))}
      </section>

      <section className="mt-14">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-brand-500 p-8 text-white sm:p-12">
            <PawPrint className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 rotate-12 text-white/10" />
            <h2 className="max-w-xl text-3xl font-extrabold">Join Petnexa today.</h2>
            <p className="mt-3 max-w-lg text-white/90">Create your account, add your pet and keep their health and safety close.</p>
            <button onClick={() => onNavigate('register')} className="btn mt-6 bg-white px-6 py-3 text-brand-700 hover:-translate-y-0.5">
              Get started <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
