'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { colors } from '@/theme'

// Vars owned by dark/light mode — clear any inline overrides when switching
const THEME_VARS = ['--bg-primary', '--bg-card', '--bg-card-hover', '--bg-input', '--text-primary', '--text-secondary', '--text-muted', '--border-subtle']

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])
  if (!mounted) return <div className="w-9 h-9" />

  const isDark = theme === 'dark'

  const handleToggle = () => {
    // Remove any inline overrides so .dark / :root CSS rules take effect cleanly
    THEME_VARS.forEach((v) => document.documentElement.style.removeProperty(v))
    setTheme(isDark ? 'light' : 'dark')
  }

  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      onClick={handleToggle}
      className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200"
      style={{
        background: colors.bg.card,
        border: `1px solid ${colors.border.subtle}`,
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = colors.brandBorder)}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = colors.border.subtle)}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? (
        <svg className="w-4 h-4" style={{ color: colors.brand }} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="5" />
          <path strokeLinecap="round" d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
        </svg>
      ) : (
        <svg className="w-4 h-4" style={{ color: colors.text.secondary }} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
        </svg>
      )}
    </motion.button>
  )
}
