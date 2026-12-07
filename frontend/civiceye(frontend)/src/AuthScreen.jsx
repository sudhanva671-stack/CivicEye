import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { apiRequest, saveSession } from './lib/api'
import { supabase } from './lib/supabase'
import CivicEyeLogo from './components/CivicEyeLogo'
import { HyperFramesBackdrop, TracingBeamDivider, DemoVideoModal } from './HyperFramesPolish'
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  ArrowRight,
  Sparkles,
  Loader2,
  ShieldCheck,
  Leaf,
  Play
} from 'lucide-react'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.5 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-2.1H12z"
      />
      <path
        fill="#34A853"
        d="M3.7 7.6l3.2 2.3C7.8 7.7 9.7 6 12 6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.5 2.5 12 2.5c-3.7 0-6.9 2.1-8.3 5.1z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.5c2.4 0 4.5-.8 6-2.2l-2.8-2.3c-.8.5-1.8.9-3.2.9-2.5 0-4.6-1.7-5.3-4l-3.2 2.5c1.5 3 4.6 5.1 8.5 5.1z"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.3c0-.7-.1-1.4-.2-2.1H12v3.9h5.4c-.3 1.3-1 2.4-2.1 3.1l2.8 2.3c1.7-1.6 3-4 3-7.2z"
      />
    </svg>
  )
}

export default function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [demoOpen, setDemoOpen] = useState(false)

  useEffect(() => {
    let active = true

    async function exchangeGoogleSession(session) {
      if (!session?.access_token || !active) return
      setGoogleLoading(true)
      setIsError(false)
      setMessage('Completing Google sign-in...')

      try {
        const data = await apiRequest('/api/v1/auth/google', {
          method: 'POST',
          body: JSON.stringify({
            access_token: session.access_token
          })
        })

        if (!active) return
        saveSession(data.access_token, data.user)
        if (window.location.hash || window.location.search.includes('code=')) {
          window.history.replaceState(null, '', window.location.pathname)
        }
        onLogin?.(data.user)
      } catch (error) {
        if (!active) return
        await supabase.auth.signOut().catch(() => {})
        setIsError(true)
        setMessage(error.message || 'Google sign-in failed. Please try again.')
      } finally {
        if (active) setGoogleLoading(false)
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data?.session) {
        exchangeGoogleSession(data.session)
      }
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        exchangeGoogleSession(session)
      }
    })

    return () => {
      active = false
      listener?.subscription?.unsubscribe()
    }
  }, [onLogin])

  async function handleGoogleLogin() {
    setGoogleLoading(true)
    setIsError(false)
    setMessage('')
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      })
      if (error) {
        throw error
      }
    } catch (error) {
      setGoogleLoading(false)
      setIsError(true)
      setMessage(error.message || 'Could not start Google login.')
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setIsError(false)
    setMessage('')

    try {
      if (mode === 'signup') {
        await apiRequest('/api/v1/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            full_name: name.trim(),
            email: email.trim(),
            password
          })
        })

        setMode('login')
        setPassword('')
        setMessage('Registration successful! Please sign in.')
      } else {
        const data = await apiRequest('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim(),
            password
          })
        })

        saveSession(data.access_token, data.user)
        onLogin?.(data.user)
        setMessage('Login successful!')
      }
    } catch (error) {
      setIsError(true)
      setMessage(
        error.message || 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setIsError(false)
    setMessage('')
  }

  function fillDemoAdmin() {
    setMode('login')
    setEmail('admin@civiceye.ai')
    setPassword('Admin@2026')
    setIsError(false)
    setMessage('Admin credentials filled. Click Login to enter Admin Command OS.')
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#07090b] via-[#06130e] to-[#080c0b] px-5 py-10 text-zinc-100">
      <HyperFramesBackdrop />
      <DemoVideoModal open={demoOpen} onClose={() => setDemoOpen(false)} />
      {/* Ambient Botanical-Carbon Aurora */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(16,185,129,0.14),transparent_48%)]" />
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(52,211,153,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(52,211,153,0.22) 1px, transparent 1px)',
            backgroundSize: '44px 44px'
          }}
        />
        <motion.div
          className="absolute -left-32 top-10 h-96 w-96 rounded-full bg-lime-400/10 blur-[140px]"
          animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.7, 0.35] }}
          transition={{ duration: 7, repeat: Infinity }}
        />
        <motion.div
          className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-emerald-500/10 blur-[140px]"
          animate={{ scale: [1.1, 1, 1.1], opacity: [0.3, 0.65, 0.3] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
      </div>

      {/* Authentication Card */}
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md overflow-hidden rounded-[28px] border border-emerald-500/20 bg-[#101514]/90 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.6)] backdrop-blur-2xl sm:p-9"
      >
        <div className="absolute left-0 top-0 h-[2px] w-full bg-gradient-to-r from-transparent via-lime-400 to-transparent" />

        {/* CivicEye Brand Header */}
        <div className="mb-7 text-center">
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, type: 'spring' }}
            className="mx-auto mb-4 flex justify-center"
          >
            <CivicEyeLogo size={68} />
          </motion.div>

          <h1 className="text-4xl font-black tracking-tight text-white">
            Civic<span className="bg-gradient-to-r from-lime-400 to-emerald-400 bg-clip-text text-transparent">Eye</span>
          </h1>

          <div className="mt-2.5 flex items-center justify-center gap-2">
            <Sparkles size={13} className="text-lime-400" />
            <p className="text-[10px] font-black uppercase tracking-[0.26em] text-emerald-300">
              Smart Cities &amp; Sustainability OS
            </p>
            <Sparkles size={13} className="text-lime-400" />
          </div>

          <p className="mt-2 text-xs text-zinc-400">
            Waste · Water · Traffic · Pollution · Sustainable Living
          </p>

          <button
            type="button"
            onClick={() => setDemoOpen(true)}
            className="mt-3.5 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 hover:text-emerald-200"
          >
            <Play size={12} className="fill-current" />
            Watch 30s Launch Film
          </button>

          <TracingBeamDivider className="mt-4" />
        </div>

        {/* Fast Google OAuth */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleLoading || loading}
          className="mb-5 flex w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-white px-4 py-3.5 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {googleLoading ? (
            <>
              <Loader2 size={18} className="animate-spin text-slate-700" />
              Connecting with Google...
            </>
          ) : (
            <>
              <GoogleIcon />
              Continue with Google
            </>
          )}
        </button>

        <div className="mb-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-500">
            or use email
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Login / Register Tabs */}
        <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#07090b] p-1">
          <button
            type="button"
            onClick={() => changeMode('login')}
            className={`rounded-lg py-2.5 text-xs font-black uppercase tracking-wider transition-all ${
              mode === 'login'
                ? 'bg-gradient-to-r from-lime-400 to-emerald-400 text-[#07090b] shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => changeMode('signup')}
            className={`rounded-lg py-2.5 text-xs font-black uppercase tracking-wider transition-all ${
              mode === 'signup'
                ? 'bg-gradient-to-r from-lime-400 to-emerald-400 text-[#07090b] shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence mode="wait">
            {mode === 'signup' && (
              <motion.div
                key="name"
                initial={{ opacity: 0, height: 0, y: -8 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -8 }}
              >
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Full Name
                </label>

                <div className="flex items-center rounded-xl border border-emerald-500/20 bg-[#07090b] px-4 transition-all focus-within:border-lime-400">
                  <User size={17} className="shrink-0 text-emerald-400" />
                  <input
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full border-0 bg-transparent p-3.5 text-sm text-white outline-none placeholder:text-zinc-500"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
              Email Address
            </label>

            <div className="flex items-center rounded-xl border border-emerald-500/20 bg-[#07090b] px-4 transition-all focus-within:border-lime-400">
              <Mail size={17} className="shrink-0 text-emerald-400" />
              <input
                required
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border-0 bg-transparent p-3.5 text-sm text-white outline-none placeholder:text-zinc-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
              Password
            </label>

            <div className="flex items-center rounded-xl border border-emerald-500/20 bg-[#07090b] px-4 transition-all focus-within:border-lime-400">
              <Lock size={17} className="shrink-0 text-emerald-400" />
              <input
                required
                minLength={mode === 'signup' ? 8 : 6}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
                className="w-full border-0 bg-transparent p-3.5 text-sm text-white outline-none placeholder:text-zinc-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="rounded-lg p-1.5 text-zinc-400 transition hover:text-white"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Message */}
          {message && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-xl border p-3 text-xs font-semibold ${
                isError
                  ? 'border-rose-400/30 bg-rose-400/10 text-rose-200'
                  : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
              }`}
            >
              {message}
            </motion.div>
          )}

          {/* Submit */}
          <motion.button
            whileHover={{ scale: loading ? 1 : 1.015 }}
            whileTap={{ scale: loading ? 1 : 0.98 }}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-lime-400 to-emerald-400 py-3.5 text-sm font-black text-[#07090b] shadow-lg shadow-lime-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Login to CivicEye'
                : 'Create Account'}
            {!loading && <ArrowRight size={17} />}
          </motion.button>
        </form>

        {/* Quick Demo Admin Helper */}
        <div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-[#07090b]/80 px-3.5 py-2.5 text-[11px]">
          <span className="flex items-center gap-1.5 text-zinc-400">
            <ShieldCheck size={14} className="text-lime-400" />
            Judge / Admin Demo?
          </span>
          <button
            type="button"
            onClick={fillDemoAdmin}
            className="font-bold text-lime-300 transition hover:text-lime-200"
          >
            Fill Admin Login →
          </button>
        </div>

        {/* Footer */}
        <div className="mt-6 border-t border-white/10 pt-4 text-center">
          <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
            <Leaf size={11} className="text-emerald-400" />
            CivicEye · Sustainability OS · 2026
          </p>
        </div>
      </motion.div>
    </div>
  )
}
