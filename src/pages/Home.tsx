import { useState } from 'react'
import { ArrowRight, Phone, ShoppingBag, Sparkles, Syringe, Users, type LucideIcon } from 'lucide-react'
import CollarTag from '../components/CollarTag'
import Modal from '../components/Modal'
import Reveal from '../components/Reveal'
import type { Route } from '../hooks/useRoute'

const STEPS = [
  ['Add your pet', 'Name, photo and emergency contacts.'],
  ['Print the tag', 'Download it and fix it to the collar.'],
  ['Finder scans it', 'They see how to reach you.'],
]

const TOOLS: { title: string; text: string; icon: LucideIcon; tone: string }[] = [
  { title: 'AI emotion analyzer', text: 'Upload a short video and see how your pet is feeling.', icon: Sparkles, tone: 'bg-brand-100' },
  { title: 'Community', text: 'Ask questions and see newborn litter alerts near you.', icon: Users, tone: 'bg-violet-100' },
  { title: 'Pet store', text: 'Food, toys and care items in one cart.', icon: ShoppingBag, tone: 'bg-sky-100' },
]

export default function Home({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const [preview, setPreview] = useState(false)
  const signUp = () => onNavigate('register')

  return (
    <>
      <section className="relative overflow-hidden bg-ink-900 text-white">
        <span className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="container-x grid items-center gap-10 py-14 lg:grid-cols-[1.2fr_1fr] lg:py-20">
          <div>
            <h1 className="animate-fade-up text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
              Everything your pet needs, in one place.
            </h1>
            <p className="mt-5 max-w-xl text-base text-ink-300 sm:text-lg">
              Vaccines, collar QR, pet store, AI emotion analyzer and community.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <button onClick={signUp} className="btn-primary px-6 py-3">Create free account <ArrowRight className="h-4 w-4" /></button>
              <button onClick={() => setPreview(true)} className="text-sm font-semibold text-brand-400 underline">See what a finder sees</button>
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

      <section className="container-x pt-20">
        <h2 className="text-3xl font-extrabold sm:text-4xl">How it works</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="card p-6">
              <h3 className="text-xl font-bold">{i + 1}. {title}</h3>
              <p className="mt-2 text-sm text-ink-500">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-x pt-20">
        <Reveal>
          <div className="grid items-center gap-6 rounded-3xl bg-leaf-100 p-8 md:grid-cols-2">
            <div>
              <h2 className="text-3xl font-extrabold">Never miss a vaccine</h2>
              <p className="mt-2 text-ink-700">See what is due next for each pet.</p>
            </div>
            <div className="card p-6">
              <p className="text-lg font-bold">Rabies booster</p>
              <p className="mt-1 font-semibold text-brand-700">Due in 3 days</p>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="container-x grid gap-4 pt-20 md:grid-cols-3">
        {TOOLS.map((t) => (
          <div key={t.title} className={`rounded-3xl p-6 ${t.tone}`}>
            <t.icon className="h-6 w-6" />
            <h3 className="mt-4 text-xl font-bold">{t.title}</h3>
            <p className="mt-2 text-sm text-ink-700">{t.text}</p>
          </div>
        ))}
      </section>

      <section className="container-x pb-10 pt-12">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-ink-900 p-8 text-white sm:p-12">
          <h2 className="text-3xl font-extrabold">Add your pet today.</h2>
          <button onClick={signUp} className="btn-primary px-6 py-3">Create free account</button>
        </div>
      </section>

      <Modal open={preview} onClose={() => setPreview(false)} title="Sample: what a finder sees">
        <p className="font-display text-2xl font-bold">Bruno</p>
        <p className="text-sm text-ink-500">Labrador</p>
        <p className="mt-4 flex items-center gap-2 font-semibold"><Phone className="h-4 w-4" /> Call the owner, Priya</p>
        <p className="mt-2 text-sm text-ink-700">Medical notes and vet details appear here.</p>
      </Modal>
    </>
  )
}