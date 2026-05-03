'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { colors } from '@/theme'

const STORAGE_KEY = 'w2e_custom_theme'

// Only brand + font are allowed — bg/text vars are owned by dark/light mode
type ThemeVars = {
  '--brand':     string
  '--font-body': string
}

const DEFAULTS: ThemeVars = {
  '--brand':     '#ffcf12',
  '--font-body': 'var(--font-inter), sans-serif',
}

// Keys that dark/light mode owns — never touch these
const PROTECTED = ['--bg-primary', '--bg-card', '--bg-card-hover', '--bg-input', '--text-primary', '--text-secondary', '--text-muted', '--border-subtle']

const FONT_OPTIONS = [
  { label: 'Inter',    value: 'var(--font-inter), sans-serif'    },
  { label: 'Poppins',  value: 'var(--font-poppins), sans-serif'  },
  { label: 'Serif',    value: 'Georgia, serif'                   },
  { label: 'Mono',     value: 'ui-monospace, monospace'          },
]

function applyVars(vars: ThemeVars) {
  const root = document.documentElement
  Object.entries(vars).forEach(([k, v]) => {
    if (k === '--font-body') {
      document.body.style.fontFamily = v
    } else if (!PROTECTED.includes(k)) {
      root.style.setProperty(k, v)
    }
  })
}

function load(): ThemeVars {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return DEFAULTS
    const parsed = JSON.parse(saved)
    // Strip any protected keys that may have been saved by a previous version
    PROTECTED.forEach((k) => delete parsed[k])
    return { ...DEFAULTS, ...parsed }
  } catch {
    return DEFAULTS
  }
}

export default function ThemeSwitcher() {
  const [open, setOpen] = useState(false)
  const [vars, setVars] = useState<ThemeVars>(DEFAULTS)
  const panelRef = useRef<HTMLDivElement>(null)

  // Restore saved theme on mount
  useEffect(() => {
    const saved = load()
    setVars(saved)
    applyVars(saved)
  }, [])

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const set = (key: keyof ThemeVars, value: string) => {
    const next = { ...vars, [key]: value }
    setVars(next)
    applyVars(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const reset = () => {
    setVars(DEFAULTS)
    applyVars(DEFAULTS)
    localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <div ref={panelRef} className="fixed right-4 bottom-24 z-[60] flex flex-col items-end gap-2">

      {/* Toggle button */}
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={() => setOpen((p) => !p)}
        className="w-10 h-10 rounded-full flex items-center justify-center shadow-lg"
        style={{ background: colors.brand, color: colors.text.onBrand }}
        title="Theme editor"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </motion.button>

      {/* Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="w-64 rounded-2xl p-4 flex flex-col gap-3 shadow-xl"
            style={{
              background: colors.bg.card,
              border: `1px solid ${colors.border.subtle}`,
              boxShadow: colors.shadow.card,
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: colors.text.muted }}>
                Theme Editor
              </p>
              <button
                onClick={reset}
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full transition-opacity hover:opacity-70"
                style={{ background: colors.bg.input, color: colors.text.muted }}
              >
                Reset
              </button>
            </div>

            {/* Color rows — brand only; bg/text are owned by dark/light mode */}
            {([
              { label: 'Brand', key: '--brand' },
            ] as { label: string; key: keyof ThemeVars }[]).map(({ label, key }) => (
              <div key={key} className="flex items-center justify-between gap-3">
                <label className="text-xs font-medium flex-1" style={{ color: colors.text.secondary }}>
                  {label}
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono" style={{ color: colors.text.muted }}>
                    {vars[key].startsWith('var') ? '—' : vars[key]}
                  </span>
                  <input
                    type="color"
                    value={vars[key].startsWith('var') ? '#ffffff' : vars[key]}
                    onChange={(e) => set(key, e.target.value)}
                    className="w-7 h-7 rounded-lg cursor-pointer border-0 p-0.5"
                    style={{ background: 'transparent' }}
                  />
                </div>
              </div>
            ))}

            {/* Divider */}
            <div style={{ borderTop: `1px solid ${colors.border.subtle}` }} />

            {/* Font selector */}
            <div className="flex items-center justify-between gap-3">
              <label className="text-xs font-medium" style={{ color: colors.text.secondary }}>
                Font
              </label>
              <select
                value={vars['--font-body']}
                onChange={(e) => set('--font-body', e.target.value)}
                className="text-xs rounded-lg px-2 py-1.5 flex-1 max-w-[140px] outline-none"
                style={{
                  background: colors.bg.input,
                  border: `1px solid ${colors.border.subtle}`,
                  color: colors.text.primary,
                }}
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
