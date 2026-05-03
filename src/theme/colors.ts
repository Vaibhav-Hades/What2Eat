/**
 * Design token references — map to CSS variables defined in globals.css.
 * Use these instead of raw `var(--...)` strings in components.
 *
 * Usage:
 *   import { colors } from '@/theme/colors'
 *   style={{ background: colors.brand }}
 */

export const colors = {
  // Brand
  brand:       'var(--brand)',
  brandHover:  'var(--brand-hover)',
  brandSoft:   'var(--brand-soft)',
  brandBorder: 'var(--brand-border)',

  // Backgrounds
  bg: {
    primary:  'var(--bg-primary)',
    card:     'var(--bg-card)',
    cardHover:'var(--bg-card-hover)',
    input:    'var(--bg-input)',
  },

  // Text
  text: {
    primary:   'var(--text-primary)',
    secondary: 'var(--text-secondary)',
    muted:     'var(--text-muted)',
    onBrand:   '#000000', // text placed on top of --brand (yellow)
  },

  // Borders
  border: {
    subtle: 'var(--border-subtle)',
    brand:  'var(--brand-border)',
  },

  // Shadows
  shadow: {
    card:   'var(--shadow-card)',
    accent: 'var(--shadow-accent)',
  },

  // Semantic — danger (not in CSS vars, used directly in a few places)
  danger: {
    text:       'rgb(248,113,113)',
    bg:         'rgba(239,68,68,0.08)',
    border:     'rgba(239,68,68,0.2)',
    borderSoft: 'rgba(239,68,68,0.3)',
  },

  // Semantic — success
  success: {
    text:   '#4ade80',
    bg:     'rgba(74,222,128,0.1)',
  },
} as const
