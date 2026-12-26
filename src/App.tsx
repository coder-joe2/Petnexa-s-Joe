import { useEffect } from 'react'
import Navbar from './components/Navbar'
import { FlaskConical } from 'lucide-react'
import Footer from './components/Footer'
import CartDrawer from './components/CartDrawer'
import ChatWidget from './components/ChatWidget'
import { useAuth } from './context/AuthContext'
import { PetProvider } from './context/PetContext'
import { CartProvider } from './context/CartContext'
import { useRoute, type Route } from './hooks/useRoute'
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

function Shell() {
  const { route, go, replace } = useRoute()
  const { user, isTesting } = useAuth()
  const isAdmin = user?.role === 'admin' || user?.role === 'owner'
  // The entry view ("/", "/home", "/addpet" or auth paths) is the Add Pet tab for signed-in users.
  const shellRoute: Route = route === 'home' || route === 'login' || route === 'register' || (route === 'admin' && !isAdmin) ? 'addpet' : route

  // Canonicalize the URL without adding a history entry so back/swipe-back keeps the exact entry.
  useEffect(() => {
    if (shellRoute !== route) replace(shellRoute)
  }, [shellRoute, route, replace])

  const pages: Record<Route, JSX.Element> = {
    home: <AddPet onNavigate={go} />,
    features: <Features onNavigate={go} />,
    about: <About onNavigate={go} />,
    addpet: <AddPet onNavigate={go} />,
    vaccination: <Vaccination onNavigate={go} />,
    emergency: <EmergencyQR onNavigate={go} />,
    community: <Community />,
    store: <Store />,
    analyzer: <AIAnalyzer />,
    profile: <Profile onNavigate={go} />,
    admin: <Admin />,
    login: <AddPet onNavigate={go} />,
    register: <AddPet onNavigate={go} />,
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar route={shellRoute} onNavigate={go} />
      {isTesting && (
        <div className="border-b border-amber-200 bg-amber-50 text-amber-800" role="status">
          <p className="container-x flex items-center justify-center gap-2 py-2 text-center text-xs font-semibold sm:text-sm">
            <FlaskConical className="h-4 w-4 shrink-0" /> Testing mode — changes you make are saved only in this browser.
          </p>
        </div>
      )}
      <main key={shellRoute} className="flex-1 animate-fade-in">{pages[shellRoute]}</main>
      <Footer onNavigate={go} />
      <CartDrawer />
      <ChatWidget />
    </div>
  )
}

const PUBLIC_ROUTES: Route[] = ['home', 'features', 'about']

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
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar route={route} onNavigate={go} />
      <main key={route} className="flex-1 animate-fade-in">
        {isPublic
          ? publicPages[route]
          : <Auth key={isLogin ? 'login' : 'signup'} initialMode={isLogin ? 'login' : 'signup'} />}
      </main>
      <Footer onNavigate={go} />
      <ChatWidget />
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
      <CartProvider userId={user.id}>
        <Shell />
      </CartProvider>
    </PetProvider>
  )
}
