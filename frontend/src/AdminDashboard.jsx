
import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
    
  Cell,
  Legend
} from 'recharts'
import { apiRequest } from './lib/api'
import {
  ShieldCheck,
  RefreshCw,
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Search,
  Building2,
  Activity,
  TrendingUp,
  Users,
  Menu,
  X,
  ChevronRight,
  MapPin,
  CalendarDays,
  FileText,
  Sparkles,
  Loader2,
  SlidersHorizontal,
  Check,
  Zap,
  Eye,
  Image,
  LayoutDashboard
} from 'lucide-react'

const statuses = [
  'submitted',
  'under_review',
  'assigned',
  'in_progress',
  'resolved',
  'rejected'
]

const statusLabels = {
  submitted: 'Submitted',
  under_review: 'Under Review',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  rejected: 'Rejected'
}

const chartColors = [
  '#f59e0b',
  '#8b5cf6',
  '#3b82f6',
  '#06b6d4',
  '#10b981',
  '#ef4444'
]

const pageAnimation = {
  initial: { opacity: 0, y: 16 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4 }
  }
}

const stagger = {
  animate: {
    transition: { staggerChildren: 0.07 }
  }
}

const fadeUp = {
  initial: { opacity: 0, y: 15 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35 }
  }
}

function getStatusStyle(status = '') {
  const value = status.toLowerCase()

  const styles = {
    submitted: 'bg-amber-50 text-amber-700 ring-amber-200',
    under_review: 'bg-violet-50 text-violet-700 ring-violet-200',
    assigned: 'bg-blue-50 text-blue-700 ring-blue-200',
    in_progress: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
    resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    rejected: 'bg-rose-50 text-rose-700 ring-rose-200'
  }

  const dots = {
    submitted: 'bg-amber-500',
    under_review: 'bg-violet-500',
    assigned: 'bg-blue-500',
    in_progress: 'bg-cyan-500',
    resolved: 'bg-emerald-500',
    rejected: 'bg-rose-500'
  }

  return {
    label: statusLabels[value] || value || 'Unknown',
    color: styles[value] || 'bg-slate-100 text-slate-600 ring-slate-200',
    dot: dots[value] || 'bg-slate-400'
  }
}

function formatDate(value) {
  if (!value) return 'Date unavailable'

  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

function StatusBadge({ status }) {
  const style = getStatusStyle(status)

  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${style.color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  )
}

function StatCard({ label, value, subtitle, icon: Icon, color }) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -5 }}
      className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-xl"
    >
      <div className={`absolute -right-8 -top-8 h-32 w-32 rounded-full ${color} opacity-[0.07] transition-transform duration-500 group-hover:scale-150`} />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-500">{label}</p>
          <motion.p
            key={value}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 text-3xl font-black text-slate-900"
          >
            {value}
          </motion.p>
          <p className="mt-2 text-xs font-medium text-slate-400">{subtitle}</p>
        </div>

        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${color} text-white shadow-lg`}>
          <Icon size={21} />
        </div>
      </div>
    </motion.div>
  )
}

function ChartCard({ title, subtitle, children, className = '' }) {
  return (
    <motion.section
      variants={fadeUp}
      className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 ${className}`}
    >
      <div className="mb-5">
        <h3 className="font-black text-slate-900">{title}</h3>
        <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
      </div>
      {children}
    </motion.section>
  )
}

function EmptyState({ title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
        <ClipboardList size={27} />
      </div>
      <h3 className="mt-4 font-bold text-slate-900">{title}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  )
}


function CinematicAdminLoader() {
  return (
    <div className="fixed inset-0 z-[9999] flex min-h-screen items-center justify-center overflow-hidden bg-[#07111f] text-white">
      {/* Background grid */}
      <div className="absolute inset-0 opacity-20">
        <svg viewBox="0 0 500 500" className="h-full w-full">
          <defs>
            <pattern
              id="adminGrid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="0.6"
              />
            </pattern>
          </defs>
          <rect width="500" height="500" fill="url(#adminGrid)" />
        </svg>
      </div>

      {/* Ambient glow */}
      <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/10 blur-[100px]" />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center px-6 text-center">
        {/* Animated security emblem */}
        <div className="relative mb-9 flex h-32 w-32 items-center justify-center">
          <motion.div
            className="absolute inset-0 rounded-[35px] border border-cyan-400/30"
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
          />

          <motion.div
            className="absolute inset-3 rounded-[28px] border border-blue-400/40"
            animate={{ rotate: -360 }}
            transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
          />

          <motion.div
            className="flex h-20 w-20 items-center justify-center rounded-[25px] bg-gradient-to-br from-blue-500 to-cyan-400 shadow-[0_0_45px_rgba(34,211,238,0.35)]"
            animate={{
              scale: [1, 1.08, 1],
              boxShadow: [
                '0 0 25px rgba(34,211,238,0.2)',
                '0 0 55px rgba(34,211,238,0.55)',
                '0 0 25px rgba(34,211,238,0.2)'
              ]
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <ShieldCheck size={43} className="text-white" />
          </motion.div>

          <motion.div
            className="absolute -right-1 top-3 h-3 w-3 rounded-full bg-cyan-300 shadow-[0_0_15px_#22d3ee]"
            animate={{ opacity: [0.2, 1, 0.2] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          />
        </div>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-[11px] font-black uppercase tracking-[0.35em] text-cyan-300"
        >
          Secure Admin Access
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-4 text-3xl font-black tracking-tight"
        >
          Civic<span className="text-cyan-400">Eye</span>
        </motion.h1>

        <p className="mt-2 text-sm font-semibold text-slate-400">
          Initializing Civic Command Centre
        </p>

        {/* Scanning line */}
        <div className="relative mt-10 h-1 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="absolute inset-y-0 w-1/3 rounded-full bg-gradient-to-r from-transparent via-cyan-300 to-transparent"
            animate={{ x: ['-100%', '400%'] }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'linear'
            }}
          />
        </div>

        {/* Progress bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400"
            animate={{ width: ['0%', '100%'] }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: 'linear'
            }}
          />
        </div>

        <div className="mt-5 flex w-full items-center justify-between text-[10px] font-bold uppercase tracking-widest text-slate-500">
          <span>Security verified</span>
          <motion.span
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.2, repeat: Infinity }}
            className="text-cyan-300"
          >
            Loading systems...
          </motion.span>
        </div>

        <div className="mt-8 flex items-center gap-2 text-[10px] font-semibold tracking-wider text-slate-600">
          <ShieldCheck size={13} />
          CIVIC OPERATIONS · ADMINISTRATIVE ACCESS
        </div>
      </div>
    </div>
  )
}


export default function AdminDashboard({ user, onLogout }) {
  const [complaints, setComplaints] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState('')
  const [remarks, setRemarks] = useState({})
  const [selectedStatuses, setSelectedStatuses] = useState({})
  const [selectedDepartments, setSelectedDepartments] = useState({})
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('All')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [selectedImage, setSelectedImage] = useState('')

  async function loadData(showLoader = true) {
    const loaderStart = Date.now()
    if (showLoader) setLoading(true)

    setError('')

    try {
      const [complaintResult, departmentResult] = await Promise.all([
        apiRequest('/api/v1/admin/complaints'),
        apiRequest('/api/v1/admin/departments')
      ])

      const complaintList = Array.isArray(complaintResult)
        ? complaintResult
        : complaintResult?.items || complaintResult?.complaints || []

      const departmentList = Array.isArray(departmentResult)
        ? departmentResult
        : departmentResult?.items || departmentResult?.departments || []

      setComplaints(complaintList)
      setDepartments(departmentList)

      setSelectedStatuses(previous => {
        const updated = { ...previous }
        complaintList.forEach(item => {
          updated[item.id] = item.status
        })
        return updated
      })

      setSelectedDepartments(previous => {
        const updated = { ...previous }
        complaintList.forEach(item => {
          updated[item.id] = item.department_id || ''
        })
        return updated
      })
    } catch (err) {
      console.error('Admin dashboard loading error:', err)
      setError(err.message || 'Unable to load admin dashboard.')
    } finally {
  if (showLoader) setLoading(false)

  if (initialLoading) {
    const elapsed = Date.now() - loaderStart
    const remaining = Math.max(0, 5000 - elapsed)

    setTimeout(() => {
      setInitialLoading(false)
    }, remaining)
  }
}
  }

  useEffect(() => {
    loadData()
  }, [])

  function navigateToSection(sectionId) {
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
    setMobileMenu(false)
  }

  async function updateComplaint(complaint) {
    const selectedStatus =
      selectedStatuses[complaint.id] || complaint.status

    const selectedDepartment =
      selectedDepartments[complaint.id] || ''

    const note = (remarks[complaint.id] || '').trim()

    setSaving(complaint.id)
    setError('')
    setSuccess('')

    try {
      if ((selectedDepartment || null) !== (complaint.department_id || null)) {
        if (selectedDepartment) {
          await apiRequest(
            `/api/v1/admin/complaints/${complaint.id}/assign`,
            {
              method: 'PATCH',
              body: JSON.stringify({
                department_id: selectedDepartment
              })
            }
          )
        } else {
          throw new Error(
            'The backend currently supports assigning a department. Removing an existing assignment is not available through this endpoint.'
          )
        }
      }

      if (selectedStatus !== complaint.status || note) {
        await apiRequest(
          `/api/v1/admin/complaints/${complaint.id}/status`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              status: selectedStatus,
              note: note || null
            })
          }
        )
      }

      setRemarks(previous => ({
        ...previous,
        [complaint.id]: ''
      }))

      setSuccess(
        `Complaint ${complaint.tracking_id || complaint.id} updated successfully.`
      )

      await loadData(false)
    } catch (err) {
      console.error('Complaint update error:', err)
      setError(err.message || 'Unable to update complaint.')
    } finally {
      setSaving('')
    }
  }

  function logout() {
    if (onLogout) {
      onLogout()
    }
  }

  const count = status =>
    complaints.filter(item => item.status === status).length

  const total = complaints.length
  const submitted = count('submitted')
  const inProgress = count('in_progress')
  const resolved = count('resolved')
  const rejected = count('rejected')

  const resolutionRate = total
    ? Math.round((resolved / total) * 100)
    : 0

  const statusData = statuses.map(status => ({
    name: statusLabels[status],
    value: count(status)
  }))

  const categoryData = Object.entries(
    complaints.reduce((acc, item) => {
      const category = item.category || 'Uncategorized'
      acc[category] = (acc[category] || 0) + 1
      return acc
    }, {})
  ).map(([name, value]) => ({ name, total: value }))

  const departmentData = departments.map(department => ({
    name: department.name,
    total: complaints.filter(
      item => item.department_id === department.id
    ).length
  }))

  const filteredComplaints = useMemo(() => {
    const query = search.toLowerCase().trim()

    return complaints.filter(item => {
      const matchesSearch =
        !query ||
        (item.title || '').toLowerCase().includes(query) ||
        (item.tracking_id || '').toLowerCase().includes(query) ||
        (item.category || '').toLowerCase().includes(query) ||
        (item.location || '').toLowerCase().includes(query) ||
        (item.description || '').toLowerCase().includes(query)

      const matchesStatus =
        filterStatus === 'All' || item.status === filterStatus

      return matchesSearch && matchesStatus
    })
  }, [complaints, search, filterStatus])

  const unassigned = complaints.filter(
    item => !item.department_id
  ).length

if (initialLoading) {
  return <CinematicAdminLoader />
}
  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="flex min-h-screen">

        <AnimatePresence>
          {mobileMenu && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenu(false)}
              className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
            />
          )}
        </AnimatePresence>

        {/* Sidebar */}
        <motion.aside
          initial={{ x: -35, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col bg-[#101c36] text-white shadow-2xl transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
            mobileMenu ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="relative overflow-hidden border-b border-white/10 px-6 py-7">
            <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-blue-500/20 blur-3xl" />

            <div className="relative flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400 to-cyan-400 shadow-lg">
                <ShieldCheck size={26} />
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight">
                  Civic<span className="text-cyan-400">Eye</span>
                </h1>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  Admin Command Centre
                </p>
              </div>
              <button
                onClick={() => setMobileMenu(false)}
                className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden"
              >
                <X size={19} />
              </button>
            </div>
          </div>

          <div className="px-5 pt-8">
            <p className="mb-4 px-3 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
              Control Centre
            </p>

            <div className="space-y-2">
              <button
                onClick={() => navigateToSection('dashboard-overview')}
                className="flex w-full items-center gap-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3.5 text-left text-sm font-bold text-white"
              >
                <LayoutDashboard size={19} />
                Dashboard Overview
              </button>

              <button
                onClick={() => navigateToSection('complaint-management')}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <ClipboardList size={19} />
                Complaint Management
                <span className="ml-auto rounded-md bg-white/10 px-2 py-0.5 text-[10px]">
                  {total}
                </span>
              </button>

              <button
                onClick={() => navigateToSection('departments-section')}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <Building2 size={19} />
                Departments
                <span className="ml-auto rounded-md bg-white/10 px-2 py-0.5 text-[10px]">
                  {departments.length}
                </span>
              </button>

              <button
                onClick={() => navigateToSection('civic-intelligence-section')}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <Activity size={19} />
                Civic Intelligence
              </button>
            </div>
          </div>

          <div className="mt-auto px-5 pb-6">
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-blue-500/20 to-cyan-500/10 p-4">
              <div className="relative">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300">
                  <Zap size={18} />
                </div>
                <p className="text-sm font-bold text-white">City Operations</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">
                  Monitor reports, coordinate departments and track civic progress.
                </p>
              </div>
            </div>

            <button
              onClick={logout}
              className="mt-5 flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm font-semibold text-slate-300 transition hover:bg-rose-500/10 hover:text-rose-300"
            >
              <LogOut size={18} />
              Sign out of Admin
              <ChevronRight size={16} className="ml-auto" />
            </button>
          </div>
        </motion.aside>

        {/* Main content */}
        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/85 px-5 backdrop-blur-xl sm:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenu(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              >
                <Menu size={20} />
              </button>
              <div>
                <p className="text-xs font-semibold text-slate-400">
                  CivicEye / Administration
                </p>
                <h2 className="text-sm font-black text-slate-800 sm:text-base">
                  Smart City Command Centre
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 sm:flex">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                <span className="text-[11px] font-bold text-emerald-700">
                  Admin Session Active
                </span>
              </div>

              <button
                onClick={() => loadData()}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-600 shadow-sm hover:bg-blue-50 disabled:opacity-50 sm:px-4"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                <span className="hidden sm:inline">Refresh Data</span>
              </button>

              <div className="hidden h-9 w-px bg-slate-200 sm:block" />

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <ShieldCheck size={20} />
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1550px] space-y-7 px-4 py-6 sm:px-8 sm:py-8">

            {/* Alerts */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
                >
                  <AlertCircle size={19} className="mt-0.5 shrink-0" />
                  <p className="flex-1 font-semibold">{error}</p>
                  <button onClick={() => setError('')}>
                    <X size={17} />
                  </button>
                </motion.div>
              )}

              {success && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
                >
                  <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                  <p className="flex-1 font-semibold">{success}</p>
                  <button onClick={() => setSuccess('')}>
                    <X size={17} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Hero / Dashboard Overview */}
            <motion.section
              id="dashboard-overview"
              variants={pageAnimation}
              initial="initial"
              animate="animate"
              className="relative scroll-mt-24 overflow-hidden rounded-[26px] bg-[#13284b] px-6 py-8 text-white shadow-xl sm:px-9 sm:py-9"
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(34,211,238,0.2),transparent_30%),radial-gradient(circle_at_100%_100%,rgba(59,130,246,0.35),transparent_40%)]" />
              <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/10" />

              <div className="relative z-10 flex flex-col justify-between gap-7 md:flex-row md:items-center">
                <div className="max-w-2xl">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-cyan-200">
                    <Sparkles size={13} />
                    Intelligent Civic Operations
                  </div>

                  <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
                    City Intelligence
                    <span className="block text-cyan-300">Command Centre.</span>
                  </h1>

                  <p className="mt-3 max-w-xl text-sm leading-7 text-blue-100/75 sm:text-base">
                    Monitor citizen complaints, coordinate departments and oversee the progress of civic issue resolution — all from one place.
                  </p>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                        Total Reports
                      </p>
                      <p className="mt-1 text-2xl font-black">{total}</p>
                    </div>
                    <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                        Resolution Rate
                      </p>
                      <p className="mt-1 text-2xl font-black">{resolutionRate}%</p>
                    </div>
                    <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                        Departments
                      </p>
                      <p className="mt-1 text-2xl font-black">{departments.length}</p>
                    </div>
                  </div>
                </div>

                <div className="hidden shrink-0 md:flex">
                  <div className="flex h-40 w-40 items-center justify-center rounded-full border border-cyan-300/20 bg-white/[0.05] shadow-2xl">
                    <div className="flex h-24 w-24 items-center justify-center rounded-[30px] bg-gradient-to-br from-cyan-300 to-blue-500">
                      <ShieldCheck size={48} />
                    </div>
                  </div>
                </div>
              </div>
            </motion.section>

            {/* KPI cards */}
            <section>
              <div className="mb-4">
                <h2 className="text-lg font-black text-slate-900">
                  Operations Snapshot
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Current complaint status overview
                </p>
              </div>

              <motion.div
                variants={stagger}
                initial="initial"
                animate="animate"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
              >
                <StatCard
                  label="Total Complaints"
                  value={total}
                  subtitle="All citizen submissions"
                  icon={ClipboardList}
                  color="bg-blue-600"
                />
                <StatCard
                  label="Submitted"
                  value={submitted}
                  subtitle="Awaiting review"
                  icon={Clock}
                  color="bg-amber-500"
                />
                <StatCard
                  label="In Progress"
                  value={inProgress}
                  subtitle="Being addressed"
                  icon={Activity}
                  color="bg-violet-600"
                />
                <StatCard
                  label="Resolved"
                  value={resolved}
                  subtitle="Successfully completed"
                  icon={CheckCircle2}
                  color="bg-emerald-600"
                />
              </motion.div>
            </section>

            {/* Additional indicators */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  label: 'Rejected Reports',
                  value: rejected,
                  icon: AlertCircle,
                  color: 'text-rose-600',
                  bg: 'bg-rose-50'
                },
                {
                  label: 'Unassigned Reports',
                  value: unassigned,
                  icon: Building2,
                  color: 'text-orange-600',
                  bg: 'bg-orange-50'
                },
                {
                  label: 'Active Departments',
                  value: departments.length,
                  icon: Users,
                  color: 'text-cyan-700',
                  bg: 'bg-cyan-50'
                }
              ].map(item => (
                <motion.div
                  key={item.label}
                  whileHover={{ y: -3 }}
                  className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.bg} ${item.color}`}>
                    <item.icon size={21} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-400">{item.label}</p>
                    <p className="mt-1 text-xl font-black text-slate-900">{item.value}</p>
                  </div>
                </motion.div>
              ))}
            </section>

            {/* Analytics */}
            <section
              id="civic-intelligence-section"
              className="scroll-mt-24 space-y-5"
            >
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <TrendingUp size={19} />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-900">
                    Civic Intelligence Analytics
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Complaint trends and department workload
                  </p>
                </div>
              </div>

              <motion.div
                variants={stagger}
                initial="initial"
                animate="animate"
                className="grid gap-5 xl:grid-cols-2"
              >
                <ChartCard
                  title="Complaints by Category"
                  subtitle="Distribution across civic issue types"
                >
                  <div className="h-72 w-full">
                    {categoryData.length ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={categoryData} margin={{ top: 8, right: 8, left: -18, bottom: 45 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8edf5" />
                          <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-18} textAnchor="end" interval={0} height={65} axisLine={false} tickLine={false} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                          <Tooltip />
                          <Bar dataKey="total" name="Complaints" fill="#2563eb" radius={[7, 7, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-slate-400">
                        Category analytics will appear when complaints are submitted.
                      </div>
                    )}
                  </div>
                </ChartCard>

                <ChartCard
                  title="Complaint Status Distribution"
                  subtitle="Current progress across all reports"
                >
                  <div className="h-72 w-full">
                    {total ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={statusData.filter(item => item.value > 0)}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="45%"
                            innerRadius={58}
                            outerRadius={94}
                            paddingAngle={4}
                            stroke="none"
                          >
                            {statusData
                              .filter(item => item.value > 0)
                              .map(item => (
                                <Cell
                                  key={item.name}
                                  fill={chartColors[Object.values(statusLabels).indexOf(item.name)]}
                                />
                              ))}
                          </Pie>
                          <Tooltip />
                          <Legend verticalAlign="bottom" iconType="circle" iconSize={8} />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-slate-400">
                        Status analytics will appear when complaints are submitted.
                      </div>
                    )}
                  </div>
                </ChartCard>

                {/* Departments navigation target */}
                <section
                  id="departments-section"
                  className="scroll-mt-24 xl:col-span-2"
                >
                  <ChartCard
                    title="Department-wise Distribution"
                    subtitle="Complaints assigned to each department"
                  >
                    <div className="h-72 w-full">
                      {departmentData.length ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={departmentData} margin={{ top: 8, right: 15, left: -18, bottom: 45 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8edf5" />
                            <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-15} textAnchor="end" interval={0} height={60} axisLine={false} tickLine={false} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                            <Tooltip />
                            <Bar dataKey="total" name="Assigned complaints" fill="#0891b2" radius={[7, 7, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-slate-400">
                          Add departments to view department analytics.
                        </div>
                      )}
                    </div>
                  </ChartCard>
                </section>
              </motion.div>
            </section>

            {/* Resolution performance */}
            <section className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <TrendingUp size={20} />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900">Resolution Performance</h3>
                    <p className="text-xs text-slate-400">Resolved reports compared with total reports</p>
                  </div>
                </div>

                <div className="mt-7 flex items-end justify-between">
                  <p className="text-4xl font-black">{resolutionRate}%</p>
                  <p className="pb-1 text-xs font-semibold text-slate-400">
                    {resolved} of {total} resolved
                  </p>
                </div>

                <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${resolutionRate}%` }}
                    transition={{ duration: 1.1 }}
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-500"
                  />
                </div>

                <p className="mt-3 text-xs leading-5 text-slate-400">
                  This percentage reflects the current share of complaints marked as resolved.
                </p>
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-6 text-white shadow-lg">
                <div className="relative">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                    <Building2 size={22} />
                  </div>
                  <h3 className="mt-5 text-lg font-black">Department Coordination</h3>
                  <p className="mt-2 text-sm leading-6 text-blue-100">
                    Assign incoming reports to responsible departments and track their progress.
                  </p>
                  <div className="mt-5 flex items-center justify-between rounded-xl border border-white/15 bg-white/10 p-3">
                    <span className="text-xs font-semibold text-blue-100">Awaiting assignment</span>
                    <span className="text-xl font-black">{unassigned}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Complaint management */}
            <section
              className="scroll-mt-24 space-y-5"
              id="complaint-management"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-violet-700">
                    <ClipboardList size={13} />
                    Operations Desk
                  </div>
                  <h2 className="text-2xl font-black tracking-tight text-slate-900">
                    Complaint Management
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Review reports, assign departments and update complaint status.
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-500 shadow-sm">
                  <ClipboardList size={15} className="text-blue-600" />
                  {filteredComplaints.length} records displayed
                </div>
              </div>

              {/* Search and filter */}
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
                <div className="relative min-w-0 flex-1">
                  <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Search tracking ID, title, category, location..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <SlidersHorizontal size={16} className="shrink-0 text-slate-400" />
                  <select
                    value={filterStatus}
                    onChange={event => setFilterStatus(event.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 sm:min-w-[165px]"
                  >
                    <option value="All">All statuses</option>
                    {statuses.map(status => (
                      <option key={status} value={status}>
                        {statusLabels[status]}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() => {
                    setSearch('')
                    setFilterStatus('All')
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-500 hover:bg-slate-50"
                >
                  Clear filters
                </button>
              </div>

              {/* Complaint cards */}
              {filteredComplaints.length === 0 ? (
                <EmptyState
                  title={complaints.length ? 'No matching complaints' : 'No complaints submitted yet'}
                  description={
                    complaints.length
                      ? 'Try another search term or select a different status filter.'
                      : 'Citizen submissions will appear here when they are received.'
                  }
                />
              ) : (
                <motion.div
                  variants={stagger}
                  initial="initial"
                  animate="animate"
                  className="space-y-4"
                >
                  {filteredComplaints.map(complaint => (
                    <motion.article
                      key={complaint.id}
                      variants={fadeUp}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      <div className="border-b border-slate-100 p-5 sm:p-6">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                          <div className="flex min-w-0 gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                              <FileText size={22} />
                            </div>

                            <div className="min-w-0">
                              <p className="text-xs font-black tracking-wide text-blue-600">
                                {complaint.tracking_id || 'TRACKING ID UNAVAILABLE'}
                              </p>
                              <h3 className="mt-1 break-words text-lg font-black text-slate-900">
                                {complaint.title}
                              </h3>

                              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
                                <span className="inline-flex items-center gap-1.5">
                                  <CalendarDays size={13} />
                                  {formatDate(complaint.created_at)}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                  <MapPin size={13} />
                                  {complaint.location || 'No location provided'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <StatusBadge status={complaint.status} />
                        </div>

                        <div className="mt-5 rounded-xl bg-slate-50 p-4">
                          <p className="mb-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                            Complaint Description
                          </p>
                          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                            {complaint.description}
                          </p>
                        </div>

                        {complaint.image_path && (
  <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
    <div className="mb-3 flex items-center gap-2">
      <Image size={17} className="text-blue-600" />
      <p className="text-xs font-black uppercase tracking-wider text-slate-600">
        Citizen Evidence Photograph
      </p>
    </div>

    <div className="flex flex-wrap items-center gap-4">
      <img
        src={`http://127.0.0.1:8000/uploads/${complaint.image_path.replace(/^\/+/, '')}`}
        alt="Citizen submitted evidence"
        className="h-28 w-36 rounded-xl border border-slate-200 bg-white object-cover"
      />

      <button
        type="button"
        onClick={() =>
          setSelectedImage(
            `http://127.0.0.1:8000/uploads/${complaint.image_path.replace(/^\/+/, '')}`
          )
        }
        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
      >
        <Eye size={15} />
        View Full Photograph
      </button>
    </div>
  </div>
)}

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                            {complaint.category || 'Uncategorized'}
                          </span>
                          <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">
                            Citizen report
                          </span>
                        </div>
                      </div>

                      {/* Admin controls */}
                      <div className="bg-slate-50/80 p-5 sm:p-6">
                        <div className="mb-4 flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                            <ShieldCheck size={16} />
                          </div>
                          <div>
                            <h4 className="text-sm font-black text-slate-800">
                              Admin Action Panel
                            </h4>
                            <p className="text-[11px] text-slate-400">
                              Update assignment and complaint progress
                            </p>
                          </div>
                        </div>

                        <div className="grid gap-3 lg:grid-cols-3">
                          <div>
                            <label className="mb-2 block text-xs font-bold text-slate-500">
                              Assign Department
                            </label>
                            <select
                              value={selectedDepartments[complaint.id] ?? complaint.department_id ?? ''}
                              onChange={event =>
                                setSelectedDepartments(previous => ({
                                  ...previous,
                                  [complaint.id]: event.target.value
                                }))
                              }
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none focus:border-blue-500"
                            >
                              <option value="">Unassigned department</option>
                              {departments.map(department => (
                                <option key={department.id} value={department.id}>
                                  {department.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-2 block text-xs font-bold text-slate-500">
                              Update Status
                            </label>
                            <select
                              value={selectedStatuses[complaint.id] || complaint.status}
                              onChange={event =>
                                setSelectedStatuses(previous => ({
                                  ...previous,
                                  [complaint.id]: event.target.value
                                }))
                              }
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-700 outline-none focus:border-blue-500"
                            >
                              {statuses.map(status => (
                                <option key={status} value={status}>
                                  {statusLabels[status]}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-2 block text-xs font-bold text-slate-500">
                              Admin Remarks
                            </label>
                            <input
                              value={remarks[complaint.id] || ''}
                              onChange={event =>
                                setRemarks(previous => ({
                                  ...previous,
                                  [complaint.id]: event.target.value
                                }))
                              }
                              placeholder="Add an update or note..."
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
                            />
                          </div>
                        </div>

                        <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <p className="text-[11px] text-slate-400">
                            Changes are saved through the FastAPI admin endpoints.
                          </p>

                          <motion.button
                            whileHover={{ scale: saving === complaint.id ? 1 : 1.025 }}
                            whileTap={{ scale: 0.97 }}
                            disabled={saving === complaint.id}
                            onClick={() => updateComplaint(complaint)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-3 text-xs font-black text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {saving === complaint.id ? (
                              <>
                                <Loader2 size={15} className="animate-spin" />
                                Saving Changes...
                              </>
                            ) : (
                              <>
                                <Check size={16} />
                                Save Changes
                              </>
                            )}
                          </motion.button>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </motion.div>
              )}
            </section>

            <AnimatePresence>
  {selectedImage && (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => setSelectedImage('')}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl rounded-2xl bg-white p-4 shadow-2xl"
      >
        <button
          type="button"
          onClick={() => setSelectedImage('')}
          className="absolute right-3 top-3 z-10 rounded-full bg-slate-900 p-2 text-white hover:bg-rose-600"
        >
          <X size={20} />
        </button>

        <h3 className="mb-4 font-black text-slate-900">
          Complaint Evidence Photograph
        </h3>

        <img
          src={selectedImage}
          alt="Full-size complaint evidence"
          className="max-h-[75vh] w-full rounded-xl bg-slate-100 object-contain"
        />
      </motion.div>
    </motion.div>
  )}
</AnimatePresence>

            <footer className="flex flex-col items-center justify-between gap-2 border-t border-slate-200/80 py-5 text-center sm:flex-row sm:text-left">
              <p className="text-[11px] font-medium text-slate-400">
                © 2026 CivicEye · Smart City Issue Intelligence Platform
              </p>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                <ShieldCheck size={13} className="text-emerald-500" />
                Administrative Control Interface
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  )
}
