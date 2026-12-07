
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { apiRequest, saveSession } from './lib/api'
import {
  Shield,
  Eye,
  Mail,
  Lock,
  User,
  ArrowRight,
  Sparkles
} from 'lucide-react'

export default function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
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
      setMessage(
        error.message || 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setMessage('')
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#07111f] px-5 py-10 text-white">

      {/* Background atmosphere */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(0,217,255,0.12),transparent_45%)]" />

        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(0,217,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(0,217,255,0.15) 1px, transparent 1px)',
            backgroundSize: '42px 42px'
          }}
        />

        <motion.div
          className="absolute -left-32 top-10 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]"
          animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 7, repeat: Infinity }}
        />

        <motion.div
          className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-indigo-500/10 blur-[120px]"
          animate={{ scale: [1.1, 1, 1.1], opacity: [0.3, 0.7, 0.3] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
      </div>

      {/* Authentication card */}
      <motion.div
        initial={{ opacity: 0, y: 35, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md overflow-hidden rounded-[28px] border border-cyan-400/20 bg-[#0b1728]/90 p-7 shadow-[0_0_70px_rgba(0,217,255,0.09)] backdrop-blur-2xl sm:p-9"
      >

        {/* Top accent */}
        <div className="absolute left-0 top-0 h-[2px] w-full bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />

{/* CivicEye futuristic logo */}
<div className="mb-8 text-center">

  <motion.div
    initial={{ scale: 0.5, opacity: 0, rotate: -15 }}
    animate={{ scale: 1, opacity: 1, rotate: 0 }}
    transition={{ duration: 0.8, type: 'spring' }}
    className="relative mx-auto mb-5 flex h-24 w-24 items-center justify-center"
  >
    {/* Outer glow */}
    <motion.div
      className="absolute inset-0 rounded-[30px] bg-cyan-400/30 blur-2xl"
      animate={{ opacity: [0.3, 0.8, 0.3] }}
      transition={{ duration: 2, repeat: Infinity }}
    />

    {/* Rotating border */}
    <motion.div
      className="absolute inset-0 rounded-[30px] border border-cyan-300/60"
      animate={{ rotate: 360 }}
      transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
    />

    {/* Main logo */}
    <div className="relative flex h-20 w-20 items-center justify-center rounded-[25px] border border-cyan-300/50 bg-gradient-to-br from-[#123d70] via-[#075985] to-[#06b6d4] shadow-[0_0_35px_rgba(0,217,255,0.35)]">

      <Shield
        size={57}
        strokeWidth={1.5}
        className="text-cyan-100"
      />

      {/* Eye symbol */}
      <div className="absolute flex items-center justify-center">
        <Eye
          size={27}
          strokeWidth={2.2}
          className="text-white drop-shadow-[0_0_8px_rgba(0,217,255,1)]"
        />
      </div>
    </div>
  </motion.div>

  <h1 className="text-4xl font-black tracking-tight text-white">
    Civic<span className="text-cyan-400">Eye</span>
  </h1>

  <div className="mt-3 flex items-center justify-center gap-2">
    <Sparkles size={13} className="text-cyan-400" />
    <p className="text-[10px] font-black uppercase tracking-[0.28em] text-cyan-300">
      Intelligent Civic Operations
    </p>
    <Sparkles size={13} className="text-cyan-400" />
  </div>

  <p className="mt-3 text-sm text-slate-400">
    Smart City Issue Intelligence Platform
  </p>
</div>
        {/* Login / Register tabs */}
        <div className="mb-7 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#07111f] p-1.5">

          <button
            type="button"
            onClick={() => changeMode('login')}
            className={`relative rounded-lg py-3 text-sm font-bold transition-all ${
              mode === 'login'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-[0_0_20px_rgba(0,217,255,0.2)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => changeMode('signup')}
            className={`relative rounded-lg py-3 text-sm font-bold transition-all ${
              mode === 'signup'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-[0_0_20px_rgba(0,217,255,0.2)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">

          <AnimatePresence mode="wait">

            {mode === 'signup' && (
              <motion.div
                key="name"
                initial={{ opacity: 0, height: 0, y: -8 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -8 }}
              >
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  Full Name
                </label>

                <div className="flex items-center rounded-xl border border-white/10 bg-[#07111f] px-4 transition-all focus-within:border-cyan-400 focus-within:shadow-[0_0_15px_rgba(0,217,255,0.1)]">
                  <User size={18} className="shrink-0 text-cyan-400" />

                  <input
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full border-0 bg-transparent p-3.5 text-sm text-white outline-none placeholder:text-slate-500"
                  />
                </div>
              </motion.div>
            )}

          </AnimatePresence>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-300">
              Email Address
            </label>

            <div className="flex items-center rounded-xl border border-white/10 bg-[#07111f] px-4 transition-all focus-within:border-cyan-400 focus-within:shadow-[0_0_15px_rgba(0,217,255,0.1)]">
              <Mail size={18} className="shrink-0 text-cyan-400" />

              <input
                required
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border-0 bg-transparent p-3.5 text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-300">
              Password
            </label>

            <div className="flex items-center rounded-xl border border-white/10 bg-[#07111f] px-4 transition-all focus-within:border-cyan-400 focus-within:shadow-[0_0_15px_rgba(0,217,255,0.1)]">
              <Lock size={18} className="shrink-0 text-cyan-400" />

              <input
                required
                minLength={6}
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full border-0 bg-transparent p-3.5 text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>
          </div>

          {/* Message */}
          {message && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-3 text-sm text-cyan-200"
            >
              {message}
            </motion.div>
          )}

          {/* Submit */}
          <motion.button
            whileHover={{ scale: loading ? 1 : 1.015 }}
            whileTap={{ scale: loading ? 1 : 0.98 }}
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 py-4 font-bold text-white shadow-[0_0_25px_rgba(0,217,255,0.2)] transition-all hover:shadow-[0_0_35px_rgba(0,217,255,0.35)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Login to CivicEye'
                : 'Create Account'
            }

            {!loading && <ArrowRight size={18} />}
          </motion.button>

        </form>

        {/* Footer */}
        <div className="mt-8 border-t border-white/10 pt-5 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            <span className="text-cyan-400">●</span> Secure Citizen Access
          </p>

          <p className="mt-2 text-[10px] text-slate-600">
            CivicEye · Intelligent Civic Operations · 2026
          </p>
        </div>

      </motion.div>
    </div>
  )
}
