import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { PRODUCTS } from '../data'
import type { Product } from '../types'

/** Store products from the server; the built-in list is used if the server cannot be reached. */
export function useProducts() {
  const [products, setProducts] = useState<Product[] | null>(null)
  useEffect(() => {
    let cancelled = false
    api<Product[]>('/products')
      .then((list) => { if (!cancelled) setProducts(list) })
      .catch(() => { if (!cancelled) setProducts(PRODUCTS) })
    return () => { cancelled = true }
  }, [])
  return products
}
