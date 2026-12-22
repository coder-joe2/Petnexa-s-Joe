import { useEffect } from 'react'
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { inr } from '../lib/utils'

export default function CartDrawer() {
  const { open, setOpen, lines, total, setQty, clear } = useCart()
  const toast = useToast()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, setOpen])

  if (!open) return null

  const checkout = () => {
    clear()
    setOpen(false)
    toast('Order placed. This is a demo, so no payment was taken.')
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div className="absolute inset-0 animate-fade-in bg-ink-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md animate-slide-in-right flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
          <h2 className="text-lg font-bold">Your cart</h2>
          <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 hover:bg-ink-50" aria-label="Close cart">
            <X className="h-5 w-5" />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="grid flex-1 place-items-center px-6 text-center">
            <div>
              <ShoppingBag className="mx-auto h-10 w-10 text-ink-300" />
              <p className="mt-3 font-semibold">Your cart is empty</p>
              <p className="mt-1 text-sm text-ink-500">Add food, toys or care items from the store.</p>
            </div>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-ink-100 overflow-y-auto px-5">
              {lines.map(({ product, qty }) => (
                <li key={product.id} className="flex items-center gap-3 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{product.name}</p>
                    <p className="text-sm text-ink-500">{inr(product.price)}</p>
                  </div>
                  <div className="flex items-center gap-1 rounded-xl border border-ink-200 p-0.5">
                    <button onClick={() => setQty(product.id, qty - 1)} className="rounded-lg p-1.5 hover:bg-ink-50" aria-label="Decrease quantity">
                      {qty === 1 ? <Trash2 className="h-4 w-4 text-red-500" /> : <Minus className="h-4 w-4" />}
                    </button>
                    <span className="w-6 text-center text-sm font-semibold">{qty}</span>
                    <button onClick={() => setQty(product.id, qty + 1)} className="rounded-lg p-1.5 hover:bg-ink-50" aria-label="Increase quantity">
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-ink-100 p-5">
              <div className="mb-4 flex items-center justify-between text-base font-bold">
                <span>Total</span>
                <span>{inr(total)}</span>
              </div>
              <button onClick={checkout} className="btn-primary w-full">Place order</button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
