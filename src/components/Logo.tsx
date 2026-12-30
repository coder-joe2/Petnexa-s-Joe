import logo from '../assets/vetzora-logo.png'

export default function Logo({ className = 'h-9' }: { light?: boolean; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center ${className}`}>
      <img
        src={logo}
        alt="Vetzora"
        className="h-full w-auto max-w-full select-none object-contain"
        draggable={false}
      />
    </span>
  )
}
