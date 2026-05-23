import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'

import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import Dashboard from './pages/Dashboard'
import CertificateGenerator from './pages/CertificateGenerator'
import VerificationPage from './pages/VerificationPage'
import VerificationResult from './pages/VerificationResult'
import BlockchainLedger from './pages/BlockchainLedger'
import AIAnalysisPage from './pages/AIAnalysisPage'
import CertificatesListPage from './pages/CertificatesListPage'
import LSBSteganographyPage from './pages/LSBSteganographyPage'

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-dark-950">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-2 border-cyber-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-white/50 font-mono text-sm">Authenticating...</p>
      </div>
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  return children
}

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth()
  if (loading) return null
  if (user) return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'rgba(6,13,21,0.95)',
              color: '#fff',
              border: '1px solid rgba(0,212,255,0.2)',
              borderRadius: '0.75rem',
              backdropFilter: 'blur(12px)',
              fontFamily: 'Inter, sans-serif',
              fontSize: '14px'
            },
            success: { iconTheme: { primary: '#00ff88', secondary: '#020509' } },
            error: { iconTheme: { primary: '#ff2d78', secondary: '#020509' } }
          }}
        />
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/verify/:certificateId" element={<VerificationResult />} />

          {/* Auth */}
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

          {/* Protected */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/certificates" element={<ProtectedRoute><CertificatesListPage /></ProtectedRoute>} />
          <Route path="/issue" element={<ProtectedRoute roles={['admin', 'institution']}><CertificateGenerator /></ProtectedRoute>} />
          <Route path="/verify" element={<ProtectedRoute><VerificationPage /></ProtectedRoute>} />
          <Route path="/ledger" element={<ProtectedRoute><BlockchainLedger /></ProtectedRoute>} />
          <Route path="/ai" element={<ProtectedRoute><AIAnalysisPage /></ProtectedRoute>} />
          <Route path="/lsb" element={<ProtectedRoute><LSBSteganographyPage /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
