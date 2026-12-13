import React, { useEffect } from 'react'
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion'

/**
 * HyperFrames-inspired ambient aurora drift + subtle film grain backdrop.
 * Purely decorative (pointer-events-none, fixed behind all app content).
 */
export function HyperFramesBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <style>{`
        @keyframes hf-aurora-a {
          0%, 100% { transform: translate3d(0%, 0%, 0) scale(1); }
          50% { transform: translate3d(4.5%, 3.2%, 0) scale(1.06); }
        }
        @keyframes hf-aurora-b {
          0%, 100% { transform: translate3d(0%, 0%, 0) scale(1); }
          50% { transform: translate3d(-4.1%, 3.8%, 0) scale(1.05); }
        }
        @keyframes hf-aurora-c {
          0%, 100% { transform: translate3d(0%, 0%, 0) scale(1); }
          50% { transform: translate3d(3.6%, -3%, 0) scale(1.04); }
        }
        @keyframes hf-grain-shift {
          0%, 100% { transform: translate(0, 0); }
          25% { transform: translate(-4%, 3%); }
          50% { transform: translate(3%, -4%); }
          75% { transform: translate(-3%, -2%); }
        }
        @keyframes hf-beam-sweep {
          0% { transform: translateX(-100%); opacity: 0; }
          20% { opacity: 0.75; }
          80% { opacity: 0.75; }
          100% { transform: translateX(200%); opacity: 0; }
        }
      `}</style>

      {/* Aurora Drift Blobs */}
      <div
        className="absolute -left-[12%] -top-[18%] h-[62vh] w-[62vw] rounded-full opacity-20 blur-[120px]"
        style={{
          background: 'radial-gradient(circle, rgba(52,211,153,0.45) 0%, transparent 70%)',
          animation: 'hf-aurora-a 16s ease-in-out infinite',
        }}
      />
      <div
        className="absolute -right-[10%] top-[8%] h-[58vh] w-[58vw] rounded-full opacity-15 blur-[130px]"
        style={{
          background: 'radial-gradient(circle, rgba(34,211,238,0.4) 0%, transparent 70%)',
          animation: 'hf-aurora-b 20s ease-in-out infinite',
        }}
      />
      <div
        className="absolute bottom-[-18%] left-[20%] h-[54vh] w-[54vw] rounded-full opacity-15 blur-[130px]"
        style={{
          background: 'radial-gradient(circle, rgba(129,140,248,0.32) 0%, transparent 70%)',
          animation: 'hf-aurora-c 24s ease-in-out infinite',
        }}
      />

      {/* Subtle SVG Film Grain Overlay */}
      <div
        className="absolute -inset-1/2 h-[200%] w-[200%] opacity-[0.035]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          animation: 'hf-grain-shift 0.8s steps(1) infinite',
        }}
      />
    </div>
  )
}

/**
 * Tracing-beam accent divider inspired by HyperFrames' tracing-beam component.
 */
export function TracingBeamDivider({ className = '' }) {
  return (
    <div className={`relative h-[1px] w-full overflow-hidden bg-white/10 ${className}`}>
      <div
        className="h-full w-1/3 bg-gradient-to-r from-transparent via-emerald-400 to-cyan-400"
        style={{ animation: 'hf-beam-sweep 4.5s ease-in-out infinite' }}
      />
    </div>
  )
}

/**
 * Framer Motion spring-smoothed scroll progress hairline.
 */
export function ScrollProgressBeam() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 28,
    restDelta: 0.001,
  })
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed left-0 right-0 top-0 z-[70] h-[2px] origin-left bg-gradient-to-r from-emerald-400 via-cyan-400 to-indigo-400 shadow-[0_0_12px_rgba(52,211,153,0.65)]"
    />
  )
}

/**
 * Executive Pro modal player for the 30.5s HyperFrames CivicEye Launch Film.
 */
export function DemoVideoModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-emerald-400/30 bg-[#09090b] shadow-2xl shadow-emerald-950/50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-[#0f1014] px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-emerald-300">
                  CivicEye 2026 · HyperFrames Launch Film (1080p)
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
              >
                Close (Esc)
              </button>
            </div>

            <div className="aspect-video w-full bg-black">
              <video
                src="/civiceye-demo.mp4"
                controls
                autoPlay
                playsInline
                className="h-full w-full object-contain"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
