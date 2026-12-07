import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Command, Search, ArrowRight, CornerDownLeft } from 'lucide-react'

/**
 * Linear / Raycast-style global Command Palette (Ctrl+K / Cmd+K).
 */
export default function CommandPalette({ open, onClose, actions = [] }) {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return actions
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        (a.group || '').toLowerCase().includes(q) ||
        (a.hint || '').toLowerCase().includes(q)
    )
  }, [actions, query])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query, open])

  useEffect(() => {
    if (!open) {
      setQuery('')
      return
    }
    function handleKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        )
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault()
        filtered[selectedIndex].onSelect?.()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, filtered, selectedIndex, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
          className="fixed inset-0 z-[200] flex items-start justify-center bg-black/75 px-4 pt-[14vh] backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0d0f13] shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
              <Search size={16} className="text-zinc-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or jump to a section..."
                className="w-full bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
              />
              <kbd className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-xs text-zinc-500">
                  No matching commands.
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon || Command
                  const active = idx === selectedIndex
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        item.onSelect?.()
                        onClose()
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition ${
                        active
                          ? 'bg-white/[0.08] text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                            active
                              ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                              : 'border-white/10 bg-white/[0.03] text-zinc-400'
                          }`}
                        >
                          <Icon size={14} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold">{item.label}</p>
                          {item.hint && (
                            <p className="text-[10px] text-zinc-500">{item.hint}</p>
                          )}
                        </div>
                      </div>
                      {active ? (
                        <CornerDownLeft size={13} className="text-emerald-400" />
                      ) : (
                        <ArrowRight size={13} className="text-zinc-600" />
                      )}
                    </button>
                  )
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.08] bg-[#090a0d] px-4 py-2 text-[10px] text-zinc-500">
              <span>Navigate with ↑ ↓ · Select with Enter</span>
              <span className="font-mono text-emerald-400/80">CivicEye OS</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
