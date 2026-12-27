import { useMemo, useState } from 'react'
import { Bath, Bed, Bone, Cookie, Dog, Fish, Gift, Heart, Pill, Plus, Search, Shirt, ShoppingBag, Star, type LucideIcon } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import type { Product, ProductCategory } from '../types'
import { inr } from '../lib/utils'

const ICONS: Record<Product['icon'], LucideIcon> = { bone: Bone, fish: Fish, bed: Bed, shirt: Shirt, pill: Pill, cookie: Cookie, bath: Bath, gift: Gift, heart: Heart, dog: Dog }
const CATEGORIES: ('All' | ProductCategory)[] = ['All', 'Food', 'Toys', 'Care', 'Beds', 'Wear']

export default function Store({ embedded = false }: { embedded?: boolean }) {
  const { add, lines, setOpen, count, products } = useCart()
  const toast = useToast()
  const [cat, setCat] = useState<'All' | ProductCategory>('All')
  const [q, setQ] = useState('')

  const items = useMemo(
    () => (products ?? []).filter((p) => (cat === 'All' || p.category === cat) && p.name.toLowerCase().includes(q.trim().toLowerCase())),
    [cat, q, products],
  )

  const cartButton = (
    <button className="btn-dark" onClick={() => setOpen(true)}>
      <ShoppingBag className="h-4 w-4" /> Cart ({count})
    </button>
  )

  const content = (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${cat === c ? 'bg-ink-900 text-white' : 'bg-white text-ink-700 ring-1 ring-ink-100 hover:ring-ink-300'}`}>{c}</button>
          ))}
        </div>
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
          <input className="input pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search products" />
        </div>
      </div>

      {products === null ? (
        <p className="py-10 text-center font-semibold text-ink-500">Loading products...</p>
      ) : items.length === 0 ? (
        <EmptyState icon={Search} title="No products found" text="Try another category or a different search word." action={<button className="btn-ghost" onClick={() => { setCat('All'); setQ('') }}>Clear filters</button>} />
      ) : (
        <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((p, i) => {
            const Icon = ICONS[p.icon] ?? Gift
            const inCart = lines.find((l) => l.product.id === p.id)?.qty ?? 0
            return (
              <article key={p.id} style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }} className="card group flex animate-fade-up flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                <div className={`grid h-36 place-items-center ${p.tone}`}>
                  {p.imageUrl
                    ? <img src={p.imageUrl} alt={p.name} loading="lazy" className="h-36 w-full bg-white object-contain" />
                    : <Icon className="h-14 w-14 transition duration-300 group-hover:scale-110 group-hover:-rotate-6" />}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between text-xs text-ink-500">
                    <span>{p.category}</span>
                    <span className="flex items-center gap-1 font-semibold text-ink-800"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{p.rating}</span>
                  </div>
                  <h3 className="mt-1.5 font-bold leading-snug">{p.name}</h3>
                  <p className="mt-1 text-sm text-ink-500">{p.blurb}</p>
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="font-display text-xl font-extrabold">{inr(p.price)}</span>
                    {p.affiliateUrl ? (
                      <a className="btn-primary px-3.5 py-2" href={p.affiliateUrl} target="_blank" rel="noopener noreferrer sponsored">Buy</a>
                    ) : (
                      <button className="btn-primary px-3.5 py-2" onClick={() => { add(p.id); toast(`${p.name} added to cart`) }}>
                        <Plus className="h-4 w-4" /> {inCart ? `Add (${inCart})` : 'Add'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </>
  )

  if (embedded) {
    return (
      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-500">Food, toys and care items picked for everyday life.</p>
          {cartButton}
        </div>
        {content}
      </div>
    )
  }

  return (
    <div className="container-x py-10">
      <PageHeader
        icon={ShoppingBag}
        title="Pet store"
        subtitle="Food, toys and care items picked for everyday life."
        action={cartButton}
      />
      {content}
    </div>
  )
}
