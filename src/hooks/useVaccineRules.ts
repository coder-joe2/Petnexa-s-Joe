import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { VaccineRule } from '../types'

/** The uploaded vaccine schedule. Stays empty (built-in dog/cat list is used) if it cannot be loaded. */
export function useVaccineRules() {
  const [rules, setRules] = useState<VaccineRule[]>([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    api<VaccineRule[]>('/vaccine-rules')
      .then((list) => { if (active && Array.isArray(list)) setRules(list) })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])
  return { rules, loading }
}
