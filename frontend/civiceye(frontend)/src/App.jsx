
import { lazy, Suspense, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Toaster } from 'react-hot-toast'
import {
  API_BASE_URL,
  getToken,
  getUser,
  clearSession,
} from './lib/api'
import { supabase } from './lib/supabase'

import { HyperFramesBackdrop } from './HyperFramesPolish'

const AuthScreen = lazy(() => import('./AuthScreen'))
const Dashboard = lazy(() => import('./Dashboard'))
const AdminDashboard = lazy(() => import('./AdminDashboard'))
const SmartCityLoader3D = lazy(() => import('./components/SmartCityLoader3D'))

import {
  ShieldCheck,
  LockKeyhole,
  Activity,
  CheckCircle2,
  Fingerprint
} from 'lucide-react'


// ==========================================
// CINEMATIC ADMIN INITIALIZATION
// ==========================================

function AdminAccessLoader() {
  return (
    <div className="fixed inset-0 z-[9999] flex min-h-screen items-center justify-center overflow-hidden bg-[#050711] text-white">

      {/* Background effects */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(16,185,129,0.16),transparent_45%)]" />

      <div className="absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            'linear-gradient(rgba(52,211,153,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(52,211,153,0.18) 1px, transparent 1px)',
          backgroundSize: '56px 56px'
        }}
      />

      {/* Ambient glowing circles */}
      <motion.div
        className="absolute h-[420px] w-[420px] rounded-full border border-emerald-400/15"
        animate={{ rotate: 360, scale: [1, 1.06, 1] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
      />

      <motion.div
        className="absolute h-[300px] w-[300px] rounded-full border border-cyan-400/20"
        animate={{ rotate: -360 }}
        transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
      />

      {/* Scanning light */}
      <motion.div
        className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_25px_#34d399]"
        initial={{ top: '15%', opacity: 0 }}
        animate={{
          top: ['15%', '85%', '15%'],
          opacity: [0, 0.85, 0]
        }}
        transition={{
          duration: 2.4,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      />

      {/* Main content */}
      <div className="relative z-10 flex w-full max-w-lg flex-col items-center px-6 text-center">

        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: 'backOut' }}
          className="relative mb-9"
        >
          <motion.div
            className="absolute -inset-7 rounded-[40px] bg-cyan-400/20 blur-2xl"
            animate={{ opacity: [0.3, 0.8, 0.3] }}
            transition={{ duration: 2, repeat: Infinity }}
          />

          <div className="relative flex h-28 w-28 items-center justify-center rounded-[30px] border border-cyan-300/40 bg-gradient-to-br from-blue-500 to-cyan-500 shadow-[0_0_60px_rgba(34,211,238,0.35)]">
            <ShieldCheck size={58} strokeWidth={1.7} />

            <motion.div
              className="absolute inset-0 rounded-[30px] border-2 border-cyan-200"
              animate={{ opacity: [0, 0.8, 0], scale: [1, 1.15, 1.3] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </div>
        </motion.div>

        {/* Branding */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.7 }}
        >
          <h1 className="text-4xl font-black tracking-tight">
            Civic<span className="text-cyan-400">Eye</span>
          </h1>

          <p className="mt-3 text-[11px] font-black uppercase tracking-[0.35em] text-cyan-300">
            Secure Admin Access
          </p>
        </motion.div>

        {/* Initialization status */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur-xl"
        >

          <div className="flex items-center justify-center gap-2 text-sm font-bold text-slate-200">
            <Activity size={17} className="text-cyan-400" />
            Initializing Civic Command Centre
          </div>

          <p className="mt-2 text-xs text-slate-400">
            Establishing secure administrative environment...
          </p>

          {/* Progress bar */}
          <div className="mt-7 h-2 overflow-hidden rounded-full bg-slate-800">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 shadow-[0_0_15px_rgba(34,211,238,0.8)]"
              initial={{ width: '0%' }}
              animate={{ width: '100%' }}
              transition={{
                duration: 5,
                ease: 'linear'
              }}
            />
          </div>

          {/* Status indicators */}
          <div className="mt-6 grid grid-cols-3 gap-2">

            <div className="flex flex-col items-center gap-2">
              <LockKeyhole size={18} className="text-emerald-400" />
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Security
              </span>
              <CheckCircle2 size={13} className="text-emerald-400" />
            </div>

            <div className="flex flex-col items-center gap-2">
              <Fingerprint size={18} className="text-cyan-400" />
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Identity
              </span>
              <CheckCircle2 size={13} className="text-emerald-400" />
            </div>

            <div className="flex flex-col items-center gap-2">
              <Activity size={18} className="text-blue-400" />
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Systems
              </span>
              <CheckCircle2 size={13} className="text-emerald-400" />
            </div>

          </div>
        </motion.div>

        {/* Footer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-8 text-[10px] font-bold uppercase tracking-[0.25em] text-slate-600"
        >
          CivicEye · Intelligent Civic Operations · 2026
        </motion.p>

      </div>
    </div>
  )
}


// ==========================================
// MAIN APPLICATION
// ==========================================

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showIntro, setShowIntro] = useState(() => {
    const hash = window.location.hash || ''
    const search = window.location.search || ''
    if (hash.includes('access_token=') || search.includes('code=')) {
      return false
    }
    if (sessionStorage.getItem('civiceye_intro_seen') === '1') {
      return false
    }
    return true
  })

  function handleIntroComplete() {
    sessionStorage.setItem('civiceye_intro_seen', '1')
    setShowIntro(false)
  }

  // Restore existing session + pre-warm Render backend immediately
  useEffect(() => {
    fetch(`${API_BASE_URL}/health`).catch(() => {})
    const token = getToken()
    const savedUser = getUser()

    if (token && savedUser && savedUser.role) {
      setUser(savedUser)
    } else {
      clearSession()
      setUser(null)
    }

    setLoading(false)

    function handleUnauthorized() {
      clearSession()
      setUser(null)
    }

    window.addEventListener(
      'civiceye:unauthorized',
      handleUnauthorized
    )

    return () => {
      window.removeEventListener(
        'civiceye:unauthorized',
        handleUnauthorized
      )
    }
  }, [])

  // Successful login
  function handleLogin(loggedInUser) {
    setUser(loggedInUser)
  }

  // Logout
  async function handleLogout() {
    clearSession()
    await supabase.auth.signOut().catch(() => {})
    setUser(null)
  }

  if (showIntro) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#050711]" />}>
        <SmartCityLoader3D
          subtitle="Autonomous Urban Sustainability OS"
          durationMs={2000}
          onComplete={handleIntroComplete}
        />
      </Suspense>
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050711] text-white">
        Loading CivicEye...
      </div>
    )
  }

  if (!user) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#050711]" />}>
        <AuthScreen onLogin={handleLogin} />
      </Suspense>
    )
  }

  const role = String(user.role || '').toLowerCase()

  // Admin dashboard
  if (role === 'admin') {
    return (
      <Suspense fallback={<AdminAccessLoader />}>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#0f1014',
              color: '#f4f4f5',
              border: '1px solid rgba(255,255,255,0.1)',
              fontSize: '13px',
              borderRadius: '12px'
            }
          }}
        />
        <HyperFramesBackdrop />
        <AdminDashboard
          user={user}
          onLogout={handleLogout}
        />
      </Suspense>
    )
  }

  // Citizen dashboard
  if (role === 'citizen') {
    return (
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#050711] text-white">Loading Dashboard...</div>}>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#0f1014',
              color: '#f4f4f5',
              border: '1px solid rgba(255,255,255,0.1)',
              fontSize: '13px',
              borderRadius: '12px'
            }
          }}
        />
        <HyperFramesBackdrop />
        <Dashboard
          user={user}
          onLogout={handleLogout}
        />
      </Suspense>
    )
  }

  // Unknown role
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6">
      <h1 className="text-2xl font-bold">CivicEye</h1>

      <p>Your account role is not recognized.</p>

      <p className="text-sm text-slate-500">
        Please contact an administrator.
      </p>

      <button
        onClick={handleLogout}
        className="rounded-lg bg-blue-600 px-5 py-3 text-white"
      >
        Sign Out
      </button>
    </div>
  )
}
