import { useCallback, useEffect, useState } from 'react'

export const ROUTES = ['home', 'features', 'about', 'addpet', 'vaccination', 'emergency', 'community', 'store', 'analyzer', 'profile', 'login', 'register'] as const
export type Route = (typeof ROUTES)[number]

function parse(): Route {
  const h = window.location.hash.replace(/^#\/?/, '')
  return (ROUTES as readonly string[]).includes(h) ? (h as Route) : 'home'
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(parse)

  useEffect(() => {
    const onHash = () => {
      setRoute(parse())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = useCallback((r: Route) => {
    window.location.hash = `/${r}`
  }, [])

  return { route, go }
}
