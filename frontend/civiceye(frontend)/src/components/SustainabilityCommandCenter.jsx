import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { apiRequest, API_BASE_URL, WS_BASE_URL, getToken } from '../lib/api'
import { GLOBAL_REGIONS } from '../lib/globalRegions'
import {
  Activity,
  Award,
  Car,
  Crosshair,
  Download,
  Droplets,
  ExternalLink,
  Globe2,
  Leaf,
  Loader2,
  MapPin,
  Radio,
  RefreshCw,
  Route,
  Trash2,
  Wind,
  Zap
} from 'lucide-react'

const DEFAULT_CENTER = [19.0760, 72.8777]

function aqiBadge(aqi) {
  if (aqi <= 50) return 'border-emerald-400/30 bg-emerald-400/15 text-emerald-300'
  if (aqi <= 100) return 'border-amber-400/30 bg-amber-400/15 text-amber-300'
  return 'border-rose-400/30 bg-rose-400/15 text-rose-300'
}

export default function SustainabilityCommandCenter({ isAdmin = false }) {
  const [telemetry, setTelemetry] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [layer, setLayer] = useState('all')
  const [showWasteRoute, setShowWasteRoute] = useState(true)
  const [mapEngine, setMapEngine] = useState('google') // 'google' | 'satellite' | 'iot'
  const [selectedRegionId, setSelectedRegionId] = useState('live-gps')
  const [userCoords, setUserCoords] = useState(null)
  const [gpsStatus, setGpsStatus] = useState('Detecting GPS...')
  const [liveEvent, setLiveEvent] = useState(null)
  const [simulating, setSimulating] = useState(false)
  const [simIdx, setSimIdx] = useState(0)

  useEffect(() => {
    let ws
    try {
      ws = new WebSocket(`${WS_BASE_URL}/api/v1/sustainability/ws/live`)
      ws.onmessage = (evt) => {
        try {
          setLiveEvent(JSON.parse(evt.data))
        } catch {
          // ignore malformed event
        }
      }
    } catch {
      // ignore ws connection errors
    }
    return () => {
      if (ws && ws.readyState <= 1) ws.close()
    }
  }, [])

  async function handleExportCsv() {
    try {
      const token = getToken()
      const res = await fetch(`${API_BASE_URL}/api/v1/sustainability/export-csv`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
      if (!res.ok) return
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'civiceye-esg-report.csv'
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      // ignore download errors
    }
  }

  async function simulateIoTEvent() {
    const presets = [
      {
        sensor_id: 'BIN-105',
        pillar: 'Waste',
        metric_value: 96,
        zone: 'University Gate Bin',
        severity: 'CRITICAL',
        message: 'BIN-105 University Gate reached 96% capacity — AI pickup rerouted'
      },
      {
        sensor_id: 'BIN-103',
        pillar: 'Waste',
        metric_value: 93,
        zone: 'Transit Junction Bin',
        severity: 'CRITICAL',
        message: 'BIN-103 Transit Junction reached 93% capacity — priority dispatch queued'
      },
      {
        sensor_id: 'BIN-101',
        pillar: 'Waste',
        metric_value: 89,
        zone: 'Central Market Bin',
        severity: 'ALERT',
        message: 'BIN-101 Central Market reached 89% fill — smart route updated'
      }
    ]
    const payload = presets[simIdx % presets.length]
    setSimIdx((n) => n + 1)
    setSimulating(true)
    try {
      await apiRequest('/api/v1/sustainability/iot-ingest', {
        method: 'POST',
        body: JSON.stringify(payload)
      })
      setLiveEvent({
        pillar: payload.pillar,
        severity: payload.severity,
        message: payload.message,
        timestamp: new Date().toISOString().slice(11, 19) + ' UTC'
      })
      toast.success(`Live IoT Ingested: ${payload.sensor_id} (${payload.metric_value}%)`)
      await fetchTelemetry(true)
    } catch (err) {
      toast.error(err.message || 'Could not ingest simulated IoT telemetry.')
    } finally {
      setSimulating(false)
    }
  }

  function downloadEcoCertificate() {
    if (!telemetry?.kpis) return
    const k = telemetry.kpis
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 675
    const ctx = canvas.getContext('2d')

    const bg = ctx.createLinearGradient(0, 0, 1200, 675)
    bg.addColorStop(0, '#050711')
    bg.addColorStop(1, '#071a15')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1200, 675)

    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)'
    ctx.lineWidth = 3
    ctx.strokeRect(28, 28, 1144, 619)

    ctx.fillStyle = '#34d399'
    ctx.font = 'bold 20px monospace'
    ctx.fillText('CIVICEYE 2026 · VERIFIED SUSTAINABILITY IMPACT CARD', 72, 92)

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 54px sans-serif'
    ctx.fillText('Urban Sustainability Impact', 72, 165)

    ctx.fillStyle = '#a1a1aa'
    ctx.font = '22px sans-serif'
    ctx.fillText(`Live Telemetry Center: ${telemetry.center?.lat?.toFixed(3)}, ${telemetry.center?.lon?.toFixed(3)} · ${new Date().toLocaleDateString()}`, 72, 210)

    const cards = [
      { label: 'WATER CONSERVED', value: `${k.water_saved_liters.toLocaleString()} L`, color: '#22d3ee' },
      { label: 'CO2 OFFSET', value: `${k.co2_offset_kg} kg`, color: '#34d399' },
      { label: 'WASTE DIVERTED', value: `${k.waste_diverted_kg} kg`, color: '#fbbf24' },
      { label: 'CITY AVG AQI', value: `${k.avg_city_aqi} US AQI`, color: '#a3e635' },
    ]
    cards.forEach((c, idx) => {
      const x = 72 + idx * 272
      ctx.fillStyle = 'rgba(15, 16, 20, 0.9)'
      ctx.fillRect(x, 280, 248, 210)
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'
      ctx.lineWidth = 1.5
      ctx.strokeRect(x, 280, 248, 210)
      ctx.fillStyle = '#a1a1aa'
      ctx.font = 'bold 14px monospace'
      ctx.fillText(c.label, x + 22, 330)
      ctx.fillStyle = c.color
      ctx.font = 'bold 34px sans-serif'
      ctx.fillText(c.value, x + 22, 405)
    })

    ctx.fillStyle = '#6ee7b7'
    ctx.font = '18px monospace'
    ctx.fillText('Smart Cities & Sustainability OS · https://civic-eye-sand-gamma.vercel.app/', 72, 590)

    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = 'civiceye-eco-impact-card.png'
    a.click()
    toast.success('Eco-Impact Certificate downloaded!')
  }

  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const layerGroupRef = useRef(null)

  async function fetchTelemetry(silent = false, coords = userCoords) {
    if (!silent) setLoading(true)
    else setRefreshing(true)
    setError('')
    try {
      const qs = coords
        ? `?lat=${encodeURIComponent(coords.lat)}&lon=${encodeURIComponent(coords.lon)}`
        : ''
      const data = await apiRequest(`/api/v1/sustainability/telemetry${qs}`)
      setTelemetry(data)
    } catch (err) {
      setError(err.message || 'Failed to load sustainability telemetry')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  function locateMe(isInitial = false) {
    if (!('geolocation' in navigator)) {
      setGpsStatus('GPS unsupported — click map to set location')
      if (isInitial) fetchTelemetry(false, null)
      return
    }
    setGpsStatus('Acquiring GPS...')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lon: pos.coords.longitude }
        setUserCoords(next)
        setGpsStatus(`Live GPS (${next.lat.toFixed(4)}, ${next.lon.toFixed(4)})`)
        fetchTelemetry(!isInitial, next)
      },
      (err) => {
        setGpsStatus(
          err.code === err.PERMISSION_DENIED
            ? 'GPS blocked in browser — click map to set location'
            : 'Using fallback city — click map or Locate Me'
        )
        if (isInitial) fetchTelemetry(false, null)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }

  useEffect(() => {
    locateMe(true)
  }, [])

  useEffect(() => {
    const id = setInterval(() => fetchTelemetry(true, userCoords), 15000)
    return () => clearInterval(id)
  }, [userCoords])

  // Initialize Leaflet Command Map (when IoT Overlay mode is active)
  useEffect(() => {
    const container = mapContainerRef.current
    if (mapEngine !== 'iot' || !container || mapRef.current) return

    const initialCenter = userCoords
      ? [userCoords.lat, userCoords.lon]
      : telemetry?.center
        ? [telemetry.center.lat, telemetry.center.lon]
        : DEFAULT_CENTER

    const map = L.map(container, {
      center: initialCenter,
      zoom: 14,
      zoomControl: true,
      attributionControl: false
    })

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19
    }).addTo(map)

    layerGroupRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    map.on('click', (e) => {
      const next = { lat: e.latlng.lat, lon: e.latlng.lng }
      setUserCoords(next)
      setGpsStatus(`Pinned (${next.lat.toFixed(4)}, ${next.lon.toFixed(4)})`)
      fetchTelemetry(true, next)
    })

    return () => {
      map.remove()
      mapRef.current = null
      layerGroupRef.current = null
    }
  }, [loading, mapEngine])

  // Render map markers & AI waste collection route
  useEffect(() => {
    const group = layerGroupRef.current
    const map = mapRef.current
    if (!group || !map || !telemetry) return
    group.clearLayers()

    if (userCoords) {
      map.flyTo([userCoords.lat, userCoords.lon], 14, { duration: 0.8 })
      L.circleMarker([userCoords.lat, userCoords.lon], {
        radius: 9,
        color: '#ffffff',
        weight: 2.5,
        fillColor: '#84cc16',
        fillOpacity: 1
      })
        .bindPopup('<b>Your Live GPS Location</b>')
        .addTo(group)
    } else if (telemetry.center) {
      map.setView([telemetry.center.lat, telemetry.center.lon], 14)
    }

    const addDot = (lat, lon, color, popupHtml, radius = 8) => {
      L.circleMarker([lat, lon], {
        radius,
        color: '#ffffff',
        weight: 1.5,
        fillColor: color,
        fillOpacity: 0.9
      })
        .bindPopup(popupHtml)
        .addTo(group)
    }

    if (layer === 'all' || layer === 'waste') {
      telemetry.smart_bins?.forEach((b) => {
        const color =
          b.fill_percent >= 80 ? '#f43f5e' : b.fill_percent >= 60 ? '#f59e0b' : '#10b981'
        addDot(
          b.lat,
          b.lon,
          color,
          `<div style="font-size:12px;"><b>${b.name}</b><br/>Type: ${b.waste_type}<br/>Fill: <b>${b.fill_percent}%</b> (${b.status})</div>`,
          9
        )
      })

      if (showWasteRoute && telemetry.optimized_waste_route?.length >= 2) {
        const latlngs = telemetry.optimized_waste_route.map((p) => [p.lat, p.lon])
        L.polyline(latlngs, {
          color: '#22d3ee',
          weight: 3.5,
          dashArray: '8, 8',
          opacity: 0.9
        }).addTo(group)
      }
    }

    if (layer === 'all' || layer === 'water') {
      telemetry.water_grid?.forEach((w) => {
        const color = w.leak_risk.includes('High') ? '#f43f5e' : '#38bdf8'
        addDot(
          w.lat,
          w.lon,
          color,
          `<div style="font-size:12px;"><b>${w.zone}</b><br/>Pressure: ${w.pressure_psi} PSI<br/>Flow: ${w.flow_lpm} LPM<br/>Risk: <b>${w.leak_risk}</b></div>`,
          9
        )
      })
    }

    if (layer === 'all' || layer === 'aqi') {
      telemetry.air_quality?.forEach((a) => {
        const color = a.aqi > 100 ? '#f43f5e' : a.aqi > 50 ? '#f59e0b' : '#34d399'
        addDot(
          a.lat,
          a.lon,
          color,
          `<div style="font-size:12px;"><b>${a.station}</b><br/>AQI: <b>${a.aqi}</b> (${a.status})<br/>PM2.5: ${a.pm25} µg/m³ · Noise: ${a.noise_db} dB</div>`,
          11
        )
      })
    }

    if (layer === 'all' || layer === 'reports') {
      telemetry.geospatial_complaints?.forEach((c) => {
        addDot(
          c.lat,
          c.lon,
          '#a855f7',
          `<div style="font-size:12px;"><b>${c.title}</b><br/>${c.category} · ${c.status}<br/><small>${c.tracking_id}</small></div>`,
          7
        )
      })
    }
  }, [telemetry, layer, showWasteRoute])

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-3xl border border-cyan-400/20 bg-[#0b1728]/80 p-8 text-cyan-300">
        <Loader2 size={24} className="mr-3 animate-spin" />
        Syncing Live Smart City Telemetry...
      </div>
    )
  }

  if (error || !telemetry) {
    return (
      <div className="rounded-3xl border border-rose-400/25 bg-rose-400/10 p-6 text-sm text-rose-200">
        {error || 'Telemetry unavailable'}
      </div>
    )
  }

  const { kpis } = telemetry

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-500/20 bg-gradient-to-r from-[#0c1411] via-[#0a1c15] to-[#080d0b] p-5 sm:p-6">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300">
            <Activity size={13} className="animate-pulse" />
            Live Urban Sustainability OS
          </div>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-white">
            Smart City Telemetry &amp; Impact Command
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Real-time Waste, Water, Traffic, Air Quality &amp; Citizen Eco-Impact ({isAdmin ? 'Admin Control' : 'Citizen View'})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={simulateIoTEvent}
            disabled={simulating}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400/20 disabled:opacity-50"
          >
            <Zap size={14} className={simulating ? 'animate-pulse' : ''} />
            {simulating ? 'Ingesting...' : 'Simulate IoT Spike'}
          </button>

          <button
            type="button"
            onClick={downloadEcoCertificate}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-2.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-400/20"
          >
            <Award size={14} />
            Eco-Impact Card
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-bold text-zinc-200 transition hover:border-emerald-400/40 hover:text-emerald-300"
          >
            <Download size={14} />
            Export ESG CSV
          </button>

          <button
            type="button"
            onClick={() => fetchTelemetry(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-2.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-400/20"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            Refresh Live Sensors
          </button>
        </div>
      </div>

      {/* Live WebSocket Urban Event Ticker */}
      {liveEvent && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#0f1014] px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2.5">
            <Radio size={14} className="animate-pulse text-emerald-400" />
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
              {liveEvent.pillar} · {liveEvent.severity}
            </span>
            <span className="text-zinc-200">{liveEvent.message}</span>
          </div>
          <span className="font-mono text-[10px] text-zinc-500">
            WS LIVE · {liveEvent.timestamp}
          </span>
        </div>
      )}

      {/* Sustainability Impact KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <motion.div whileHover={{ y: -4, scale: 1.01 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className="rounded-2xl border border-emerald-500/15 bg-[#101514]/90 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
            <span>Water Conserved</span>
            <Droplets size={18} className="text-cyan-400" />
          </div>
          <p className="mt-2 text-3xl font-black tabular-nums text-white">
            {kpis.water_saved_liters.toLocaleString()} <span className="text-sm font-bold text-cyan-400">L</span>
          </p>
          <p className="mt-1 text-[11px] text-emerald-300">From leak resolution &amp; smart valves</p>
        </motion.div>

        <motion.div whileHover={{ y: -4, scale: 1.01 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className="rounded-2xl border border-emerald-500/15 bg-[#101514]/90 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
            <span>CO₂ Emissions Offset</span>
            <Leaf size={18} className="text-emerald-400" />
          </div>
          <p className="mt-2 text-3xl font-black tabular-nums text-white">
            {kpis.co2_offset_kg} <span className="text-sm font-bold text-emerald-400">kg</span>
          </p>
          <p className="mt-1 text-[11px] text-emerald-300">Verified civic &amp; green actions</p>
        </motion.div>

        <motion.div whileHover={{ y: -4, scale: 1.01 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className="rounded-2xl border border-emerald-500/15 bg-[#101514]/90 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
            <span>Waste Diverted</span>
            <Trash2 size={18} className="text-amber-400" />
          </div>
          <p className="mt-2 text-3xl font-black tabular-nums text-white">
            {kpis.waste_diverted_kg} <span className="text-sm font-bold text-amber-400">kg</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Smart bin routing &amp; recycling</p>
        </motion.div>

        <motion.div whileHover={{ y: -4, scale: 1.01 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className="rounded-2xl border border-emerald-500/15 bg-[#101514]/90 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
            <span>City Avg AQI</span>
            <Wind size={18} className="text-purple-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <p className="text-3xl font-black text-white">{kpis.avg_city_aqi}</p>
            <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${aqiBadge(kpis.avg_city_aqi)}`}>
              {kpis.avg_city_aqi <= 50 ? 'Good' : kpis.avg_city_aqi <= 100 ? 'Moderate' : 'Alert'}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            PM2.5: {kpis.live_pm25 ?? '—'} µg/m³ · {kpis.aqi_source || 'Live Station Feed'}
          </p>
        </motion.div>
      </div>

      {/* Geospatial Smart City Command Map */}
      <div className="overflow-hidden rounded-3xl border border-emerald-500/15 bg-[#101514]/90 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <MapPin size={17} className="text-emerald-400" />
            <h3 className="text-sm font-bold text-white">
              Live Geospatial Sustainability &amp; IoT Map
            </h3>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-lime-300">
              {gpsStatus}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Global Region Switcher */}
            <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-[#07090b] px-2.5 py-1">
              <Globe2 size={13} className="text-lime-400" />
              <select
                value={selectedRegionId}
                onChange={(e) => {
                  const nextId = e.target.value
                  setSelectedRegionId(nextId)
                  if (nextId === 'live-gps') {
                    locateMe(false)
                    return
                  }
                  const region = GLOBAL_REGIONS.find((r) => r.id === nextId)
                  if (region && region.lat !== null) {
                    const next = { lat: region.lat, lon: region.lon }
                    setUserCoords(next)
                    setGpsStatus(`${region.flag} ${region.city}, ${region.country}`)
                    fetchTelemetry(true, next)
                  }
                }}
                className="bg-transparent text-[11px] font-bold text-zinc-100 outline-none"
              >
                {GLOBAL_REGIONS.map((r) => (
                  <option key={r.id} value={r.id} className="bg-[#07090b] text-white">
                    {r.flag} {r.city}{r.lat !== null ? `, ${r.country}` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Map Engine Switcher */}
            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#07090b] p-0.5">
              {[
                ['google', 'Google Maps'],
                ['satellite', 'Satellite'],
                ['iot', 'Live IoT Overlay']
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMapEngine(key)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                    mapEngine === key
                      ? 'bg-gradient-to-r from-lime-400 to-emerald-400 text-[#07090b]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => locateMe(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-lime-400/40 bg-lime-400/15 px-3 py-1.5 text-xs font-bold text-lime-300 transition hover:bg-lime-400/25"
            >
              <Crosshair size={13} />
              Locate Me
            </button>

            {(userCoords || telemetry?.center) && (
              <a
                href={`https://www.google.com/maps?q=${(userCoords || telemetry.center).lat},${(userCoords || telemetry.center).lon}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:text-cyan-200"
              >
                Google Maps
                <ExternalLink size={12} />
              </a>
            )}
            {[
              ['all', 'All Layers'],
              ['waste', 'Smart Bins'],
              ['water', 'Water Grid'],
              ['aqi', 'AQI Stations'],
              ['reports', 'Citizen GPS']
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLayer(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  layer === key
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                    : 'bg-white/5 text-slate-400 border border-white/10 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setShowWasteRoute((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                showWasteRoute
                  ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                  : 'border-white/10 bg-white/5 text-slate-400'
              }`}
            >
              <Route size={13} />
              AI Waste Route
            </button>
          </div>
        </div>

        {mapEngine === 'iot' ? (
          <div ref={mapContainerRef} className="h-96 w-full z-0" />
        ) : (
          <iframe
            title="CivicEye Live Google Map"
            src={`https://maps.google.com/maps?q=${(userCoords || telemetry?.center || { lat: DEFAULT_CENTER[0], lon: DEFAULT_CENTER[1] }).lat},${(userCoords || telemetry?.center || { lat: DEFAULT_CENTER[0], lon: DEFAULT_CENTER[1] }).lon}&z=15&t=${mapEngine === 'satellite' ? 'k' : 'm'}&output=embed`}
            className="h-96 w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        )}
      </div>

      {/* 5-Pillar Telemetry Grid & Eco Leaderboard */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Smart Waste Bins */}
        <div className="rounded-3xl border border-emerald-500/15 bg-[#101514]/90 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <Trash2 size={16} className="text-emerald-400" />
              Smart Waste Bin Fill Telemetry
            </h3>
            <span className="text-[11px] font-semibold text-cyan-300">
              {telemetry.optimized_waste_route.length} bins queued for pickup
            </span>
          </div>

          <div className="space-y-3">
            {telemetry.smart_bins.map((bin) => (
              <div key={bin.id} className="rounded-xl border border-white/5 bg-[#07090b] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">
                    {bin.name} <span className="text-slate-500">({bin.waste_type})</span>
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      bin.fill_percent >= 80
                        ? 'text-rose-400'
                        : bin.fill_percent >= 60
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {bin.fill_percent}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${
                      bin.fill_percent >= 80
                        ? 'bg-rose-500'
                        : bin.fill_percent >= 60
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ width: `${bin.fill_percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Traffic & Water Grid */}
        <div className="space-y-5">
          <div className="rounded-3xl border border-emerald-500/15 bg-[#101514]/90 p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
              <Car size={16} className="text-amber-400" />
              Adaptive Traffic Control Corridors
            </h3>
            <div className="space-y-2.5">
              {telemetry.traffic_corridors.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-[#07090b] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-200">{t.corridor}</p>
                    <p className="text-[11px] text-cyan-300">{t.signal_mode} · {t.reroute_advisory}</p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-bold text-white">{t.avg_speed_kmh} km/h</p>
                    <p className="text-[10px] text-amber-300">{t.congestion_index}% load</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-emerald-500/15 bg-[#101514]/90 p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
              <Award size={16} className="text-emerald-400" />
              Citizen Eco-Leaderboard (Sustainable Living)
            </h3>
            <div className="space-y-2">
              {telemetry.leaderboard.map((u, idx) => (
                <div
                  key={`${u.name}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-white/5 bg-[#07090b] px-3.5 py-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400/15 font-mono text-[11px] font-bold text-emerald-300">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-white">{u.name}</p>
                      <p className="text-[10px] text-slate-400">{u.badge} · {u.reports} reports</p>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-400">
                    {u.eco_points} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
