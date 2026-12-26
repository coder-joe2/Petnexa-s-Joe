import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useProducts } from '../hooks/useProducts'
import type { Product } from '../types'

interface CartLine { id: string; qty: number }

interface CartContextValue {
  lines: { product: Product; qty: number }[]
  count: number
  total: number
  open: boolean
  setOpen: (open: boolean) => void
  add: (id: string) => void
  /** Store products; null while loading. */
  products: Product[] | null
  setQty: (id: string, qty: number) => void
  clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}

/** Returns null on public pages, where no cart is loaded. */
export function useCartOptional() {
  return useContext(CartContext)
}

export function CartProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [raw, setRaw] = useLocalStorage<CartLine[]>(`petnexa:cart:${userId}`, [])
  const [open, setOpen] = useState(false)
  const products = useProducts()

  const value = useMemo<CartContextValue>(() => {
    const lines = raw.flatMap((l) => {
      const product = (products ?? []).find((p) => p.id === l.id)
      return product ? [{ product, qty: l.qty }] : []
    })
    return {
      lines,
      products,
      count: lines.reduce((n, l) => n + l.qty, 0),
      total: lines.reduce((n, l) => n + l.qty * l.product.price, 0),
      open,
      setOpen,
      add: (id) =>
        setRaw((r) => (r.some((l) => l.id === id) ? r.map((l) => (l.id === id ? { ...l, qty: l.qty + 1 } : l)) : [...r, { id, qty: 1 }])),
      setQty: (id, qty) => setRaw((r) => (qty <= 0 ? r.filter((l) => l.id !== id) : r.map((l) => (l.id === id ? { ...l, qty } : l)))),
      clear: () => setRaw([]),
    }
  }, [raw, open, setRaw, products])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
