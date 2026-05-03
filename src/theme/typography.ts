/**
 * Typography tokens — mirrors Tailwind utility values as JS constants.
 * Keeps font decisions in one place without removing Tailwind classes.
 *
 * Usage:
 *   import { typography } from '@/theme/typography'
 *   style={{ fontSize: typography.size.sm, fontWeight: typography.weight.bold }}
 */

export const typography = {
  // Font families (loaded via next/font in layout.tsx)
  fontFamily: {
    sans:    'var(--font-inter), sans-serif',
    heading: 'var(--font-poppins), sans-serif',
  },

  // Font sizes — matches Tailwind scale
  size: {
    xs:   '0.75rem',   // text-xs   — labels, timestamps, badges
    sm:   '0.875rem',  // text-sm   — body, captions
    base: '1rem',      // text-base — default body
    lg:   '1.125rem',  // text-lg
    xl:   '1.25rem',   // text-xl   — section titles
    '2xl':'1.5rem',    // text-2xl  — page headings
    '3xl':'1.875rem',  // text-3xl
    '4xl':'2.25rem',   // text-4xl  — hero numbers (e.g. spend amount)
  },

  // Font weights
  weight: {
    normal:    '400',
    medium:    '500',
    semibold:  '600',
    bold:      '700',
    extrabold: '800',
    black:     '900',
  },

  // Line heights
  leading: {
    tight:  '1.25',
    snug:   '1.375',
    normal: '1.5',
    relaxed:'1.625',
  },

  // Letter spacing
  tracking: {
    tight:  '-0.025em',
    normal: '0em',
    wide:   '0.025em',
    widest: '0.1em',   // used on uppercase labels
  },

  // Composed text styles — use as style spread
  textStyles: {
    pageHeading: {
      fontFamily: 'var(--font-poppins), sans-serif',
      fontSize:   '1.5rem',
      fontWeight: '700',
      lineHeight: '1.25',
    },
    sectionLabel: {
      fontSize:      '0.75rem',
      fontWeight:    '600',
      letterSpacing: '0.1em',
      textTransform: 'uppercase' as const,
    },
    body: {
      fontFamily: 'var(--font-inter), sans-serif',
      fontSize:   '0.875rem',
      fontWeight: '400',
      lineHeight: '1.5',
    },
    bodyMedium: {
      fontFamily: 'var(--font-inter), sans-serif',
      fontSize:   '0.875rem',
      fontWeight: '500',
      lineHeight: '1.5',
    },
    caption: {
      fontSize:   '0.75rem',
      fontWeight: '400',
      lineHeight: '1.5',
    },
    buttonLabel: {
      fontSize:   '0.875rem',
      fontWeight: '600',
      lineHeight: '1',
    },
  },
} as const
