import PetsManager from './profile/PetsManager'
import type { Route } from '../hooks/useRoute'

export default function AddPet({ onNavigate }: { onNavigate: (r: Route) => void }) {
  return (
    <div className="container-x py-10">
      <div className="animate-fade-up">
        <PetsManager />
      </div>
    </div>
  )
}
