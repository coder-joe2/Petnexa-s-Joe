import Logo from './Logo'
import { useAuth } from '../context/AuthContext'

export default function Footer() {
  const { user } = useAuth()

  return (
    <footer className={`${user ? 'hidden lg:block mt-20' : ''} bg-ink-900 text-ink-300`}>
      <div className="container-x flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <Logo light />
        <p className="text-xs">© {new Date().getFullYear()} Petnexa. Your data is saved securely to your account.</p>
      </div>
      <p className="container-x border-t border-white/10 py-4 text-xs">
        Privacy: anyone who scans your pet’s tag can see your name and phone number. Videos sent to the AI analyzer are processed by Google Gemini.
      </p>
    </footer>
  )
}
