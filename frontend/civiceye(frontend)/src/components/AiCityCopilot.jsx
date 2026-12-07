import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { apiRequest } from '../lib/api'
import { Bot, Loader2, Send, Sparkles, X } from 'lucide-react'

const QUICK_PROMPTS = [
  'Which waste bins need urgent pickup?',
  'What is the live AQI & PM2.5?',
  'How much water have we conserved?',
  'Summarize city operations & traffic'
]

export default function AiCityCopilot({ open, onClose }) {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'CivicEye AI Copilot online. Ask me about live AQI, overflowing smart bins, water leak anomalies, or open civic reports.',
      source: 'Grounded Live Telemetry'
    }
  ])

  async function askCopilot(promptText) {
    const q = (promptText ?? input).trim()
    if (!q || loading) return

    setMessages((prev) => [...prev, { role: 'user', text: q }])
    if (!promptText) setInput('')
    setLoading(true)

    try {
      const res = await apiRequest('/api/v1/sustainability/copilot', {
        method: 'POST',
        body: JSON.stringify({ prompt: q })
      })
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          source: res.source || 'CivicEye Copilot'
        }
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.message || 'Unable to reach AI City Copilot.',
          source: 'Error'
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[180] flex justify-end bg-black/60 backdrop-blur-sm"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-white/[0.08] bg-[#09090b] text-zinc-100 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  <Bot size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">AI City Copilot</h3>
                  <p className="font-mono text-[10px] text-emerald-400">
                    Grounded in Live DB + Open-Meteo
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/10 p-1.5 text-zinc-400 transition hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            {/* Quick Prompts */}
            <div className="flex flex-wrap gap-1.5 border-b border-white/[0.06] bg-[#0d0f13] px-4 py-3">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => askCopilot(qp)}
                  className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-300 transition hover:border-emerald-400/40 hover:text-emerald-300"
                >
                  {qp}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl border p-3.5 text-xs leading-6 ${
                    m.role === 'user'
                      ? 'ml-8 border-white/15 bg-white text-[#09090b] font-semibold'
                      : 'mr-4 border-white/[0.08] bg-[#0f1014] text-zinc-200'
                  }`}
                >
                  <p className="whitespace-pre-line">{m.text}</p>
                  {m.source && m.role === 'assistant' && (
                    <p className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] text-emerald-400">
                      <Sparkles size={10} />
                      {m.source}
                    </p>
                  )}
                </div>
              ))}
              {loading && (
                <div className="mr-4 flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#0f1014] px-4 py-3 text-xs text-zinc-400">
                  <Loader2 size={14} className="animate-spin text-emerald-400" />
                  Querying live city telemetry...
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                askCopilot()
              }}
              className="flex items-center gap-2 border-t border-white/[0.08] bg-[#0d0f13] p-4"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about AQI, bins, water leaks..."
                className="flex-1 rounded-xl border border-white/10 bg-[#09090b] px-3.5 py-2.5 text-xs text-white outline-none placeholder:text-zinc-500 focus:border-emerald-400/50"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#09090b] transition hover:bg-zinc-200 disabled:opacity-50"
              >
                <Send size={15} />
              </button>
            </form>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
