
import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { apiRequest, API_BASE_URL, getUser, clearSession } from './lib/api'
import { supabase } from './lib/supabase'
import LiveGpsLocationPicker from './components/LiveGpsLocationPicker'
import SustainabilityCommandCenter from './components/SustainabilityCommandCenter'
import CivicEyeLogo from './components/CivicEyeLogo'
import CommandPalette from './components/CommandPalette'
import AiCityCopilot from './components/AiCityCopilot'
import { DemoVideoModal, ScrollProgressBeam } from './HyperFramesPolish'
import {
  LayoutDashboard, ClipboardList, MapPin, Plus, Clock,
  CheckCircle2, AlertCircle, Search, LogOut, X, Loader2,
  FileText, RefreshCw, ArrowUpRight, ShieldCheck, Sparkles,
  Activity, Building2, ChevronRight, Menu, Zap, Droplets,
  Trash2, HeartPulse, Construction, CalendarDays, Check,
  Send, Bell, Globe2, Copy, ImagePlus, Eye, Trash, Leaf, Wand2, Command, Bot, Play, Mic, MicOff
} from 'lucide-react'

const categories = [
  'Waste Management',
  'Water Conservation',
  'Traffic Control',
  'Pollution Reduction',
  'Sustainable Living',
  'Roads and Infrastructure',
  'Electricity',
  'Public Health'
]

const initialForm = {
  title: '',
  description: '',
  category: 'Waste Management',
  address: '',
  latitude: '',
  longitude: ''
}

const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const pageVariants = {
  initial: { opacity: 0, y: 16, scale: 0.985 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] }
  },
  exit: {
    opacity: 0,
    y: -10,
    scale: 0.99,
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
  }
}

function normalizeStatus(status = '') {
  return String(status).toLowerCase().replaceAll('_', ' ').trim()
}


function statusStyle(status = '') {
  const value = normalizeStatus(status)

  if (['resolved', 'completed'].includes(value)) {
    return {
      label: 'Resolved',
      classes: 'bg-emerald-400/10 text-emerald-300 border border-emerald-400/20',
      dot: 'bg-emerald-400'
    }
  }

  if (value === 'in progress' || value === 'inprogress') {
    return {
      label: 'In Progress',
      classes: 'bg-blue-400/10 text-blue-300 border border-blue-400/20',
      dot: 'bg-blue-400'
    }
  }

  if (value === 'rejected') {
    return {
      label: 'Rejected',
      classes: 'bg-rose-400/10 text-rose-300 border border-rose-400/20',
      dot: 'bg-rose-400'
    }
  }

  if (value === 'assigned') {
    return {
      label: 'Assigned',
      classes: 'bg-violet-400/10 text-violet-300 border border-violet-400/20',
      dot: 'bg-violet-400'
    }
  }

  if (value === 'under review') {
    return {
      label: 'Under Review',
      classes: 'bg-amber-400/10 text-amber-300 border border-amber-400/20',
      dot: 'bg-amber-400'
    }
  }

  return {
    label: 'Pending',
    classes: 'bg-amber-400/10 text-amber-300 border border-amber-400/20',
    dot: 'bg-amber-400'
  }
}

function dateLabel(date) {
  if (!date) return 'Date unavailable'

  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return 'Date unavailable'

  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

function categoryIcon(category = '') {
  if (category.includes('Water')) return Droplets
  if (category.includes('Electricity')) return Zap
  if (category.includes('Sanitation')) return Trash2
  if (category.includes('Health')) return HeartPulse
  return Construction
}

function StatusBadge({ status }) {
  const style = statusStyle(status)

  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${style.classes}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  )
}



function StatCard({ title, value, subtitle, icon: Icon, color }) {
  const accent = {
    'bg-cyan-500': {
      border: 'hover:border-cyan-400/60',
      glow: 'bg-cyan-400/[0.10]',
      line: 'via-cyan-400/70',
    },
    'bg-amber-500': {
      border: 'hover:border-amber-400/60',
      glow: 'bg-amber-400/[0.10]',
      line: 'via-amber-400/70',
    },
    'bg-blue-500': {
      border: 'hover:border-blue-400/60',
      glow: 'bg-blue-400/[0.10]',
      line: 'via-blue-400/70',
    },
    'bg-emerald-500': {
      border: 'hover:border-emerald-400/60',
      glow: 'bg-emerald-400/[0.10]',
      line: 'via-emerald-400/70',
    },
  }

  const theme = accent[color] || accent['bg-cyan-500']

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0f1014] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] transition-colors hover:border-white/[0.16]"
    >
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-zinc-400">
            {title}
          </p>

          <p className="mt-2.5 font-mono text-3xl font-bold tracking-tight text-zinc-50 tabular-nums">
            {value}
          </p>

          <p className="mt-1.5 text-[11px] text-zinc-500">
            {subtitle}
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 transition group-hover:border-emerald-400/30 group-hover:text-emerald-400">
          <Icon size={18} />
        </div>
      </div>

      {/* Subtle Telemetry Sparkline */}
      <svg className="mt-4 h-6 w-full opacity-55 transition-opacity group-hover:opacity-90" viewBox="0 0 120 24" fill="none">
        <path
          d="M2 18 L22 14 L42 16 L62 9 L82 12 L102 5 L118 7"
          stroke="currentColor"
          className="text-emerald-400"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </motion.div>
  )
}

function ComplaintList({
  complaints,
  loading,
  onRefresh,
  onNew,
  onTrack
}) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-cyan-400/15 bg-[#0c1b2e] px-6 py-16 shadow-xl shadow-black/20">
        <Loader2 className="animate-spin text-cyan-400" size={30} />
        <p className="mt-4 font-semibold text-slate-200">
          Loading your complaints...
        </p>
      </div>
    )
  }

  if (!complaints.length) {
    return (
      <div className="rounded-2xl border border-dashed border-cyan-400/25 bg-[#0c1b2e] px-6 py-14 text-center shadow-xl shadow-black/20">
        <FileText size={34} className="mx-auto text-cyan-400" />
        <h3 className="mt-4 text-lg font-bold text-white">
          No complaints found
        </h3>
        <p className="mt-2 text-sm text-slate-400">
          Your submitted civic reports will appear here.
        </p>
        <button
          onClick={onNew}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-[#07111f] shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400"
        >
          <Plus size={17} /> Report an Issue
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-400">
          {complaints.length} {complaints.length === 1 ? 'complaint' : 'complaints'} found
        </p>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/15 px-3 py-2 text-xs font-bold text-cyan-300 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {complaints.map((complaint) => {
        const Icon = categoryIcon(complaint.category)

        return (
          <article
            key={complaint.id}
            className="rounded-2xl border border-white/[0.08] bg-[#0f1014] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.16]"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-emerald-400">
                  <Icon size={19} />
                </div>

                <div className="min-w-0">
                  <h3 className="font-bold text-zinc-50">
                    {complaint.title}
                  </h3>

                  <p className="mt-1 font-mono text-xs font-semibold text-emerald-400">
                    {complaint.tracking_id || 'Tracking ID pending'}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={13} />
                      {dateLabel(complaint.created_at)}
                    </span>

                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} />
                      {complaint.location || 'Location not provided'}
                    </span>
                  </div>
                </div>
              </div>

              <StatusBadge status={complaint.status} />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4">
              {complaint.image_path && (
                <a
                  href={`${API_BASE_URL}/uploads/${complaint.image_path.replace(/^\/+/, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-bold text-cyan-400 transition hover:text-cyan-200"
                >
                  <Eye size={14} /> View attached photograph
                </a>
              )}

              {complaint.latitude != null && complaint.longitude != null && (
                <a
                  href={`https://www.google.com/maps?q=${complaint.latitude},${complaint.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 transition hover:text-emerald-300"
                >
                  <MapPin size={14} /> Open in Google Maps
                </a>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-cyan-400/10 pt-4">
              <span className="rounded-lg border border-cyan-400/10 bg-[#07111f] px-3 py-1.5 text-xs font-semibold text-slate-300">
                {complaint.category}
              </span>

              <button
                type="button"
                onClick={() => onTrack(complaint.tracking_id)}
                disabled={!complaint.tracking_id}
                className="inline-flex items-center gap-1 text-xs font-bold text-cyan-400 transition hover:text-cyan-200 disabled:opacity-40"
              >
                View tracking status <ChevronRight size={14} />
              </button>
            </div>
          </article>
        )
      })}
    </div>
  )
}


function TrackingModal({ complaint, loading, error, onClose }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setCopied(false)
  }, [complaint?.tracking_id])

  async function copyTrackingId() {
    try {
      await navigator.clipboard.writeText(complaint.tracking_id)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <AnimatePresence>
      {(complaint || loading || error) && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020812]/85 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-3xl border border-emerald-500/20 bg-[#101514] shadow-2xl shadow-black/60"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-emerald-500/15 bg-[#0a120f] px-6 py-5 text-white">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
                  Complaint Tracking
                </p>
                <h2 className="mt-2 text-xl font-black">
                  Track Your Report
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Monitor your civic complaint progress
                </p>
              </div>

              <button
                onClick={onClose}
                className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-300"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="max-h-[70vh] overflow-y-auto p-6">

              {loading && (
                <div className="flex flex-col items-center py-12">
                  <Loader2 size={35} className="animate-spin text-cyan-400" />
                  <p className="mt-4 font-bold text-slate-200">
                    Fetching complaint details...
                  </p>
                </div>
              )}

              {error && !loading && (
                <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 p-5 text-center">
                  <AlertCircle size={30} className="mx-auto text-rose-400" />
                  <p className="mt-3 font-bold text-rose-300">
                    Unable to track complaint
                  </p>
                  <p className="mt-2 text-sm text-slate-300">{error}</p>
                  <button
                    onClick={onClose}
                    className="mt-4 rounded-xl bg-rose-500 px-5 py-2 text-sm font-bold text-white hover:bg-rose-400"
                  >
                    Close
                  </button>
                </div>
              )}

              {complaint && !loading && (
                <div>

                  {/* Tracking ID */}
                  <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.06] p-4">
                    <p className="text-xs font-black uppercase tracking-widest text-cyan-400">
                      Your Tracking ID
                    </p>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="break-all text-lg font-black text-white">
                        {complaint.tracking_id}
                      </p>

                      <button
                        onClick={copyTrackingId}
                        className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs font-bold text-cyan-300 transition hover:bg-cyan-400/20"
                      >
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        {copied ? 'Copied!' : 'Copy ID'}
                      </button>
                    </div>
                  </div>

                  {/* Complaint heading */}
                  <div className="mt-5 rounded-xl border border-cyan-400/15 bg-[#10243a] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="font-black text-white">
                          {complaint.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-400">
                          Last updated: {dateLabel(complaint.updated_at)}
                        </p>
                      </div>
                      <StatusBadge status={complaint.status} />
                    </div>
                  </div>

                  {/* Description */}
                  <div className="mt-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                      Description
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      {complaint.description || 'No description available.'}
                    </p>
                  </div>

                  {/* Details grid */}
                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-cyan-400/10 bg-[#10243a] p-4">
                      <p className="text-xs font-bold text-slate-400">
                        Category
                      </p>
                      <p className="mt-2 text-sm font-bold text-white">
                        {complaint.category}
                      </p>
                    </div>

                    <div className="rounded-xl border border-cyan-400/10 bg-[#10243a] p-4">
                      <p className="text-xs font-bold text-slate-400">
                        Location
                      </p>
                      <p className="mt-2 text-sm font-bold text-white">
                        {complaint.location || 'Not provided'}
                      </p>
                    </div>

                    <div className="rounded-xl border border-cyan-400/10 bg-[#10243a] p-4">
                      <p className="text-xs font-bold text-slate-400">
                        Submitted
                      </p>
                      <p className="mt-2 text-sm font-bold text-white">
                        {dateLabel(complaint.created_at)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-cyan-400/10 bg-[#10243a] p-4">
                      <p className="text-xs font-bold text-slate-400">
                        Last Updated
                      </p>
                      <p className="mt-2 text-sm font-bold text-white">
                        {dateLabel(complaint.updated_at)}
                      </p>
                    </div>
                  </div>

                  {/* Photograph */}
                  {complaint.image_path && (
                    <div className="mt-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                        Attached Photograph
                      </p>
                      <img
                        src={`${API_BASE_URL}/uploads/${complaint.image_path.replace(/^\/+/, '')}`}
                        alt="Complaint evidence"
                        className="mt-3 max-h-64 rounded-xl border border-cyan-400/20 bg-[#07111f] object-contain"
                      />
                    </div>
                  )}

                  {/* Security information */}
                  <div className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4">
                    <div className="flex items-start gap-3">
                      <ShieldCheck size={20} className="shrink-0 text-emerald-400" />
                      <div>
                        <p className="text-sm font-bold text-emerald-300">
                          Secure Complaint Tracking
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-400">
                          These details are retrieved from your authenticated citizen account.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Done button */}
                  <button
                    onClick={onClose}
                    className="mt-6 w-full rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 py-3.5 text-sm font-black text-[#07111f] shadow-lg shadow-cyan-500/20 transition hover:from-cyan-400 hover:to-blue-400"
                  >
                    Done
                  </button>

                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}


function CinematicLoader() {
  const routePath =
    'M65 225 C100 210 115 120 190 150 S280 245 335 150 S420 80 435 65'

  return (
    <div className="fixed inset-0 z-[9999] flex min-h-screen items-center justify-center overflow-hidden bg-[#050d19] text-white">

      {/* Background grid */}
      <div className="absolute inset-0 opacity-25">
        <svg
          viewBox="0 0 500 500"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <pattern
              id="civicCityGrid"
              width="55"
              height="55"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M55 0H0V55"
                fill="none"
                stroke="#31516c"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect width="500" height="500" fill="url(#civicCityGrid)" />

          <g fill="none" stroke="#52718a" strokeWidth="7" opacity="0.4">
            <path d="M-30 110 L530 390" />
            <path d="M80 -30 L330 530" />
            <path d="M-30 340 L530 80" />
            <path d="M410 -30 L130 530" />
          </g>
        </svg>
      </div>

      {/* Ambient glow */}
      <div className="absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/10 blur-[120px]" />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center px-5">

        {/* Navigation panel */}
        <motion.div
          initial={{ opacity: 0, y: 25, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7 }}
          className="mb-8 w-full overflow-hidden rounded-3xl border border-cyan-400/20 bg-[#0b1a2b]/90 p-3 shadow-2xl shadow-cyan-950/40 backdrop-blur-xl"
        >

          <div className="mb-3 flex items-center justify-between px-2">
            <div>
              <span className="text-xs font-bold tracking-[0.25em] text-cyan-300">
                CIVICEYE
              </span>
              <p className="mt-1 text-[9px] tracking-[0.2em] text-slate-500">
                SMART CIVIC NETWORK
              </p>
            </div>

            <span className="flex items-center gap-2 text-[10px] font-semibold tracking-wider text-emerald-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              LIVE ROUTE
            </span>
          </div>

          {/* Animated city map */}
          <svg
            viewBox="0 0 500 300"
            className="w-full rounded-2xl bg-[#102238]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="civicLoaderGrid"
                width="35"
                height="35"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M35 0H0V35"
                  fill="none"
                  stroke="#29445d"
                  strokeWidth="1"
                />
              </pattern>

              <filter id="routeGlow">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <rect width="500" height="300" fill="url(#civicLoaderGrid)" />

            <g
              fill="none"
              stroke="#45627b"
              strokeWidth="9"
              opacity="0.35"
            >
              <path d="M-20 75 L520 230" />
              <path d="M100 -20 L390 330" />
              <path d="M-20 265 L520 65" />
            </g>

            <g
              fill="none"
              stroke="#7891a7"
              strokeWidth="2"
              opacity="0.35"
            >
              <path d="M-20 75 L520 230" />
              <path d="M100 -20 L390 330" />
              <path d="M-20 265 L520 65" />
            </g>

            {/* Route base */}
            <path
              d={routePath}
              fill="none"
              stroke="#164e63"
              strokeWidth="10"
              strokeLinecap="round"
            />

            {/* Glowing route */}
            <motion.path
              d={routePath}
              fill="none"
              stroke="#22d3ee"
              strokeWidth="4"
              strokeLinecap="round"
              filter="url(#routeGlow)"
              initial={{ pathLength: 0, opacity: 0.5 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                pathLength: {
                  duration: 5.0,
                  repeat: Infinity,
                  ease: 'easeInOut'
                },
                opacity: {
                  duration: 1.5,
                  repeat: Infinity,
                  repeatType: 'reverse'
                }
              }}
            />

            {/* Route points */}
            {[
              [65, 225],
              [190, 150],
              [335, 150],
              [435, 65]
            ].map(([cx, cy], index) => (
              <g key={index}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="10"
                  fill="#0e7490"
                  opacity="0.5"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r="5"
                  fill="#a5f3fc"
                />
              </g>
            ))}

            {/* Smooth moving navigation marker */}
            <circle
              r="15"
              fill="#22d3ee"
              opacity="0.15"
            >
              <animateMotion
                dur="5s"
                repeatCount="indefinite"
                path={routePath}
                rotate="0"
              />
            </circle>

            <circle
              r="9"
              fill="#ffffff"
              stroke="#22d3ee"
              strokeWidth="4"
              filter="url(#routeGlow)"
            >
              <animateMotion
                dur="5s"
                repeatCount="indefinite"
                path={routePath}
                rotate="0"
              />
            </circle>

            {/* Labels */}
            <g
              fill="#a5f3fc"
              fontSize="11"
              fontWeight="700"
              letterSpacing="1"
            >
              <text x="28" y="270">START</text>
              <text x="365" y="35">DESTINATION</text>
            </g>
          </svg>

          <div className="flex items-center justify-between px-2 pt-3 text-[10px] text-slate-400">
            <span>Mapping civic connections...</span>
            <span className="font-bold text-cyan-300">GPS ACTIVE</span>
          </div>
        </motion.div>

        {/* Branding */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2 }}
          className="text-center"
        >

          {/* Custom CivicEye logo */}
          <motion.div
            animate={{
              y: [0, -5, 0],
              boxShadow: [
                '0 0 20px rgba(34,211,238,0.12)',
                '0 0 38px rgba(34,211,238,0.3)',
                '0 0 20px rgba(34,211,238,0.12)'
              ]
            }}
            transition={{
              duration: 2.5,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
            className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-[28px] border border-cyan-300/30 bg-gradient-to-br from-cyan-400/20 via-blue-500/10 to-indigo-500/20"
          >
            <svg
              viewBox="0 0 100 100"
              className="h-16 w-16"
              fill="none"
            >
              {/* Location shield */}
              <path
                d="M50 7 L84 20 V46 C84 67 69 83 50 94 C31 83 16 67 16 46 V20 Z"
                stroke="#22d3ee"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />

              {/* Eye shape */}
              <path
                d="M26 48 Q50 22 74 48 Q50 75 26 48Z"
                fill="#22d3ee"
                fillOpacity="0.13"
                stroke="#67e8f9"
                strokeWidth="3"
                strokeLinejoin="round"
              />

              {/* Iris */}
              <circle
                cx="50"
                cy="48"
                r="11"
                fill="#22d3ee"
              />

              {/* Pupil */}
              <circle
                cx="50"
                cy="48"
                r="5"
                fill="#07111f"
              />

              {/* Highlight */}
              <circle
                cx="54"
                cy="44"
                r="2.5"
                fill="white"
              />

              {/* Lower connection point */}
              <path
                d="M50 65 V77"
                stroke="#67e8f9"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>

          <h1 className="text-4xl font-black tracking-[0.16em]">
            CIVIC<span className="text-cyan-400">EYE</span>
          </h1>

          <p className="mt-3 text-sm tracking-wide text-slate-300">
            Connecting Citizens to Better Cities
          </p>

          <p className="mt-1 text-[10px] font-semibold tracking-[0.25em] text-cyan-500/80">
            SEE THE ISSUE. SOLVE THE ISSUE.
          </p>

          {/* Progress bar */}
          <div className="mx-auto mt-8 h-1.5 w-56 overflow-hidden rounded-full bg-slate-800">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400"
              animate={{ width: ['0%', '100%'] }}
              transition={{
                duration: 2.5,
                repeat: Infinity,
                ease: 'easeInOut'
              }}
            />
          </div>

          <p className="mt-5 animate-pulse text-[10px] font-semibold tracking-[0.22em] text-cyan-300">
            INITIALIZING CIVIC EXPERIENCE...
          </p>
        </motion.div>
      </div>
    </div>
  )
}

export default function Dashboard({ onLogout, onOpenLanding }) {
  const [active, setActive] = useState('Overview')
  const user = getUser()

  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState(initialForm)

  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [duplicateWarning, setDuplicateWarning] = useState(null)
  const [confirmDuplicateSubmission, setConfirmDuplicateSubmission] = useState(false) 
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [trackingLoading, setTrackingLoading] = useState(false)
  const [trackingError, setTrackingError] = useState('')
  const [aiTriaging, setAiTriaging] = useState(false)
  const [aiTriageResult, setAiTriageResult] = useState(null)
  const [ecoScore, setEcoScore] = useState(null)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [copilotOpen, setCopilotOpen] = useState(false)
  const [demoOpen, setDemoOpen] = useState(false)
  const [listening, setListening] = useState(false)

  function toggleVoiceDictation() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRec) {
      toast.error('Voice dictation is not supported in this browser.')
      return
    }
    if (listening) return
    const rec = new SpeechRec()
    rec.lang = 'en-US'
    rec.interimResults = false
    rec.maxAlternatives = 1
    setListening(true)
    rec.onresult = (evt) => {
      const transcript = evt.results?.[0]?.[0]?.transcript?.trim()
      if (transcript) {
        setForm((prev) => ({
          ...prev,
          description: prev.description.trim()
            ? `${prev.description.trim()} ${transcript}`
            : transcript
        }))
        toast.success('Voice note added to description!')
      }
    }
    rec.onerror = () => {
      toast.error('Could not capture voice audio.')
      setListening(false)
    }
    rec.onend = () => setListening(false)
    rec.start()
  }

  useEffect(() => {
    function onKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    loadComplaints()
    apiRequest('/api/v1/sustainability/eco-score')
      .then(setEcoScore)
      .catch(() => {})
  }, [])

  async function handleAiTriage() {
    setAiTriaging(true)
    setError('')
    try {
      const payload = new FormData()
      payload.append('notes', `${form.title} ${form.description}`.trim())
      if (imageFile) {
        payload.append('image', imageFile)
      }
      const res = await apiRequest('/api/v1/sustainability/ai-triage', {
        method: 'POST',
        body: payload
      })
      setAiTriageResult(res)
      toast.success(`AI Triage: ${res.category} (${res.severity})`)
      setForm((prev) => {
        const userDesc = prev.description.trim()
        const aiDesc = (res.suggested_description || '').trim()
        const mergedDesc =
          userDesc && aiDesc && !userDesc.includes(aiDesc) && userDesc.length < 180
            ? `${userDesc} — ${aiDesc}`
            : aiDesc || prev.description
        return {
          ...prev,
          category: res.category || prev.category,
          title: res.suggested_title || prev.title,
          description: mergedDesc
        }
      })
    } catch (err) {
      setError(err.message || 'AI Auto-Triage could not analyze the issue.')
    } finally {
      setAiTriaging(false)
    }
  }

  useEffect(() => {
    if (!imageFile) {
      setImagePreview('')
      return
    }

    const previewUrl = URL.createObjectURL(imageFile)
    setImagePreview(previewUrl)

    return () => URL.revokeObjectURL(previewUrl)
  }, [imageFile])

  async function loadComplaints() {
    setLoading(true)

    let timeoutId

    try {
      const data = await Promise.race([
        apiRequest('/api/v1/complaints/my'),
        new Promise((_, reject) => {
          timeoutId = setTimeout(() => {
            reject(
              new Error(
                'The server is taking too long to respond. Please check that your backend is running and try refreshing.'
              )
            )
          }, 12000)
        })
      ])

      setComplaints(Array.isArray(data) ? data : [])
      setError('')
    } catch (err) {
      console.error('Complaint loading error:', err)
      setError(err.message || 'Unable to load complaints.')
    } finally {
      clearTimeout(timeoutId)
      setLoading(false)
    }
  }

  async function logout() {
    clearSession()
    await supabase.auth.signOut().catch(() => {})
    if (onLogout) {
      onLogout()
    } else {
      window.location.reload()
    }
  }

  function handleImageChange(e) {
    const file = e.target.files?.[0]

    if (!file) return

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Please select a JPG, PNG or WEBP image.')
      e.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError('Image size must be 5 MB or less.')
      e.target.value = ''
      return
    }

    setError('')
    setImageFile(file)
  }

  function removeImage() {
    setImageFile(null)
    setImagePreview('')

    const input = document.getElementById('complaint-image')
    if (input) input.value = ''
  }

  async function openTracking(trackingId) {
    if (!trackingId) {
      setTrackingError('Tracking ID is not available.')
      return
    }

    setSelectedComplaint(null)
    setTrackingError('')
    setTrackingLoading(true)

    try {
      const data = await apiRequest(
        `/api/v1/complaints/track/${encodeURIComponent(trackingId)}`
      )
      setSelectedComplaint(data)
    } catch (err) {
      console.error('Complaint tracking error:', err)
      setTrackingError(err.message || 'Unable to fetch tracking details.')
    } finally {
      setTrackingLoading(false)
    }
  }

  function closeTracking() {
    setSelectedComplaint(null)
    setTrackingError('')
    setTrackingLoading(false)
  }

function updateField(e) {
  setForm((previous) => ({
    ...previous,
    [e.target.name]: e.target.value
  }))

  // If the citizen edits anything, require a fresh duplicate check.
  setConfirmDuplicateSubmission(false)
  setDuplicateWarning(null)
}

function handleLocationChange(patch) {
  setForm((previous) => ({
    ...previous,
    ...patch
  }))

  setConfirmDuplicateSubmission(false)
  setDuplicateWarning(null)
}


async function submitComplaint(e) {
  e.preventDefault()
  console.log('SUBMIT BUTTON CLICKED')
  console.log('FORM DATA:', form)
  setMessage('')
  setError('')

  if (!user) {
    setError('Please sign in again before submitting a complaint.')
    return
  }

  if (
    !form.title.trim() ||
    !form.description.trim() ||
    !form.address.trim()
  ) {
    setError('Please enter the complaint title, description and issue location.')
    return
  }

  if (
    (form.latitude && !Number.isFinite(Number(form.latitude))) ||
    (form.longitude && !Number.isFinite(Number(form.longitude)))
  ) {
    setError('Please enter valid latitude and longitude values.')
    return
  }

  if (
    (form.latitude && (Number(form.latitude) < -90 || Number(form.latitude) > 90)) ||
    (form.longitude && (Number(form.longitude) < -180 || Number(form.longitude) > 180))
  ) {
    setError('Latitude must be between -90 and 90, and longitude between -180 and 180.')
    return
  }

  setSubmitting(true)

  try {
    // STEP 1: Check for possible duplicate complaints.
    if (!confirmDuplicateSubmission) {
      const params = new URLSearchParams({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category
      })

      if (form.latitude.trim()) {
        params.append('latitude', form.latitude.trim())
      }

      if (form.longitude.trim()) {
        params.append('longitude', form.longitude.trim())
      }

      const duplicateResult = await apiRequest(
        `/api/v1/complaints/check-duplicates?${params.toString()}`
      )

if (duplicateResult?.possible_duplicates_found) {
  console.log('DUPLICATE DETECTED:', duplicateResult)

  setDuplicateWarning(duplicateResult)
  setSubmitting(false)
  toast('Possible duplicate detected — review at top or continue anyway.', { icon: '⚠️' })
  window.scrollTo({ top: 0, behavior: 'smooth' })
  return
}
    }

    // STEP 2: Submit the complaint.
    const payload = new FormData()

    payload.append('title', form.title.trim())
    payload.append('description', form.description.trim())
    payload.append('category', form.category)
    payload.append('location', form.address.trim())

    if (form.latitude.trim()) {
      payload.append('latitude', form.latitude.trim())
    }

    if (form.longitude.trim()) {
      payload.append('longitude', form.longitude.trim())
    }

    if (imageFile) {
      payload.append('image', imageFile)
    }

    const data = await apiRequest('/api/v1/complaints/with-image', {
      method: 'POST',
      body: payload
    })

    setMessage(
      `Complaint submitted successfully! Your tracking ID is ${data.tracking_id || 'generated successfully'}.`
    )

    setDuplicateWarning(null)
    setConfirmDuplicateSubmission(false)
    setForm(initialForm)
    setImageFile(null)
    setImagePreview('')
    setSearch('')
    setActive('My Complaints')

    const input = document.getElementById('complaint-image')
    if (input) input.value = ''

    await loadComplaints()

  } catch (err) {
    console.error('Complaint submission error:', err)
    setError(err.message || 'Something went wrong. Please try again.')
    toast.error(err.message || 'Could not submit complaint.')
    setConfirmDuplicateSubmission(false)
  } finally {
    setSubmitting(false)
  }
}
  const total = complaints.length

  const pending = complaints.filter((c) => {
    const status = normalizeStatus(c.status)
    return ['submitted', 'under review', 'assigned', 'pending'].includes(status)
  }).length

  const inProgress = complaints.filter((c) => {
    const status = normalizeStatus(c.status)
    return status === 'in progress' || status === 'inprogress'
  }).length

  const resolved = complaints.filter((c) => {
    const status = normalizeStatus(c.status)
    return ['resolved', 'completed'].includes(status)
  }).length

  const filteredComplaints = useMemo(() => {
    const query = search.trim().toLowerCase()
    return complaints.filter((complaint) => {
      const st = normalizeStatus(complaint.status)
      if (statusFilter === 'Pending' && !['submitted', 'under review', 'assigned', 'pending'].includes(st)) {
        return false
      }
      if (statusFilter === 'In Progress' && st !== 'in progress' && st !== 'inprogress') {
        return false
      }
      if (statusFilter === 'Resolved' && !['resolved', 'completed'].includes(st)) {
        return false
      }
      if (!query) return true
      return [
        complaint.title,
        complaint.tracking_id,
        complaint.category,
        complaint.status,
        complaint.location
      ].some((value) => String(value || '').toLowerCase().includes(query))
    })
  }, [complaints, search, statusFilter])

  const firstName =
    user?.full_name?.trim()?.split(/\s+/)[0] ||
    user?.email?.split('@')[0]?.split(/[._-]/)[0] ||
    'Citizen'

  const navItems = [
    { name: 'Overview', icon: LayoutDashboard },
    { name: 'Sustainability OS', icon: Leaf },
    { name: 'New Complaint', icon: Plus },
    { name: 'My Complaints', icon: ClipboardList }
  ]

  function navigate(name) {
    setActive(name)
    setMobileMenu(false)
    setMessage('')
    setError('')
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#09090b] text-zinc-100">
      <AiCityCopilot open={copilotOpen} onClose={() => setCopilotOpen(false)} />
      <DemoVideoModal open={demoOpen} onClose={() => setDemoOpen(false)} />
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        actions={[
          { id: 'cop', label: 'Open AI City Copilot', hint: 'Ask live questions about AQI, waste bins & water', icon: Bot, onSelect: () => setCopilotOpen(true) },
          { id: 'ov', label: 'Go to Overview', hint: 'Executive summary & Eco-Score', icon: LayoutDashboard, onSelect: () => navigate('Overview') },
          { id: 'sus', label: 'Open Sustainability OS', hint: 'Live Google Maps, IoT sensors & Open-Meteo AQI', icon: Leaf, onSelect: () => navigate('Sustainability OS') },
          { id: 'new', label: 'Report New Issue', hint: 'Live GPS + AI Photo Auto-Triage', icon: Plus, onSelect: () => navigate('New Complaint') },
          { id: 'my', label: 'View My Complaints', hint: `${total} submitted reports`, icon: ClipboardList, onSelect: () => navigate('My Complaints') },
          { id: 'ref', label: 'Refresh Live Data', hint: 'Sync latest reports from Supabase', icon: RefreshCw, onSelect: loadComplaints },
          { id: 'out', label: 'Sign Out', hint: 'Return to login screen', icon: LogOut, onSelect: logout }
        ]}
      />

      {/* Subtle Top Hairline Glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.08),transparent_70%)]" />

      <div className="relative z-10 flex min-h-screen flex-col">
        <ScrollProgressBeam />
        {/* Executive Top Command Bar */}
        <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090b]/85 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <CivicEyeLogo size={36} />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-bold tracking-tight text-white">CivicEye</h1>
                  <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-emerald-400">
                    OS v2
                  </span>
                </div>
                <p className="text-[10px] text-zinc-500">Smart Cities &amp; Sustainability</p>
              </div>
            </div>

            {/* Center Precision Tab Bar */}
            <nav className="hidden max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0f1014] p-1 lg:flex">
              {navItems.map((item) => {
                const Icon = item.icon
                const selected = active === item.name

                return (
                  <button
                    key={item.name}
                    onClick={() => navigate(item.name)}
                    className={`relative flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selected ? 'text-[#09090b]' : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="citizenNavPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-white shadow-sm"
                      />
                    )}
                    <Icon size={14} className="relative z-10" />
                    <span className="relative z-10">{item.name}</span>
                    {item.name === 'My Complaints' && total > 0 && (
                      <span
                        className={`relative z-10 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          selected ? 'bg-zinc-900/10 text-zinc-900' : 'bg-white/10 text-zinc-300'
                        }`}
                      >
                        {total}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>

            {/* Right Command Trigger & User */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDemoOpen(true)}
                aria-label="Watch CivicEye Demo Film"
                title="Watch CivicEye Demo Film"
                className="flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
              >
                <Play size={12} className="fill-current" />
                <span className="hidden md:inline">Demo Film</span>
              </button>

              <button
                type="button"
                onClick={() => setCopilotOpen(true)}
                aria-label="Open AI City Copilot"
                title="Open AI City Copilot"
                className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
              >
                <Bot size={13} />
                <span className="hidden sm:inline">AI Copilot</span>
              </button>

              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden items-center gap-2.5 rounded-lg border border-white/[0.08] bg-[#0f1014] px-3 py-1.5 text-xs text-zinc-400 transition hover:border-white/20 hover:text-zinc-200 lg:flex"
              >
                <Command size={12} />
                <span>Commands</span>
                <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
                  Ctrl K
                </kbd>
              </button>

              <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#0f1014] px-2.5 py-1">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/30">
                  {firstName.slice(0, 1).toUpperCase()}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="max-w-[110px] truncate text-xs font-semibold text-zinc-100">{firstName}</p>
                  <p className="max-w-[130px] truncate text-[10px] text-zinc-500">
                    {user?.email || 'Citizen'}
                  </p>
                </div>
                <button
                  onClick={logout}
                  title="Sign out"
                  className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                >
                  <LogOut size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Nav Bar */}
          <div className="flex gap-2 overflow-x-auto border-t border-white/[0.06] px-4 py-2.5 md:hidden">
            {navItems.map((item) => {
              const Icon = item.icon
              const selected = active === item.name
              return (
                <button
                  key={item.name}
                  onClick={() => navigate(item.name)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    selected
                      ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-[#040a14]'
                      : 'border border-white/10 bg-white/[0.04] text-slate-300'
                  }`}
                >
                  <Icon size={14} />
                  {item.name}
                </button>
              )
            })}
          </div>
        </header>

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-8">

            <AnimatePresence>
              {message && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
                >
                  <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                  <p className="flex-1 font-semibold">{message}</p>
                  <button onClick={() => setMessage('')}>
                    <X size={17} />
                  </button>
                </motion.div>
              )}

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mb-5 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center"
                >
                  <AlertCircle size={19} className="shrink-0" />

                  <p className="flex-1 font-semibold">{error}</p>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={loadComplaints}
                      disabled={loading}
                      className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
                    >
                      <RefreshCw
                        size={14}
                        className={loading ? 'animate-spin' : ''}
                      />
                      {loading ? 'Retrying...' : 'Retry'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setError('')}
                      className="rounded-lg p-2 text-rose-500 hover:bg-rose-100"
                      aria-label="Dismiss error"
                    >
                      <X size={17} />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>


{duplicateWarning && active === 'New Complaint' && (
  <motion.div
    initial={{ opacity: 0, y: -12 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -12 }}
    className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm"
  >
    <div className="flex items-start gap-3">
      <AlertCircle
        size={24}
        className="mt-1 shrink-0 text-amber-600"
      />

      <div className="min-w-0 flex-1">
        <h3 className="text-lg font-black text-amber-900">
          Possible Duplicate Complaints Detected
        </h3>

        <p className="mt-2 text-sm leading-6 text-amber-800">
          We found {duplicateWarning.total_matches} potentially similar
          complaint(s). Please review the existing reports before submitting.
        </p>

        <div className="mt-4 space-y-3">
          {duplicateWarning.matches?.map((match) => (
            <div
              key={match.tracking_id}
              className="rounded-xl border border-amber-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h4 className="font-bold text-slate-900">
                  {match.title}
                </h4>

                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800">
                  {match.similarity_percentage}% match
                </span>
              </div>

              <p className="mt-2 text-xs font-bold text-blue-700">
                Tracking ID: {match.tracking_id}
              </p>

              <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                <span>{match.category}</span>
                <span>•</span>
                <span>Status: {normalizeStatus(match.status)}</span>
              </div>

              {match.location && (
                <p className="mt-2 text-xs text-slate-500">
                  Location: {match.location}
                </p>
              )}

              {match.reasons?.length > 0 && (
                <p className="mt-2 text-xs text-slate-600">
                  Reason: {match.reasons.join(', ')}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-100/60 p-3">
          <p className="text-xs leading-5 text-amber-900">
            These are AI-assisted duplicate suggestions, not confirmed
            duplicates. The responsible administrator must review them.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setDuplicateWarning(null)
              setConfirmDuplicateSubmission(false)
            }}
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            Review Complaint
          </button>

          <button
            type="button"
            onClick={() => {
              setConfirmDuplicateSubmission(true)
              setDuplicateWarning(null)
            }}
            className="rounded-xl bg-amber-500 px-4 py-3 text-sm font-black text-slate-950 hover:bg-amber-400"
          >
            Continue Anyway
          </button>
        </div>
      </div>
    </div>
  </motion.div>
)}


            <TrackingModal
              complaint={selectedComplaint}
              loading={trackingLoading}
              error={trackingError}
              onClose={closeTracking}
            />

            <AnimatePresence mode="wait">

              {active === 'Overview' && (
                <motion.div
                  key="overview"
                  variants={pageVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  <div className="mb-6 grid gap-4 lg:grid-cols-[1.65fr_0.85fr]">
                    {/* Left Executive Command Hero */}
                    <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0f1014] p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] sm:p-8">
                      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-500/[0.08] blur-3xl" />

                      <div className="relative z-10">
                        <div className="mb-4 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-emerald-400">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                            System Operational
                          </span>
                          <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] text-zinc-400">
                            AI Vision + Live GPS
                          </span>
                        </div>

                        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                          Welcome back, {firstName}
                        </h1>

                        <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-400">
                          Dispatch geotagged sustainability reports with automated AI triage, monitor real-time air quality and waste routes, and track resolution SLAs.
                        </p>

                        <div className="mt-6 flex flex-wrap items-center gap-3">
                          <button
                            onClick={() => navigate('New Complaint')}
                            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#09090b] shadow-sm transition hover:bg-zinc-200"
                          >
                            <Plus size={15} /> Report Issue
                          </button>

                          <button
                            onClick={() => navigate('Sustainability OS')}
                            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-emerald-400/40 hover:bg-emerald-400/10 hover:text-emerald-300"
                          >
                            <Leaf size={14} className="text-emerald-400" /> Sustainability OS
                          </button>

                          <button
                            onClick={() => navigate('My Complaints')}
                            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-transparent px-4 py-2.5 text-xs font-semibold text-zinc-400 transition hover:text-white"
                          >
                            <ClipboardList size={14} /> Track Reports
                          </button>
                        </div>

                        <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-4">
                          <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                            Quick Dispatch:
                          </span>
                          {[
                            'Waste Management',
                            'Water Conservation',
                            'Traffic Control',
                            'Pollution Reduction',
                            'Sustainable Living'
                          ].map((pillar) => (
                            <button
                              key={pillar}
                              type="button"
                              onClick={() => {
                                setForm((prev) => ({ ...prev, category: pillar }))
                                navigate('New Complaint')
                              }}
                              className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-1 text-[11px] font-medium text-zinc-400 transition hover:border-emerald-400/35 hover:bg-emerald-400/10 hover:text-emerald-300"
                            >
                              {pillar}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Right Live Eco-Impact Gauge */}
                    <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0f1014] p-6 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-medium text-zinc-400">Citizen Eco-Index</p>
                          <p className="mt-0.5 text-sm font-bold text-white">
                            {ecoScore?.badge || 'Urban Seed'}
                          </p>
                        </div>
                        <span className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
                          VERIFIED
                        </span>
                      </div>

                      <div className="my-4 flex items-center gap-5">
                        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                          <svg className="h-full w-full -rotate-90" viewBox="0 0 80 80">
                            <circle cx="40" cy="40" r="34" stroke="rgba(255,255,255,0.07)" strokeWidth="6" fill="none" />
                            <circle
                              cx="40"
                              cy="40"
                              r="34"
                              stroke="#10b981"
                              strokeWidth="6"
                              strokeLinecap="round"
                              fill="none"
                              strokeDasharray={213.6}
                              strokeDashoffset={213.6 - Math.min(1, (ecoScore?.eco_points || 20) / 300) * 213.6}
                            />
                          </svg>
                          <div className="absolute text-center">
                            <span className="font-mono text-lg font-bold text-white tabular-nums">
                              {ecoScore?.eco_points ?? 20}
                            </span>
                            <span className="block text-[9px] uppercase tracking-wider text-zinc-500">PTS</span>
                          </div>
                        </div>

                        <div className="space-y-2.5 text-xs">
                          <div>
                            <p className="text-[10px] text-zinc-500">CO₂ Offset</p>
                            <p className="font-mono font-semibold text-zinc-100 tabular-nums">
                              {ecoScore?.co2_offset_kg ?? 0} kg
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-zinc-500">Water Conserved</p>
                            <p className="font-mono font-semibold text-emerald-400 tabular-nums">
                              {(ecoScore?.water_saved_liters ?? 0).toLocaleString()} L
                            </p>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate('Sustainability OS')}
                        className="flex w-full items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2 text-xs font-semibold text-zinc-300 transition hover:border-white/20 hover:text-white"
                      >
                        <span>View City Leaderboard</span>
                        <ArrowUpRight size={14} className="text-emerald-400" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                  <StatCard
                    title="Total Reports"
                    value={total}
                    subtitle="All your submitted issues"
                    icon={FileText}
                    color="bg-cyan-500"
                  />

                  <StatCard
                    title="Pending Review"
                    value={pending}
                    subtitle="Awaiting department action"
                    icon={Clock}
                    color="bg-amber-500"
                  />

                  <StatCard
                    title="In Progress"
                    value={inProgress}
                    subtitle="Currently being addressed"
                    icon={Activity}
                    color="bg-blue-500"
                  />

                  <StatCard
                    title="Resolved Issues"
                    value={resolved}
                    subtitle="Successfully completed"
                    icon={CheckCircle2}
                    color="bg-emerald-500"
                  />
                  </div>

                  <div className="mt-7 grid grid-cols-1 gap-6 xl:grid-cols-[1.55fr_0.85fr]">
<section className="min-w-0 rounded-2xl border border-white/[0.08] bg-[#0f1014] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] sm:p-6">                      <div className="mb-5 flex items-center justify-between">
                        <div>
                          <h2 className="text-lg font-black text-white">
                            Recent Activity
                          </h2>
                          <p className="mt-1 text-xs text-slate-400">
                            Your latest civic reports
                          </p>
                        </div>

                        <button
                          onClick={() => navigate('My Complaints')}
                          className="text-xs font-bold text-cyan-400 hover:text-cyan-300"
                        >
                          View all <ArrowUpRight size={14} className="inline" />
                        </button>
                      </div>

                      <ComplaintList
                        complaints={complaints.slice(0, 4)}
                        loading={loading}
                        onRefresh={loadComplaints}
                        onNew={() => navigate('New Complaint')}
                        onTrack={openTracking}
                      />
                    </section>

                    <div className="space-y-6">
                    <section className="rounded-2xl border border-white/[0.08] bg-[#0f1014] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]">                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                            <Activity size={19} />
                          </div>

                          <div>
                            <h3 className="font-black text-white">
                              Your Impact
                            </h3>
                            <p className="text-xs text-slate-400">
                              Community contribution
                            </p>
                          </div>
                        </div>

                        <div className="mt-6">
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-400">
                              Resolution progress
                            </span>
                            <span className="font-black text-emerald-400">
                              {total ? Math.round((resolved / total) * 100) : 0}%
                            </span>
                          </div>

                          <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${total ? (resolved / total) * 100 : 0}%` }}
                              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-500"
                            />
                          </div>

                          <p className="mt-3 text-xs text-slate-400">
                            {resolved} of {total} reported issues have been resolved.
                          </p>
                        </div>
                      </section>

                      <section className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-6 text-white shadow-lg">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                          <Building2 size={22} />
                        </div>

                        <h3 className="mt-5 text-lg font-black">
                          {ecoScore ? `${ecoScore.eco_points} Eco-Points · ${ecoScore.badge}` : 'Better cities start with you.'}
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-blue-100">
                          Identify an issue, share its location and help authorities take action.
                        </p>

                        <button
                          onClick={() => navigate('New Complaint')}
                          className="mt-5 rounded-xl bg-white px-4 py-2.5 text-xs font-black text-blue-700"
                        >
                          Make a difference <ArrowUpRight size={15} className="inline" />
                        </button>
                      </section>

                      <div className="flex items-center gap-3 rounded-2xl border border-cyan-400/15 bg-[#0c1b2e] p-4">
                        <ShieldCheck size={20} className="text-emerald-600" />
                        <div>
                          <p className="text-sm font-bold text-white">
                            Your reports are secure
                          </p>
                          <p className="text-xs text-slate-400">
                            Protected citizen submissions
                          </p>
                        </div>
                        <Check size={17} className="ml-auto text-emerald-500" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {active === 'Sustainability OS' && (
                <motion.div
                  key="sustainability"
                  variants={pageVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  <SustainabilityCommandCenter isAdmin={false} />
                </motion.div>
              )}

              {active === 'New Complaint' && (
                <motion.div
                  key="new-complaint"
                  variants={pageVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="mx-auto max-w-4xl"
                >
                  <div className="mb-7">
                    <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-emerald-300">
                      <Sparkles size={13} /> Citizen voice · AI Triage
                    </div>

                        <h2 className="text-2xl font-black tracking-tight text-white">
                          Report a Civic Issue
                        </h2>

                        <p className="mt-2 text-sm leading-6 text-slate-400">
                          Provide accurate details so the responsible department can understand and address the issue.
                        </p>                  
                        </div>

                      <form
                        id="complaint-form"
                        onSubmit={submitComplaint}
                        className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0f1014] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
                      >
                      <div className="border-b border-white/[0.08] bg-[#09090b]/60 px-6 py-5 sm:px-8">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-emerald-400">
                            <FileText size={18} />
                          </div>

                          <div>
                            <h2 className="font-bold text-white">
                              Complaint details
                            </h2>
                            <p className="text-xs text-zinc-400">
                              Fields marked * are required · Upload photo or notes for AI triage
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleAiTriage}
                          disabled={aiTriaging}
                          className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#09090b] transition hover:bg-zinc-200 disabled:opacity-60"
                        >
                          {aiTriaging ? (
                            <>
                              <Loader2 size={14} className="animate-spin" />
                              Analyzing...
                            </>
                          ) : (
                            <>
                              <Wand2 size={14} />
                              AI Auto-Analyze
                            </>
                          )}
                        </button>
                      </div>

                      {aiTriageResult && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-2.5 text-xs">
                          <div className="flex items-center gap-2 text-emerald-200">
                            <Sparkles size={14} className="text-emerald-400" />
                            <span>
                              <strong>{aiTriageResult.category}</strong> · Severity:{' '}
                              <strong>{aiTriageResult.severity}</strong> · {aiTriageResult.impact_estimate}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-cyan-300">
                            {aiTriageResult.source}
                          </span>
                        </div>
                      )}
                    </div>


<div className="space-y-6 p-6 sm:p-8">
  <div>
    <label className="mb-2 block text-sm font-bold text-slate-200">
      Complaint title *
    </label>

    <input
      name="title"
      value={form.title}
      onChange={updateField}
      required
      maxLength={200}
      placeholder="Example: Large pothole near main road"
      className="w-full rounded-xl border border-cyan-400/20 bg-[#07111f] px-4 py-3.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/10"
    />
  </div>

  <div>
    <label className="mb-2 block text-sm font-bold text-slate-200">
      Issue category *
    </label>

    <select
      name="category"
      value={form.category}
      onChange={updateField}
      className="w-full rounded-xl border border-cyan-400/20 bg-[#07111f] px-4 py-3.5 text-sm text-white outline-none focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/10"
    >
      {categories.map((category) => (
        <option key={category} value={category}>
          {category}
        </option>
      ))}
    </select>
  </div>

  <div>
    <div className="mb-2 flex items-center justify-between gap-2">
      <label className="text-sm font-bold text-slate-200">
        Detailed description *
      </label>
      <button
        type="button"
        onClick={toggleVoiceDictation}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
          listening
            ? 'border-rose-400/40 bg-rose-500/15 text-rose-300 animate-pulse'
            : 'border-cyan-400/30 bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20'
        }`}
      >
        {listening ? <MicOff size={13} /> : <Mic size={13} />}
        {listening ? 'Listening...' : 'Speak Issue'}
      </button>
    </div>

    <textarea
      name="description"
      value={form.description}
      onChange={updateField}
      required
      rows={5}
      maxLength={5000}
      placeholder="Describe what happened, how long the issue has existed and how it affects residents..."
      className="w-full resize-y rounded-xl border border-cyan-400/20 bg-[#07111f] px-4 py-3.5 text-sm leading-6 text-white outline-none placeholder:text-slate-500 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/10"
    />

    <p className="mt-1 text-right text-xs text-slate-500">
      {form.description.length}/5000
    </p>
  </div>

  <div>
    <label className="mb-2 block text-sm font-bold text-slate-200">
      Issue location / street address *
    </label>
    <input
      type="text"
      name="address"
      value={form.address}
      onChange={updateField}
      placeholder="Type street, landmark & city (or use GPS / Map below)"
      className="mb-3 w-full rounded-xl border border-cyan-400/20 bg-[#07111f] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/10"
    />
  </div>

  <LiveGpsLocationPicker
    address={form.address}
    latitude={form.latitude}
    longitude={form.longitude}
    onLocationChange={(patch) =>
      setForm((prev) => ({
        ...prev,
        ...patch
      }))
    }
  />

  <div>
    <div className="mb-2 flex items-center gap-2">
      <ImagePlus size={17} className="text-cyan-400" />
      <label className="text-sm font-bold text-slate-200">
        Attach photograph (optional)
      </label>
    </div>

    {!imagePreview ? (
      <label
        htmlFor="complaint-image"
        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-cyan-400/25 bg-cyan-400/[0.04] px-5 py-8 text-center transition hover:border-cyan-400/60 hover:bg-cyan-400/[0.08]"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-400">
          <ImagePlus size={24} />
        </div>

        <p className="mt-3 text-sm font-bold text-white">
          Click to upload a photograph
        </p>

        <p className="mt-1 text-xs text-slate-400">
          JPG, PNG or WEBP · Maximum size 5 MB
        </p>

        <input
          id="complaint-image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleImageChange}
          className="hidden"
        />
      </label>
    ) : (
      <div className="rounded-2xl border border-cyan-400/20 bg-[#07111f] p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <img
            src={imagePreview}
            alt="Selected complaint"
            className="h-40 w-full rounded-xl border border-cyan-400/15 bg-[#0c1b2e] object-contain sm:w-48"
          />

          <div className="min-w-0 flex-1">
            <p className="break-all text-sm font-bold text-white">
              {imageFile?.name}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {imageFile
                ? (imageFile.size / (1024 * 1024)).toFixed(2)
                : '0'} MB
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <label
                htmlFor="complaint-image"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-400/20"
              >
                <ImagePlus size={14} /> Change image
              </label>

              <button
                type="button"
                onClick={removeImage}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-400/20"
              >
                <Trash size={14} /> Remove
              </button>
            </div>

            <input
              id="complaint-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              className="hidden"
            />
          </div>
        </div>
      </div>
    )}

    <p className="mt-2 text-xs leading-5 text-slate-500">
      Upload a clear photograph of the civic issue to help the department understand the problem.
    </p>
  </div>
</div>

<div className="flex flex-col-reverse gap-3 border-t border-cyan-400/15 bg-[#091626] px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
  <p className="text-xs leading-5 text-slate-400">
    Please ensure the information provided is accurate.
  </p>

  <motion.button
    whileHover={{ scale: submitting ? 1 : 1.02 }}
    whileTap={{ scale: submitting ? 1 : 0.97 }}
    type="submit"
    disabled={submitting}
    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 px-7 py-3.5 text-sm font-black text-[#07111f] shadow-lg shadow-cyan-500/20 transition hover:from-cyan-400 hover:to-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
  >
    {submitting ? (
      <>
        <Loader2 size={18} className="animate-spin" />
        Submitting...
      </>
    ) : (
      <>
        <Send size={17} />
        {confirmDuplicateSubmission
          ? 'Confirm & Submit Complaint'
          : 'Submit Complaint'}
      </>
    )}
  </motion.button>
</div>
</form>
</motion.div>
)}

              {active === 'My Complaints' && (
                <motion.div
                  key="my-complaints"
                  variants={pageVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                      <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-cyan-300">
                        <ClipboardList size={13} /> Report history
                      </div>

<h1 className="text-3xl font-black tracking-tight text-white">
  My Complaints
</h1>

<p className="mt-2 text-sm text-slate-400">
  Track the progress of every issue you have reported.
</p>
                    </div>

                    <button
                      onClick={() => navigate('New Complaint')}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-3 text-sm font-black text-[#040a14] shadow-lg shadow-emerald-500/20 transition hover:brightness-110"
                    >
                      <Plus size={17} /> New Complaint
                    </button>
                  </div>

<div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
  {[
    {
      label: 'Total',
      value: total,
      color: 'text-cyan-300',
      glow: 'from-cyan-400/10'
    },
    {
      label: 'Pending',
      value: pending,
      color: 'text-amber-300',
      glow: 'from-amber-400/10'
    },
    {
      label: 'In Progress',
      value: inProgress,
      color: 'text-blue-300',
      glow: 'from-blue-400/10'
    },
    {
      label: 'Resolved',
      value: resolved,
      color: 'text-emerald-300',
      glow: 'from-emerald-400/10'
    }
  ].map((item) => (
    <div
      key={item.label}
      className={`group relative overflow-hidden rounded-2xl border border-cyan-400/15 bg-[#0c1b2e] p-4 shadow-lg shadow-black/20 transition duration-300 hover:-translate-y-1 hover:border-cyan-400/40`}
    >
      <div
        className={`pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br ${item.glow} to-transparent blur-2xl transition group-hover:scale-150`}
      />

      <div className="relative">
        <p className="text-xs font-semibold tracking-wide text-slate-400">
          {item.label}
        </p>

        <p className={`mt-2 text-3xl font-black ${item.color}`}>
          {item.value}
        </p>

        <div className="mt-3 h-1 w-10 rounded-full bg-cyan-400/30 transition-all duration-300 group-hover:w-16 group-hover:bg-cyan-400" />
      </div>
    </div>
  ))}
</div>
                  <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-cyan-400/15 bg-[#0c1b2e] p-4 shadow-lg shadow-black/20 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                      <Search
                        size={17}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by title, tracking ID, category or status..."
                        className="w-full rounded-xl border border-cyan-400/20 bg-[#07111f] py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {['All', 'Pending', 'In Progress', 'Resolved'].map((pill) => (
                        <button
                          key={pill}
                          type="button"
                          onClick={() => setStatusFilter(pill)}
                          className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                            statusFilter === pill
                              ? 'bg-gradient-to-r from-lime-400 to-emerald-400 text-[#07090b]'
                              : 'border border-white/10 bg-[#07090b] text-zinc-400 hover:text-white'
                          }`}
                        >
                          {pill}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={loadComplaints}
                      disabled={loading}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/25 bg-[#07111f] px-4 py-3 text-sm font-bold text-cyan-200 transition hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <RefreshCw
                        size={16}
                        className={loading ? 'animate-spin' : ''}
                      />
                      {loading ? 'Refreshing...' : 'Refresh'}
                    </button>
                  </div>

                  <ComplaintList
                    complaints={filteredComplaints}
                    loading={loading}
                    onRefresh={loadComplaints}
                    onNew={() => navigate('New Complaint')}
                    onTrack={openTracking}
                  />
                </motion.div>
              )}

            </AnimatePresence>

            <footer className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-white/10 py-5 text-center sm:flex-row sm:text-left">
              <p className="text-[11px] font-medium text-slate-500">
                © 2026 CivicEye · Smart Cities &amp; Sustainability OS
              </p>

              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                <ShieldCheck size={13} className="text-emerald-400" />
                Built for sustainable communities
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  )
}
