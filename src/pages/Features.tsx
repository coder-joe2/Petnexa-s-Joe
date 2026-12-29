import { ArrowRight, Check, QrCode, ShoppingBag, Sparkles, Syringe, Users, type LucideIcon } from 'lucide-react'
import Reveal from '../components/Reveal'
import type { Route } from '../hooks/useRoute'

const FEATURES: { title: string; text: string; points: string[]; icon: LucideIcon; tone: string }[] = [
  { title: 'Health records that stay organised', text: 'Keep each pet’s vaccination history in one record, ready for your next vet visit.', points: ['Past shots and upcoming boosters', 'Due and overdue status', 'Calendar view for each pet'], icon: Syringe, tone: 'bg-leaf-100' },
  { title: 'An ID tag that speaks for your pet', text: 'Anyone who scans the collar tag can find out how to reach you.', points: ['Primary and alternate contacts', 'Vet and medical details', 'Download the tag as an image'], icon: QrCode, tone: 'bg-brand-100' },
  { title: 'A closer look at your pet’s mood', text: 'Share a short video and get an AI reading of how your pet may be feeling. It is a guide, not a vet’s diagnosis.', points: ['Emotion summary', 'Confidence score and clues', 'Care tips'], icon: Sparkles, tone: 'bg-violet-100' },
  { title: 'Pet parents helping pet parents', text: 'Ask questions, pass on what worked and follow litter news near you.', points: ['Posts and comments', 'Newborn litter alerts', 'Saved alerts'], icon: Users, tone: 'bg-sky-100' },
  { title: 'Everyday supplies in one cart', text: 'Pick up what your pet needs while you manage their care.', points: ['Food and treats', 'Toys, beds and wear', 'Cart saved to your account'], icon: ShoppingBag, tone: 'bg-brand-50' },
]

export default function Features({ onNavigate }: { onNavigate: (r: Route) => void }) {
  return (
    <div className="container-x pb-10 pt-12">
      <h1 className="max-w-2xl text-4xl font-extrabold sm:text-5xl">Care tools for every stage of pet life</h1>
      <p className="mt-4 max-w-xl text-ink-500">From the first vaccine to the daily walk, here is what you can do with a free account.</p>

      <div className="mt-10 grid gap-5">
        {FEATURES.map((f) => (
          <Reveal key={f.title}>
            <section className={`grid gap-6 rounded-3xl p-6 sm:p-10 md:grid-cols-[1.3fr_1fr] md:items-center ${f.tone}`}>
              <div>
                <f.icon className="h-7 w-7" />
                <h2 className="mt-4 text-2xl font-extrabold">{f.title}</h2>
                <p className="mt-2 max-w-lg text-ink-700">{f.text}</p>
              </div>
              <ul className="card grid gap-3 p-5 text-sm font-semibold">
                {f.points.map((p) => (
                  <li key={p} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-leaf-600" />{p}</li>
                ))}
              </ul>
            </section>
          </Reveal>
        ))}
      </div>

      <button onClick={() => onNavigate('register')} className="btn-primary mt-10 px-6 py-3">Create free account <ArrowRight className="h-4 w-4" /></button>
    </div>
  )
}