import { ReactNode } from 'react'

type Variant = 'filled' | 'outline' | 'active'
type Size = 'sm' | 'md' | 'lg'

const sizes: Record<Size, string> = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
}

const styles: Record<Variant, React.CSSProperties> = {
  filled: {
    background: 'var(--brand-soft)',
    border: '1px solid var(--brand-border)',
    color: 'var(--brand)',
  },
  outline: {
    background: 'transparent',
    border: '1px solid var(--brand-border)',
    color: 'var(--brand)',
  },
  active: {
    background: 'var(--brand)',
    border: 'none',
    color: '#000',
    boxShadow: 'var(--brand-glow)',
  },
}

type Props = {
  children: ReactNode
  variant?: Variant
  size?: Size
  className?: string
}

export default function IconCircle({ children, variant = 'filled', size = 'md', className = '' }: Props) {
  return (
    <div
      className={`${sizes[size]} flex items-center justify-center rounded-full flex-shrink-0 ${className}`}
      style={styles[variant]}
    >
      {children}
    </div>
  )
}
