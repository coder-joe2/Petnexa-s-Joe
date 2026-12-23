import { PawPrint } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import PetsManager from './profile/PetsManager'
import type { Route } from '../hooks/useRoute'

export default function AddPet({ onNavigate }: { onNavigate: (r: Route) => void }) {
  return (
    <div className="container-x py-10">
      <PageHeader
        icon={PawPrint}
        title="Add Pet"
        subtitle="Tell us about your pet so we can track vaccines, make a collar QR and more."
      />
      <div className="animate-fade-up">
        <PetsManager />
      </div>
    </div>
  )
}
