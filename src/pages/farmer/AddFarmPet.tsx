import { PawPrint } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import PetsManager from '../profile/PetsManager'

export default function AddFarmPet() {
  return (
    <div className="container-x py-10">
      <PageHeader
        icon={PawPrint}
        title="Add Farm Pet"
        subtitle="Keep your farm animals, breeds and care dates saved in one place."
      />
      <div className="animate-fade-up">
        <PetsManager variant="farm" />
      </div>
    </div>
  )
}
