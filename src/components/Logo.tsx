import logoDark from '../assets/vetzora-logo-dark.png'
import logoLight from '../assets/vetzora-logo-light.png'

export default function Logo({ light = false, className = 'h-9' }: { light?: boolean; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center ${className}`}>
      <img
        src={light ? logoLight : logoDark}
        alt="Vetzora"
        className="h-full w-auto select-none"
        draggable={false}
      />
    </span>
  )
}
