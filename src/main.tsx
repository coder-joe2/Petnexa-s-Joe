import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import VersionUpdater from './components/VersionUpdater'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { migrateLegacyStorage } from './lib/brandStorage'
import './index.css'

migrateLegacyStorage()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ToastProvider>
      <AuthProvider>
        <App />
        <VersionUpdater />
      </AuthProvider>
    </ToastProvider>
  </React.StrictMode>,
)
