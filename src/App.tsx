import { useEffect } from 'react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import BottomNav from './components/BottomNav'
import CartDrawer from './components/CartDrawer'
import ChatWidget from './components/ChatWidget'
import { useAuth } from './context/AuthContext'
import { PetProvider } from './context/PetContext'
import { NotificationProvider } from './context/NotificationContext'
import { CartProvider } from './context/CartContext'
import { useRoute, type Route } from './hooks/useRoute'
import { canAccessRoute, homeRouteFor, isFarmer } from './lib/roles'
import Auth from './pages/Auth'
import Home from './pages/Home'
import Features from './pages/Features'
import About from './pages/About'
import AddPet from './pages/AddPet'
import Vaccination from './pages/Vaccination'
import EmergencyQR from './pages/EmergencyQR'
import Community from './pages/Community'
import Store from './pages/Store'
import AIAnalyzer from './pages/AIAnalyzer'
import Profile from './pages/Profile'
import PublicPet from './pages/PublicPet'
import Admin from './pages/Admin'
import TempPassword from './pages/TempPassword'
import PrivacyPolicy from './pages/PrivacyPolicy'
import AddFarmPet from './pages/farmer/AddFarmPet'
import FarmCalendar from './pages/farmer/Calendar'
import ActivityTracker from './pages/farmer/ActivityTracker'

function Shell() {
  const { route, go, replace } = useRoute()
  const { user } = useAuth()
  const homeRoute = homeRouteFor(user)
  const farmer = isFarmer(user)
  const isEntryRoute = route === 'home' || route === 'login' || route === 'register'

  // Also mark <body> so portalled dialogs and the fixed chat widget inherit the Farmer theme.
  useEffect(() => {
    document.body.classList.toggle('farmer-theme', farmer)
    return () => { document.body.classList.remove('farmer-theme') }
  }, [farmer])
  // Entry views open the role's home page; any route outside the account's
  // workspace is redirected to that same role home, so roles stay isolated.
  const shellRoute: Route = isEntryRoute || !canAccessRoute(user, route) ? homeRoute : route

  // Canonicalize the URL without adding a history entry so back/swipe-back keeps the exact entry.
  useEffect(() => {
    if (shellRoute !== route) replace(shellRoute)
  }, [shellRoute, route, replace])

  const pages: Record<Route, JSX.Element> = {
    home: homeRoute === 'farm-addpet' ? <AddFarmPet /> : <AddPet onNavigate={go} />,
    features: <Features onNavigate={go} />,
    about: <About onNavigate={go} />,
    addpet: <AddPet onNavigate={go} />,
    vaccination: <Vaccination onNavigate={go} />,
    emergency: <EmergencyQR onNavigate={go} />,
    'farm-addpet': <AddFarmPet />,
    calendar: <FarmCalendar onNavigate={go} />,
    activity: <ActivityTracker />,
    community: <Community />,
    store: <Store />,
    analyzer: <AIAnalyzer />,
    profile: <Profile onNavigate={go} />,
    admin: <Admin />,
    login: homeRoute === 'farm-addpet' ? <AddFarmPet /> : <AddPet onNavigate={go} />,
    register: homeRoute === 'farm-addpet' ? <AddFarmPet /> : <AddPet onNavigate={go} />,
    'privacy-policy': <PrivacyPolicy />,
  }

  return (
    <div className={`flex min-h-screen flex-col ${farmer ? 'farmer-theme' : ''}`}>
      <Navbar route={shellRoute} onNavigate={go} />
      <main key={shellRoute} className="flex-1 animate-fade-in pb-[calc(10rem_+_env(safe-area-inset-bottom))] lg:pb-24">{pages[shellRoute]}</main>
      <Footer reserveChatSpace />
      <BottomNav route={shellRoute} onNavigate={go} />
      <CartDrawer />
      <ChatWidget />
    </div>
  )
}

const PUBLIC_ROUTES: Route[] = ['home', 'features', 'about', 'privacy-policy']

function PublicShell() {
  const { route, go, replace } = useRoute()
  const isPublic = PUBLIC_ROUTES.includes(route)
  const isLogin = route === 'login'

  // A guest who opens an account-only feature goes to the Register page.
  useEffect(() => {
    if (!isPublic && !isLogin && route !== 'register') replace('register')
  }, [isPublic, isLogin, route, replace])

  const publicPages: Partial<Record<Route, JSX.Element>> = {
    home: <Home onNavigate={go} />,
    features: <Features onNavigate={go} />,
    about: <About onNavigate={go} />,
    'privacy-policy': <PrivacyPolicy />,
  }

  return (
    <div className={`flex flex-col ${isPublic ? '' : 'min-h-screen'}`}>
      <Navbar route={route} onNavigate={go} />
      <main
        key={route}
        className="flex flex-1 flex-col animate-fade-in"
      >
        {isPublic
          ? publicPages[route]
          : <Auth key={isLogin ? 'login' : 'signup'} initialMode={isLogin ? 'login' : 'signup'} />}
      </main>
      <Footer flush reserveChatSpace={isPublic} />
      {/* Hide the floating Ask Vetzora button on Login/Register (all Auth pages). */}
      {isPublic && <ChatWidget />}
    </div>
  )
}

export default function App() {
  const { user, loading } = useAuth()
  const scanned = window.location.hash.match(/^#\/pet\/([a-f0-9]+)/)
  if (scanned) return <PublicPet id={scanned[1]} />
  if (loading) return <p className="grid min-h-screen place-items-center font-semibold text-ink-500">Loading...</p>
  if (!user) return <PublicShell />
  if (user.mustChangePassword) return <TempPassword />

  return (
    <PetProvider key={user.id} userId={user.id}>
      <NotificationProvider userId={user.id}>
        <CartProvider userId={user.id}>
          <Shell />
        </CartProvider>
      </NotificationProvider>
    </PetProvider>
  )
}
