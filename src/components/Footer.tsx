import Logo from './Logo'
import { useAuth } from '../context/AuthContext'
import { PRIVACY_POLICY_HREF } from '../lib/legal'

export default function Footer({ flush = false, reserveChatSpace = false }: { flush?: boolean; reserveChatSpace?: boolean }) {
  const { user } = useAuth()

  return (
    <footer className={`${user ? 'hidden lg:block' : ''} ${flush ? '' : 'mt-20'} bg-ink-900 text-ink-300`}>
      <div className={`container-x flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between ${reserveChatSpace ? 'pr-20 sm:pr-24' : ''}`}>
        <Logo light className="h-10" />
        <div className="flex flex-col gap-2 text-xs sm:flex-row sm:items-center sm:gap-5">
          <p>© {new Date().getFullYear()} Vetzora. Your data is saved securely to your account.</p>
          <a
            href={PRIVACY_POLICY_HREF}
            target="_blank"
            rel="noopener noreferrer"
            className="w-fit font-semibold text-white underline-offset-4 transition hover:text-brand-400 hover:underline"
          >
            Privacy Policy
          </a>
        </div>
      </div>
    </footer>
  )
}
