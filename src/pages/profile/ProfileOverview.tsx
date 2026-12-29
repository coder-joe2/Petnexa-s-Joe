import { CalendarClock, Syringe, PawPrint, ShoppingCart } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { usePets } from '../../context/PetContext'
import type { Route } from '../../hooks/useRoute'
import { isFarmer } from '../../lib/roles'
import { daysUntil, formatDate, vaccineStatus } from '../../lib/utils'

export default function ProfileOverview({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const { user } = useAuth()
  const { pets, vaccines } = usePets()
  const { count, products } = useCart()
  if (!user) return null

  const farmer = isFarmer(user)
  const upcoming = vaccines.filter((v) => !v.givenDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5)
  const balanceLoading = products === null
  const stats = [
    { label: farmer ? 'Farm animals' : 'Pets', value: pets.length, icon: PawPrint, tone: 'bg-brand-100 text-brand-700' },
    { label: farmer ? 'Care done' : 'Vaccines done', value: vaccines.filter((v) => v.givenDate).length, icon: Syringe, tone: 'bg-leaf-100 text-leaf-600' },
    { label: 'Pending', value: upcoming.length === 0 ? 0 : vaccines.filter((v) => !v.givenDate).length, icon: CalendarClock, tone: 'bg-amber-100 text-amber-700' },
    { label: 'In cart', value: count, icon: ShoppingCart, tone: 'bg-sky-100 text-sky-700', loading: balanceLoading },
  ]

  return (
    <div className="grid gap-5 sm:gap-6">
      <div className="rounded-3xl bg-ink-900 p-5 text-white sm:p-8">
        <h2 className="text-2xl font-extrabold">Hello, {user.name.split(' ')[0]}</h2>
        <p className="mt-1 break-words text-sm text-ink-300">
          Member since {formatDate(user.createdAt.slice(0, 10))} · {user.city || 'Your city'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card flex min-w-0 flex-col p-3.5 sm:p-4">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl sm:h-10 sm:w-10 ${s.tone}`}>
              <s.icon className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            {s.loading ? (
              <span className="mt-3 inline-block h-7 w-10 animate-pulse rounded-lg bg-ink-100 sm:h-9" aria-label="Loading" />
            ) : (
              <p className="mt-3 font-display text-2xl font-extrabold leading-none sm:text-3xl">{s.value}</p>
            )}
            <p className="mt-1.5 text-xs leading-snug text-ink-500 sm:text-sm">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 sm:gap-6">
        <section className="card p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="min-w-0 font-bold">{farmer ? 'Upcoming calendar' : 'Next vaccinations'}</h3>
            <button className="shrink-0 text-sm font-semibold text-brand-600 hover:underline" onClick={() => onNavigate(farmer ? 'calendar' : 'vaccination')}>{farmer ? 'Open calendar' : 'Open tracker'}</button>
          </div>
          {upcoming.length === 0 ? <p className="text-sm text-ink-500">Nothing pending right now.</p> : (
            <ul className="grid gap-3">
              {upcoming.map((v) => {
                const pet = pets.find((p) => p.id === v.petId)
                const overdue = vaccineStatus(v) === 'overdue'
                return (
                  <li key={v.id} className="flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0"><p className="truncate font-semibold">{v.name}</p><p className="text-xs text-ink-500">{pet?.name} · {formatDate(v.dueDate)}</p></div>
                    <span className={`chip shrink-0 ${overdue ? 'bg-red-100 text-red-700' : 'bg-sky-100 text-sky-700'}`}>{overdue ? 'Overdue' : `${daysUntil(v.dueDate)}d`}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
