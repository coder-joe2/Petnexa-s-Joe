import type { ReactNode } from 'react'
import {
  AlertTriangle,
  Baby,
  Database,
  Eye,
  Globe,
  Lock,
  Mail,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  type LucideIcon,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { PRIVACY_POLICY_EMAIL, PRIVACY_POLICY_SITE } from '../lib/legal'

const TONES = {
  brand: 'bg-brand-100 text-brand-700',
  leaf: 'bg-leaf-100 text-leaf-600',
  ink: 'bg-ink-900 text-brand-400',
  sky: 'bg-sky-100 text-sky-700',
} as const

type Tone = keyof typeof TONES

function PolicySection({ icon: Icon, title, tone = 'brand', children }: {
  icon: LucideIcon
  title: string
  tone?: Tone
  children: ReactNode
}) {
  return (
    <section className="card scroll-mt-24 p-5 sm:p-7">
      <div className="flex items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${TONES[tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
        <h2 className="mt-1 text-xl font-extrabold">{title}</h2>
      </div>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink-700">{children}</div>
    </section>
  )
}

const PLACEHOLDERS = [
  ['Last updated date', '[Last updated date]'],
  ['Backend hosting provider', '[backend host, for example Render]'],
  ['Grievance Officer / Data Protection contact name and designation', '[To be added]'],
  ['Final email service provider', '[Confirm one: Brevo, Resend or Gmail]'],
  ['Retention period for community content after account deletion', '[Retention period to be added]'],
] as const

export default function PrivacyPolicy() {
  return (
    <div className="container-x py-10">
      <div className="mx-auto max-w-4xl">
        <PageHeader
          icon={ShieldCheck}
          title="Privacy Policy"
          subtitle="How Vetzora collects, uses, shares, stores and protects personal data, following India's Digital Personal Data Protection Act, 2023 (DPDP Act) and its Rules."
          action={
            <span className="chip w-fit bg-brand-50 text-brand-700">
              <RefreshCw className="h-3.5 w-3.5" />
              Last updated: [Last updated date]
            </span>
          }
        />

        <section className="relative mb-6 overflow-hidden rounded-3xl bg-ink-900 p-6 text-white sm:p-8">
          <span className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl" />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-400">Quick summary</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                <Database className="h-5 w-5 text-brand-400" />
                <h2 className="mt-2 text-base font-bold">What we collect</h2>
                <p className="mt-1 text-sm text-ink-300">Account, pet, community and AI upload data, plus login and cache data in your browser.</p>
              </div>
              <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                <Users className="h-5 w-5 text-brand-400" />
                <h2 className="mt-2 text-base font-bold">Who can see it</h2>
                <p className="mt-1 text-sm text-ink-300">You, authorized admins, the service providers listed here, and anyone who scans a pet&rsquo;s public QR.</p>
              </div>
              <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                <ShieldCheck className="h-5 w-5 text-brand-400" />
                <h2 className="mt-2 text-base font-bold">Your choices</h2>
                <p className="mt-1 text-sm text-ink-300">Give or withdraw consent, ask for access, correction or erasure, delete your account, and contact us with concerns.</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink-300">
              <span><strong className="text-white">App:</strong> Vetzora</span>
              <span><strong className="text-white">Team:</strong> Vetzora</span>
              <span><strong className="text-white">Contact:</strong> <a href={`mailto:${PRIVACY_POLICY_EMAIL}`} className="text-brand-400 hover:underline">{PRIVACY_POLICY_EMAIL}</a></span>
            </div>
          </div>
        </section>

        <div className="grid gap-4">
          <PolicySection icon={ShieldCheck} title="1. Who we are" tone="ink">
            <p>
              Vetzora is a pet care web app created by the Vetzora team as a college team project. The app is available at{' '}
              <a href={PRIVACY_POLICY_SITE} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-600 hover:underline">
                {PRIVACY_POLICY_SITE}
              </a>.
            </p>
            <p>
              For the purposes of the DPDP Act, Vetzora is the Data Fiduciary for the personal data described in this policy. You can contact us about privacy at{' '}
              <a href={`mailto:${PRIVACY_POLICY_EMAIL}`} className="font-semibold text-brand-600 hover:underline">{PRIVACY_POLICY_EMAIL}</a>.
            </p>
          </PolicySection>

          <PolicySection icon={Database} title="2. Personal data we collect" tone="leaf">
            <p>We collect the following data when you create an account and use Vetzora:</p>
            <ul className="list-disc space-y-2 pl-5 marker:text-brand-500">
              <li><strong className="text-ink-900">Account data:</strong> name, email address, phone number, city, profile photo (from Google), password (stored hashed) and Google/Firebase user ID.</li>
              <li><strong className="text-ink-900">Pet data:</strong> name, type (Dog, Cat, Bird, Rabbit, Other), breed, gender, birth date, emergency details and vaccination records with due dates and history.</li>
              <li><strong className="text-ink-900">Community data:</strong> posts, comments, likes, saved alerts and author name.</li>
              <li><strong className="text-ink-900">AI Analyzer data:</strong> the short pet video you upload and any optional text note you add. This is sent to the Google Gemini API as explained in section 7.</li>
              <li><strong className="text-ink-900">Browser storage data:</strong> your login token, cached data and page state kept in browser <code>localStorage</code> and <code>sessionStorage</code>.</li>
            </ul>
          </PolicySection>

          <PolicySection icon={Eye} title="3. Why we use your data" tone="sky">
            <p>We use personal data for the following purposes:</p>
            <ul className="list-disc space-y-2 pl-5 marker:text-brand-500">
              <li><strong className="text-ink-900">Account and login:</strong> to create and manage your account, sign you in with email and password or Google, verify password reset requests by email OTP, send welcome and OTP emails, and keep you signed in. Login tokens last 30 days.</li>
              <li><strong className="text-ink-900">Pet profiles and vaccination tracker:</strong> to save and show your pets, their details, and vaccination records with due dates and history.</li>
              <li><strong className="text-ink-900">Emergency collar QR:</strong> to show the selected pet and emergency information to anyone who scans the QR, without requiring a login.</li>
              <li><strong className="text-ink-900">Community:</strong> to publish posts, comments and likes, show author names, save alerts, and display newborn litter alerts with city.</li>
              <li><strong className="text-ink-900">Pet store and cart:</strong> to keep items in your cart and run the demo checkout. Checkout does not process real payments. Some products may link to outside shops through affiliate links.</li>
              <li><strong className="text-ink-900">AI Analyzer:</strong> to send your uploaded pet video and optional text note to the Google Gemini API so it can estimate your pet&rsquo;s mood.</li>
              <li><strong className="text-ink-900">Admin and operation:</strong> authorized admins can view users (name, email, phone, city), pets and vaccinations, and block users. The owner account can also delete users and reset passwords.</li>
              <li><strong className="text-ink-900">Browser storage:</strong> to keep you logged in and remember cached data and page state in your browser.</li>
            </ul>
          </PolicySection>

          <PolicySection icon={ShieldCheck} title="4. Consent" tone="brand">
            <p>
              We process your personal data on the basis of your consent. When you sign up or log in, we ask you to tick a required checkbox confirming that you agree to the Terms and Conditions and this Privacy Policy.
            </p>
            <p>
              Some features also send data to third parties when you choose to use them. For example, using the AI Analyzer sends your pet video and optional text note to the Google Gemini API. Please use a feature only if you agree to that sharing.
            </p>
            <p>
              You can withdraw your consent at any time by emailing{' '}
              <a href={`mailto:${PRIVACY_POLICY_EMAIL}`} className="font-semibold text-brand-600 hover:underline">{PRIVACY_POLICY_EMAIL}</a>{' '}
              or by deleting your account. Withdrawing consent does not affect processing that already took place before you withdrew it. If you withdraw consent needed for a feature, we may not be able to provide that feature or keep your account active.
            </p>
            <p>
              If you give us personal data about another person (for example, an alternate phone number, address or vet contact in your pet&rsquo;s emergency details), please make sure you have the right to share it.
            </p>
          </PolicySection>

          <PolicySection icon={Users} title="5. How we share data and third parties" tone="leaf">
            <p>We share personal data only as described in this policy. The third-party services used by Vetzora are:</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-ink-50 p-4">
                <p className="font-bold text-ink-900">MongoDB</p>
                <p className="mt-1 text-ink-600">Database where account, pet, vaccination, community and related app data are stored.</p>
              </div>
              <div className="rounded-2xl bg-ink-50 p-4">
                <p className="font-bold text-ink-900">Firebase Authentication (Google)</p>
                <p className="mt-1 text-ink-600">Handles Google sign-in and authentication and provides the Google/Firebase user ID and profile photo.</p>
              </div>
              <div className="rounded-2xl bg-ink-50 p-4">
                <p className="font-bold text-ink-900">Google Gemini API</p>
                <p className="mt-1 text-ink-600">Processes your uploaded pet video and optional note to estimate your pet&rsquo;s mood. See section 7.</p>
              </div>
              <div className="rounded-2xl bg-ink-50 p-4">
                <p className="font-bold text-ink-900">Email service (Brevo, Resend or Gmail)</p>
                <p className="mt-1 text-ink-600">Sends welcome emails and password reset OTP emails.</p>
              </div>
              <div className="rounded-2xl bg-ink-50 p-4">
                <p className="font-bold text-ink-900">GitHub Pages</p>
                <p className="mt-1 text-ink-600">Hosts the Vetzora website.</p>
              </div>
              <div className="rounded-2xl bg-ink-50 p-4">
                <p className="font-bold text-ink-900">Backend hosting provider</p>
                <p className="mt-1 text-ink-600">[backend host, for example Render] hosts the Vetzora backend.</p>
              </div>
              <div className="rounded-2xl bg-ink-50 p-4 sm:col-span-2">
                <p className="font-bold text-ink-900">Google Fonts</p>
                <p className="mt-1 text-ink-600">Provides the fonts used on the website.</p>
              </div>
            </div>
            <ul className="list-disc space-y-2 pl-5 marker:text-brand-500">
              <li><strong className="text-ink-900">Admins and owner:</strong> authorized admins can view users (name, email, phone, city), pets and vaccinations, and block users. The owner account can also delete users and reset passwords.</li>
              <li><strong className="text-ink-900">Public QR visitors:</strong> anyone who scans a pet&rsquo;s emergency collar QR can see the information listed in section 6, without logging in.</li>
              <li><strong className="text-ink-900">Outside shops:</strong> some store products may link to outside shops through affiliate links. When you follow an outside link, that shop&rsquo;s own privacy policy applies. Vetzora&rsquo;s checkout is a demo and takes no real payment.</li>
            </ul>
          </PolicySection>

          <PolicySection icon={QrCode} title="6. Public emergency collar QR" tone="brand">
            <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4">
              <p className="font-semibold text-ink-900">
                Anyone who scans a Vetzora emergency collar QR can see the pet&rsquo;s details and saved emergency information without logging in. There is no Vetzora login or account check on the QR page.
              </p>
            </div>
            <p>The QR page can show:</p>
            <ul className="grid gap-2 pl-5 marker:text-brand-500 sm:grid-cols-2">
              <li className="list-disc">Pet details (such as name, type and breed)</li>
              <li className="list-disc">Lost status</li>
              <li className="list-disc">Owner name and phone number</li>
              <li className="list-disc">Alternate phone number</li>
              <li className="list-disc">Address</li>
              <li className="list-disc">Vet name and phone number</li>
              <li className="list-disc">Blood group</li>
              <li className="list-disc">Medical notes</li>
            </ul>
            <p>
              Because this information is meant to be public to anyone who scans the QR, please do not enter details in the emergency fields that you do not want a stranger to see.
            </p>
          </PolicySection>

          <PolicySection icon={Sparkles} title="7. AI Analyzer and Google Gemini" tone="ink">
            <p>
              The AI Analyzer lets you upload a short pet video, optionally with a text note. When you use the AI Analyzer, your uploaded pet video and optional text note are sent to the Google Gemini API, and Google Gemini estimates your pet&rsquo;s mood.
            </p>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
              <p className="flex items-start gap-2 font-semibold">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Vetzora currently uses the free tier of the Gemini API. Under Google&rsquo;s Gemini API Terms, Google may log and use submitted inputs and outputs to improve its products and train its models.
              </p>
            </div>
            <p>
              Please do not upload videos containing personal faces, private spaces, or sensitive information. If you do not want your video or optional text note sent to Google Gemini, please do not use the AI Analyzer.
            </p>
          </PolicySection>

          <PolicySection icon={Lock} title="8. Storage, security and retention" tone="leaf">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-ink-50 p-4">
                <p className="font-bold text-ink-900">Where data is stored</p>
                <p className="mt-1 text-ink-600">
                  App data is stored in a MongoDB database. The website is hosted on GitHub Pages and the backend on [backend host, for example Render]. Your browser keeps the login token, cached data and page state in <code>localStorage</code> and <code>sessionStorage</code>.
                </p>
              </div>
              <div className="rounded-2xl bg-ink-50 p-4">
                <p className="font-bold text-ink-900">How we protect it</p>
                <p className="mt-1 text-ink-600">
                  Passwords and OTPs are hashed. OTPs expire in 10 minutes. Login tokens last 30 days.
                </p>
              </div>
            </div>
            <p className="font-bold text-ink-900">How long we keep it</p>
            <ul className="list-disc space-y-2 pl-5 marker:text-brand-500">
              <li><strong className="text-ink-900">Account, pet and vaccination data:</strong> kept while your account exists and removed when your account is deleted.</li>
              <li><strong className="text-ink-900">OTPs:</strong> expire in 10 minutes.</li>
              <li><strong className="text-ink-900">Login tokens:</strong> last 30 days.</li>
              <li><strong className="text-ink-900">Browser storage:</strong> the login token, cached data and page state stay in your browser until you log out, clear your browser data, or the data is overwritten.</li>
              <li><strong className="text-ink-900">Community content:</strong> posts, comments and litter alerts are not removed automatically when your account is deleted. Retention period for community content after account deletion: [Retention period to be added].</li>
            </ul>
          </PolicySection>

          <PolicySection icon={ShieldCheck} title="9. Your rights under the DPDP Act" tone="sky">
            <p>As a Data Principal under the DPDP Act, you can contact us to:</p>
            <ul className="list-disc space-y-2 pl-5 marker:text-brand-500">
              <li>ask for access to the personal data we hold about you and information about how we process it;</li>
              <li>ask us to correct inaccurate or incomplete personal data;</li>
              <li>ask us to erase your personal data (see section 10);</li>
              <li>withdraw your consent (see section 4);</li>
              <li>raise a grievance about how we handle your personal data; and</li>
              <li>nominate another person to exercise your rights in case of death or incapacity, as provided under the DPDP Act.</li>
            </ul>
            <p>
              To make a request, email{' '}
              <a href={`mailto:${PRIVACY_POLICY_EMAIL}`} className="font-semibold text-brand-600 hover:underline">{PRIVACY_POLICY_EMAIL}</a>.
              We will handle requests as required by the DPDP Act and its Rules.
            </p>
          </PolicySection>

          <PolicySection icon={Trash2} title="10. Account deletion" tone="brand">
            <p>
              You can delete your account yourself in the app or ask us to delete it by emailing{' '}
              <a href={`mailto:${PRIVACY_POLICY_EMAIL}`} className="font-semibold text-brand-600 hover:underline">{PRIVACY_POLICY_EMAIL}</a>.
              The owner account can also delete user accounts from the admin panel.
            </p>
            <p>
              Account deletion removes your account, pets, vaccine records and OTPs. Community posts, comments and litter alerts are not removed automatically. If you want us to review or remove community content, contact us at the same email address.
            </p>
          </PolicySection>

          <PolicySection icon={Baby} title="11. Children" tone="sky">
            <p>
              Under the DPDP Act, a child is a person below 18 years of age. If you are under 18, please use Vetzora only with the verifiable consent of your parent or lawful guardian.
            </p>
            <p>
              If you believe that a child has provided personal data to Vetzora without this consent, contact us at{' '}
              <a href={`mailto:${PRIVACY_POLICY_EMAIL}`} className="font-semibold text-brand-600 hover:underline">{PRIVACY_POLICY_EMAIL}</a>{' '}
              so we can take appropriate action.
            </p>
          </PolicySection>

          <PolicySection icon={Mail} title="12. Grievance contact" tone="leaf">
            <p>If you have any questions, concerns or complaints about this policy or your personal data, contact:</p>
            <div className="rounded-2xl bg-ink-50 p-4">
              <p className="font-bold text-ink-900">Vetzora team</p>
              <p className="mt-1">Email: <a href={`mailto:${PRIVACY_POLICY_EMAIL}`} className="font-semibold text-brand-600 hover:underline">{PRIVACY_POLICY_EMAIL}</a></p>
              <p className="mt-1">Grievance Officer / Data Protection contact (name and designation): [To be added]</p>
            </div>
            <p>
              If you are not satisfied with our response, you may approach the Data Protection Board of India as provided under the DPDP Act.
            </p>
          </PolicySection>

          <PolicySection icon={RefreshCw} title="13. Updates to this policy" tone="brand">
            <p>
              We may update this policy from time to time. The latest version will always be posted on this page, and we will update the &ldquo;Last updated&rdquo; date at the top of the page. Please check this page regularly to stay informed.
            </p>
          </PolicySection>

          <section className="rounded-3xl border border-amber-200 bg-amber-50 p-5 sm:p-7">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-xl font-extrabold text-amber-900">Placeholders to fill in before publishing</h2>
                <p className="mt-1 text-sm text-amber-800">
                  Replace the bracketed items in this policy with the final details:
                </p>
              </div>
            </div>
            <ul className="mt-4 grid gap-2 text-sm text-amber-900">
              {PLACEHOLDERS.map(([label, value]) => (
                <li key={label} className="flex flex-col gap-0.5 rounded-xl bg-white/60 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <span className="font-semibold">{label}</span>
                  <code className="w-fit rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">{value}</code>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-start gap-2 text-xs text-amber-800">
              <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Filled from the details provided: app name Vetzora, URL {PRIVACY_POLICY_SITE}, team name Vetzora, contact email {PRIVACY_POLICY_EMAIL}.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
