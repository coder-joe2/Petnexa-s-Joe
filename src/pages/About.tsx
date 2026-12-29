import { ArrowRight } from 'lucide-react'
import Reveal from '../components/Reveal'
import type { Route } from '../hooks/useRoute'

const PRINCIPLES = [
  ['Clarity', 'Important details should be easy to read and quick to find, especially when you are worried.'],
  ['Responsibility', 'Good pet care is a habit. Timely vaccines and a readable ID tag are a strong start.'],
  ['Community', 'Experience is worth sharing. A question answered by one owner can help many others.'],
]

export default function About({ onNavigate }: { onNavigate: (r: Route) => void }) {
  return (
    <>
      <section className="bg-ink-900 text-white">
        <div className="container-x py-16 sm:py-24">
          <h1 className="max-w-3xl animate-fade-up text-4xl font-extrabold sm:text-5xl">Making responsible pet care simpler</h1>
          <p className="mt-5 max-w-2xl text-lg text-ink-300">A pet’s health history, emergency contacts and everyday needs are often scattered across papers, phones and memory. We bring them together.</p>
        </div>
      </section>

      <div className="container-x pb-10 pt-12">
        <Reveal>
          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <h2 className="text-2xl font-extrabold">The problem we work on</h2>
              <p className="mt-3 text-ink-700">A vaccine card gets misplaced. A booster date slips by. A lost pet is found, but nobody knows whom to call. Small gaps in information can become serious problems.</p>
            </div>
            <div>
              <h2 className="text-2xl font-extrabold">Our approach</h2>
              <p className="mt-3 text-ink-700">One account holds what matters about your pet, and a tag on the collar makes your contact details reachable when you are not there.</p>
            </div>
          </div>
        </Reveal>

        <h2 className="mt-16 text-3xl font-extrabold">What guides us</h2>
        <dl className="mt-6 divide-y divide-ink-200 border-y border-ink-200">
          {PRINCIPLES.map(([term, text]) => (
            <div key={term} className="grid gap-2 py-6 md:grid-cols-[1fr_2fr]">
              <dt className="font-display text-xl font-bold">{term}</dt>
              <dd className="text-ink-700">{text}</dd>
            </div>
          ))}
        </dl>

        <button onClick={() => onNavigate('features')} className="btn-primary mt-10 px-6 py-3">See what you can do <ArrowRight className="h-4 w-4" /></button>
      </div>
    </>
  )
}