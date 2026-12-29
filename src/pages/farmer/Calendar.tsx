import Vaccination from '../Vaccination'
import type { Route } from '../../hooks/useRoute'

export default function Calendar({ onNavigate }: { onNavigate: (r: Route) => void }) {
  return <Vaccination onNavigate={onNavigate} variant="farm" />
}
