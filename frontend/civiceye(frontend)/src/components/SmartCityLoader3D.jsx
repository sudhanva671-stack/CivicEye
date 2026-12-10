import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Droplets,
  Leaf,
  Navigation,
  Radio,
  Recycle,
  ShieldCheck,
  Wind,
} from 'lucide-react'

const PILLARS = [
  { id: 'waste', label: 'WASTE', detail: 'AI Smart Route · 42kg/issue', icon: Recycle, color: '#34d399', angle: -90 },
  { id: 'water', label: 'WATER', detail: 'Leak Telemetry · 1,850L/day', icon: Droplets, color: '#22d3ee', angle: -18 },
  { id: 'traffic', label: 'TRAFFIC', detail: 'Green-Wave · -24kg CO₂/hr', icon: Navigation, color: '#818cf8', angle: 54 },
  { id: 'air', label: 'AIR AQI', detail: 'Open-Meteo Satellite Sync', icon: Wind, color: '#fbbf24', angle: 126 },
  { id: 'living', label: 'LIVING', detail: 'Citizen Eco-Score OS', icon: Leaf, color: '#a3e635', angle: 198 },
]

const CITY_NODES = [
  { city: 'BENGALURU', lat: 12.97, lon: 77.59, aqi: 'AQI 41', x: '9%', y: '23%', threshold: 14 },
  { city: 'TOKYO', lat: 35.67, lon: 139.65, aqi: 'AQI 28', x: '78%', y: '21%', threshold: 34 },
  { city: 'LONDON', lat: 51.5, lon: -0.12, aqi: 'AQI 34', x: '10%', y: '72%', threshold: 54 },
  { city: 'NEW YORK', lat: 40.71, lon: -74.0, aqi: 'AQI 39', x: '76%', y: '74%', threshold: 74 },
]

const BOOT_LOGS = [
  'COMPILING GLSL ATMOSPHERE SHADER...',
  'PROJECTING 3D GEODESIC TELEMETRY ARCS...',
  'OPENING 12-BLADE OPTICAL IRIS...',
  'LOCKING 5 SUSTAINABILITY PILLARS...',
  'CIVICEYE COMMAND ONLINE',
]

function latLonToVec3(latDeg, lonDeg, radius) {
  const phi = (90 - latDeg) * (Math.PI / 180)
  const theta = (lonDeg + 180) * (Math.PI / 180)
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  )
}

/**
 * Apex CivicEye WebGL GLSL Shader + 3D Geodesic Arcs + 12-Blade Optical Iris Preloader:
 * - Custom GLSL Fresnel rim-glow atmosphere shader on a 3D wireframe Earth
 * - 3D QuadraticBezierCurve3 great-circle arcs with travelling telemetry data pulses
 * - Equatorial 32-tower Smart City wireframe ring + volumetric radar pulse wave
 * - 3 tilted counter-rotating orbital satellite rings + 450-star additive particle field
 * - 12-blade mechanical SVG iris + interactive 5-pillar lock-in + dual-ring sonar exit
 */
export default function SmartCityLoader3D({
  onComplete,
  durationMs = 1600,
  subtitle = 'Autonomous Urban Sustainability OS',
}) {
  const mountRef = useRef(null)
  const mouseRef = useRef({ x: 0, y: 0 })
  const exitingRef = useRef(false)

  const [progress, setProgress] = useState(0)
  const [exiting, setExiting] = useState(false)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })
  const [hoveredPillar, setHoveredPillar] = useState(null)
  const [pulsePillar, setPulsePillar] = useState(null)

  function triggerExit() {
    if (exitingRef.current) return
    exitingRef.current = true
    setExiting(true)
    setTimeout(() => onComplete?.(), 520)
  }

  useEffect(() => {
    const start = performance.now()
    let rafId = 0

    function tick(now) {
      if (exitingRef.current) return
      const elapsed = now - start
      const raw = Math.min(1, elapsed / durationMs)
      const eased = 1 - Math.pow(1 - raw, 3)
      setProgress(Math.round(eased * 100))

      if (raw < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        setTimeout(triggerExit, 120)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [durationMs])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const width = container.clientWidth || window.innerWidth
    const height = container.clientHeight || window.innerHeight

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x050711)
    scene.fog = new THREE.FogExp2(0x050711, 0.036)

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 140)
    camera.position.set(0, 3.6, 15.5)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    container.appendChild(renderer.domElement)

    const disposables = []
    const world = new THREE.Group()
    scene.add(world)

    const earthGroup = new THREE.Group()
    world.add(earthGroup)

    // 1. Wireframe Earth + Custom GLSL Fresnel Atmosphere Rim Shader
    const globeRadius = 4.15
    const globeGeo = new THREE.SphereGeometry(globeRadius, 28, 20)
    const globeMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    })
    earthGroup.add(new THREE.Mesh(globeGeo, globeMat))
    disposables.push(globeGeo, globeMat)

    const atmosGeo = new THREE.SphereGeometry(globeRadius * 1.08, 36, 28)
    const atmosMat = new THREE.ShaderMaterial({
      uniforms: {
        uColorA: { value: new THREE.Color(0x34d399) },
        uColorB: { value: new THREE.Color(0x22d3ee) },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float rim = 1.0 - max(0.0, dot(viewDir, vNormal));
          float intensity = pow(rim, 2.6) * 0.85;
          vec3 col = mix(uColorA, uColorB, rim);
          gl_FragColor = vec4(col, intensity);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    earthGroup.add(new THREE.Mesh(atmosGeo, atmosMat))
    disposables.push(atmosGeo, atmosMat)

    // 2. 3D Great-Circle Telemetry Arcs + Travelling Data Pulses
    const arcPulses = []
    for (let i = 0; i < CITY_NODES.length; i++) {
      const a = CITY_NODES[i]
      const b = CITY_NODES[(i + 1) % CITY_NODES.length]
      const pA = latLonToVec3(a.lat, a.lon, globeRadius)
      const pB = latLonToVec3(b.lat, b.lon, globeRadius)
      const mid = pA.clone().add(pB).multiplyScalar(0.5).normalize().multiplyScalar(globeRadius * 1.34)
      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB)

      const arcPoints = curve.getPoints(44)
      const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPoints)
      const arcMat = new THREE.LineBasicMaterial({
        color: i % 2 === 0 ? 0x34d399 : 0x22d3ee,
        transparent: true,
        opacity: 0.55,
      })
      earthGroup.add(new THREE.Line(arcGeo, arcMat))

      const pulseGeo = new THREE.SphereGeometry(0.09, 10, 10)
      const pulseMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x6ee7b7 : 0x67e8f9,
      })
      const pulse = new THREE.Mesh(pulseGeo, pulseMat)
      earthGroup.add(pulse)

      // City beacon dot
      const beaconGeo = new THREE.SphereGeometry(0.1, 10, 10)
      const beacon = new THREE.Mesh(beaconGeo, pulseMat)
      beacon.position.copy(pA)
      earthGroup.add(beacon)

      disposables.push(arcGeo, arcMat, pulseGeo, pulseMat, beaconGeo)
      arcPulses.push({ curve, pulse, offset: i * 0.25 })
    }

    // 3. Equatorial 3D Smart City Wireframe Skyline Ring + Volumetric Radar Pulse
    const cityGroup = new THREE.Group()
    world.add(cityGroup)
    for (let i = 0; i < 36; i++) {
      const s1 = Math.sin(i * 17.31) * 43758.5453
      const r1 = s1 - Math.floor(s1)
      const angle = (i / 36) * Math.PI * 2
      const bh = 0.5 + r1 * 1.5
      const bGeo = new THREE.BoxGeometry(0.22, bh, 0.22)
      const bEdge = new THREE.EdgesGeometry(bGeo)
      const bMat = new THREE.LineBasicMaterial({
        color: i % 3 === 0 ? 0x22d3ee : 0x34d399,
        transparent: true,
        opacity: 0.42,
      })
      const tower = new THREE.LineSegments(bEdge, bMat)
      const radius = 5.45
      tower.position.set(Math.cos(angle) * radius, bh / 2 - 1.85, Math.sin(angle) * radius)
      tower.rotation.y = -angle
      cityGroup.add(tower)
      disposables.push(bGeo, bEdge, bMat)
    }

    const radarGeo = new THREE.RingGeometry(0.92, 1.0, 64)
    radarGeo.rotateX(-Math.PI / 2)
    const radarMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
    const radarRing = new THREE.Mesh(radarGeo, radarMat)
    radarRing.position.y = -1.85
    world.add(radarRing)
    disposables.push(radarGeo, radarMat)

    // 4. Three Tilted Orbital Satellite Rings + Satellites
    const orbitConfigs = [
      { radius: 6.45, color: 0x34d399, tiltX: 0.42, tiltZ: 0.25, speed: 0.65 },
      { radius: 7.25, color: 0x22d3ee, tiltX: -0.55, tiltZ: -0.3, speed: -0.48 },
      { radius: 8.15, color: 0x818cf8, tiltX: 0.18, tiltZ: 0.72, speed: 0.35 },
    ]
    const orbits = orbitConfigs.map((cfg) => {
      const grp = new THREE.Group()
      grp.rotation.set(cfg.tiltX, 0, cfg.tiltZ)
      const ringGeo = new THREE.TorusGeometry(cfg.radius, 0.018, 8, 96)
      const ringMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.32,
      })
      grp.add(new THREE.Mesh(ringGeo, ringMat))

      const satGeo = new THREE.SphereGeometry(0.13, 12, 12)
      const satMat = new THREE.MeshBasicMaterial({ color: cfg.color })
      const sat = new THREE.Mesh(satGeo, satMat)
      sat.position.set(cfg.radius, 0, 0)
      grp.add(sat)

      world.add(grp)
      disposables.push(ringGeo, ringMat, satGeo, satMat)
      return { grp, speed: cfg.speed }
    })

    // 5. 450-Star Additive Telemetry Particle Cloud
    const starCount = 450
    const starPositions = new Float32Array(starCount * 3)
    for (let i = 0; i < starCount; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453
      const r1 = s1 - Math.floor(s1)
      const s2 = Math.sin((i + 7) * 78.233) * 43758.5453
      const r2 = s2 - Math.floor(s2)
      const s3 = Math.sin((i + 19) * 39.425) * 43758.5453
      const r3 = s3 - Math.floor(s3)
      starPositions[i * 3] = (r1 - 0.5) * 44
      starPositions[i * 3 + 1] = (r2 - 0.5) * 28
      starPositions[i * 3 + 2] = (r3 - 0.5) * 36 - 4
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
    const starMat = new THREE.PointsMaterial({
      color: 0x34d399,
      size: 0.1,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
    })
    const stars = new THREE.Points(starGeo, starMat)
    scene.add(stars)
    disposables.push(starGeo, starMat)

    function onResize() {
      if (!container) return
      const w = container.clientWidth || window.innerWidth
      const h = container.clientHeight || window.innerHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)

    let rafId = 0
    const clock = new THREE.Clock()

    function animate() {
      const dt = clock.getDelta()
      const elapsed = clock.elapsedTime

      earthGroup.rotation.y += dt * 0.25
      cityGroup.rotation.y -= dt * 0.16
      stars.rotation.y += dt * 0.03

      orbits.forEach((o) => {
        o.grp.rotation.y += dt * o.speed
      })

      arcPulses.forEach((ap) => {
        const t = (elapsed * 0.45 + ap.offset) % 1
        ap.pulse.position.copy(ap.curve.getPoint(t))
      })

      const radarPhase = (elapsed * 0.55) % 1
      const radarScale = 1.5 + radarPhase * 7.5
      radarRing.scale.setScalar(radarScale)
      radarMat.opacity = (1 - radarPhase) * 0.42

      // Mouse-reactive camera parallax + optical dive-in on exit
      const targetX = mouseRef.current.x * 1.9
      const targetY = 3.6 - mouseRef.current.y * 1.25
      const targetZ = exitingRef.current ? 4.2 : 15.5 + Math.sin(elapsed * 0.8) * 0.35
      camera.position.x += (targetX - camera.position.x) * 0.06
      camera.position.y += (targetY - camera.position.y) * 0.06
      camera.position.z += (targetZ - camera.position.z) * (exitingRef.current ? 0.12 : 0.05)
      camera.lookAt(0, 0, 0)

      renderer.render(scene, camera)
      rafId = requestAnimationFrame(animate)
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      disposables.forEach((d) => d.dispose?.())
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  function handleMouseMove(e) {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2
    const ny = (e.clientY / window.innerHeight - 0.5) * 2
    mouseRef.current = { x: nx, y: ny }
    setTilt({ rx: -ny * 8, ry: nx * 8 })
  }

  const activeCount = Math.min(PILLARS.length, Math.ceil((progress / 100) * PILLARS.length))
  const logIdx = Math.min(BOOT_LOGS.length - 1, Math.floor((progress / 100) * BOOT_LOGS.length))
  const apertureOpen = Math.min(1, progress / 85)
  const activeNodesCount = Math.round((progress / 100) * 1428)

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1, scale: exiting ? 1.08 : 1 }}
      transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#050711] text-white"
      style={{ perspective: 1200 }}
    >
      {/* WebGL Three.js GLSL + 3D Digital Twin Stage */}
      <div ref={mountRef} className="pointer-events-none absolute inset-0" />

      {/* Subtle Radial Vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,transparent_22%,rgba(5,7,17,0.8)_84%)]" />

      {/* HUD Corner Brackets & Live Counters */}
      <div className="pointer-events-none fixed inset-4 z-20 hidden sm:block">
        <div className="absolute left-0 top-0 h-7 w-7 border-l-2 border-t-2 border-emerald-400/50" />
        <div className="absolute right-0 top-0 h-7 w-7 border-r-2 border-t-2 border-emerald-400/50" />
        <div className="absolute bottom-0 left-0 h-7 w-7 border-b-2 border-l-2 border-cyan-400/50" />
        <div className="absolute bottom-0 right-0 h-7 w-7 border-b-2 border-r-2 border-cyan-400/50" />
        <div className="absolute bottom-2 left-4 font-mono text-[10px] tracking-widest text-zinc-400">
          MESH NODES:{' '}
          <span className="tabular-nums text-emerald-300">
            {activeNodesCount.toLocaleString('en-US')}
          </span>
        </div>
        <div className="absolute bottom-2 right-4 font-mono text-[10px] tracking-widest text-zinc-400">
          ENGINE: <span className="text-cyan-300">GLSL FRESNEL · 12-BLADE IRIS</span>
        </div>
      </div>

      {/* Global City Radar Pings */}
      <div className="pointer-events-none absolute inset-0 z-10 hidden md:block">
        {CITY_NODES.map((ping) => {
          const visible = progress >= ping.threshold
          return (
            <motion.div
              key={ping.city}
              style={{ left: ping.x, top: ping.y }}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: visible ? 0.94 : 0, scale: visible ? 1 : 0.85 }}
              transition={{ duration: 0.35 }}
              className="absolute flex items-center gap-2.5 rounded-xl border border-emerald-400/25 bg-[#09090b]/85 px-3.5 py-2 font-mono text-[10px] shadow-xl backdrop-blur-md"
            >
              <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
              <div>
                <div className="font-bold tracking-widest text-zinc-100">{ping.city}</div>
                <div className="text-emerald-300">{ping.aqi} · TELEMETRY SYNCED</div>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Top HUD */}
      <div className="absolute left-6 right-6 top-6 z-20 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400 sm:left-10 sm:right-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-[#09090b]/85 px-3.5 py-1.5 backdrop-blur-md">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          <span className="text-emerald-300">CIVICEYE VISION // v2026.4</span>
        </div>
        <button
          type="button"
          onClick={triggerExit}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#09090b]/85 px-3.5 py-1.5 text-zinc-200 backdrop-blur-md transition hover:border-emerald-400/45 hover:text-white"
        >
          <span>Skip</span>
          <ArrowRight size={12} />
        </button>
      </div>

      {/* 3D Tilt Optical Iris Stage */}
      <motion.div
        animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
        transition={{ type: 'spring', stiffness: 120, damping: 18 }}
        className="relative z-10 flex flex-col items-center"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <div className="relative flex h-[310px] w-[310px] items-center justify-center sm:h-[370px] sm:w-[370px]">
          {/* Outer Rotating Vernier Reticle */}
          <motion.svg
            viewBox="0 0 380 380"
            className="pointer-events-none absolute inset-0 h-full w-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
          >
            <circle
              cx="190"
              cy="190"
              r="174"
              fill="none"
              stroke="rgba(52,211,153,0.32)"
              strokeWidth="1.5"
              strokeDasharray="22 10 4 10"
            />
            <circle
              cx="190"
              cy="190"
              r="134"
              fill="none"
              stroke="rgba(34,211,238,0.34)"
              strokeWidth="1.2"
              strokeDasharray="44 18"
            />
            {[0, 90, 180, 270].map((deg) => (
              <line
                key={deg}
                x1="190"
                y1="10"
                x2="190"
                y2="24"
                stroke="#34d399"
                strokeWidth="2"
                transform={`rotate(${deg} 190 190)`}
              />
            ))}
          </motion.svg>

          {/* 360° Radar Sweep Cone */}
          <motion.div
            className="pointer-events-none absolute inset-[26px] rounded-full"
            style={{
              background:
                'conic-gradient(from 0deg, rgba(52,211,153,0.34) 0deg, rgba(34,211,238,0.1) 46deg, transparent 80deg)',
            }}
            animate={{ rotate: 360 }}
            transition={{ duration: 1.9, repeat: Infinity, ease: 'linear' }}
          />

          {/* Laser Lock-In Lines */}
          <svg viewBox="0 0 380 380" className="pointer-events-none absolute inset-0 h-full w-full">
            {PILLARS.map((pillar, idx) => {
              const rad = (pillar.angle * Math.PI) / 180
              const x2 = 190 + Math.cos(rad) * 150
              const y2 = 190 + Math.sin(rad) * 150
              const active = idx < activeCount
              return (
                <line
                  key={pillar.id}
                  x1="190"
                  y1="190"
                  x2={x2}
                  y2={y2}
                  stroke={pillar.color}
                  strokeWidth={pulsePillar === pillar.id ? '3' : active ? '2' : '0.8'}
                  strokeDasharray="4 4"
                  opacity={active ? 0.9 : 0.16}
                />
              )
            })}
          </svg>

          {/* 5 Interactive Sustainability Pillar Nodes */}
          {PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon
            const rad = (pillar.angle * Math.PI) / 180
            const rPct = 39.5
            const left = `${50 + Math.cos(rad) * rPct}%`
            const top = `${50 + Math.sin(rad) * rPct}%`
            const active = idx < activeCount
            const isHovered = hoveredPillar === pillar.id
            return (
              <motion.div
                key={pillar.id}
                style={{ left, top }}
                onMouseEnter={() => setHoveredPillar(pillar.id)}
                onMouseLeave={() => setHoveredPillar(null)}
                onClick={() => setPulsePillar(pillar.id)}
                initial={{ scale: 0.72, opacity: 0.35 }}
                animate={{
                  scale: isHovered ? 1.26 : active ? 1.1 : 0.88,
                  opacity: active ? 1 : 0.42,
                }}
                transition={{ duration: 0.22 }}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer"
              >
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl border bg-[#09090b]/95 backdrop-blur-md transition-all"
                  style={{
                    borderColor: active ? pillar.color : 'rgba(255,255,255,0.12)',
                    boxShadow: active ? `0 0 28px ${pillar.color}66` : 'none',
                    color: active ? pillar.color : '#71717a',
                  }}
                >
                  <Icon size={18} />
                </div>
                {isHovered && (
                  <div className="absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/10 bg-[#09090b]/95 px-2.5 py-1 font-mono text-[9px] text-zinc-100 shadow-lg">
                    {pillar.detail}
                  </div>
                )}
              </motion.div>
            )
          })}

          {/* Center 12-Blade Mechanical Optical Eye Iris */}
          <motion.div
            initial={{ scale: 0.65, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border border-emerald-400/65 bg-[#09090b]/95 shadow-[0_0_95px_rgba(16,185,129,0.6)]"
          >
            <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full">
              {Array.from({ length: 12 }).map((_, idx) => {
                const deg = idx * 30 + apertureOpen * 38
                const shift = apertureOpen * 18
                return (
                  <g key={idx} transform={`rotate(${deg} 60 60) translate(${shift} 0)`}>
                    <path
                      d="M60 10 L92 32 L66 56 Z"
                      fill="rgba(16, 185, 129, 0.18)"
                      stroke="rgba(52, 211, 153, 0.48)"
                      strokeWidth="0.7"
                    />
                  </g>
                )
              })}
            </svg>

            <motion.div
              className="absolute inset-2.5 rounded-full border-2 border-dashed border-cyan-400/50"
              animate={{ rotate: -360 }}
              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            />

            <motion.div
              className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/30 via-cyan-400/20 to-indigo-500/25 ring-1 ring-emerald-300/75"
              animate={{ scale: [1, 1.12, 1] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <div className="h-5 w-5 rounded-full bg-emerald-400 shadow-[0_0_30px_#34d399]" />
            </motion.div>

            {/* Dual-Ring Sonar Shockwave on Exit */}
            {exiting && (
              <>
                <motion.div
                  initial={{ scale: 0.8, opacity: 0.95 }}
                  animate={{ scale: 5.5, opacity: 0 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-300"
                />
                <motion.div
                  initial={{ scale: 0.6, opacity: 0.85 }}
                  animate={{ scale: 3.8, opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut', delay: 0.06 }}
                  className="pointer-events-none absolute inset-0 rounded-full border-2 border-cyan-300"
                />
              </>
            )}
          </motion.div>
        </div>

        {/* Brand */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.45 }}
          className="mt-1 text-center"
        >
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Civic
            <span className="bg-gradient-to-r from-emerald-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
              Eye
            </span>
          </h1>
          <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.24em] text-emerald-300/90">
            {subtitle}
          </p>
        </motion.div>

        {/* 5-Pillar Lock-In Pills */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 px-4">
          {PILLARS.map((pillar, idx) => {
            const active = idx < activeCount
            return (
              <span
                key={pillar.id}
                className="rounded-full border px-3 py-1 font-mono text-[10px] font-semibold tracking-wider transition-all"
                style={{
                  borderColor: active ? `${pillar.color}77` : 'rgba(255,255,255,0.08)',
                  backgroundColor: active ? `${pillar.color}1a` : 'rgba(15,16,20,0.75)',
                  color: active ? pillar.color : '#71717a',
                }}
              >
                {pillar.label}
              </span>
            )
          })}
        </div>

        {/* Telemetry Console with Live AQI Waveform */}
        <div className="mt-4 w-80 rounded-xl border border-white/10 bg-[#0f1014]/90 px-4 py-3 shadow-2xl backdrop-blur-md sm:w-96">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px]">
            <span className="flex items-center gap-1.5 text-emerald-300">
              <Radio size={11} className="animate-pulse" />
              {BOOT_LOGS[logIdx]}
            </span>
            <span className="font-bold tabular-nums text-white">{progress}%</span>
          </div>

          <svg viewBox="0 0 320 26" className="mb-2 h-6 w-full" fill="none">
            <path
              d="M 0 14 L 40 14 L 54 6 L 68 20 L 82 10 L 96 14 L 148 14 L 162 4 L 176 22 L 190 9 L 204 14 L 260 14 L 274 7 L 288 18 L 302 12 L 320 14"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1.5"
            />
            <path
              d="M 0 14 L 40 14 L 54 6 L 68 20 L 82 10 L 96 14 L 148 14 L 162 4 L 176 22 L 190 9 L 204 14 L 260 14 L 274 7 L 288 18 L 302 12 L 320 14"
              stroke="#34d399"
              strokeWidth="1.8"
              strokeDasharray="360"
              strokeDashoffset={360 - (progress / 100) * 360}
              strokeLinecap="round"
            />
          </svg>

          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-indigo-400 transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[9px] text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck size={10} className="text-emerald-400" />
              GEMINI VISION + SUPABASE
            </span>
            <span>GLSL FRESNEL + 3D ARCS</span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
