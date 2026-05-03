'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { usePathname } from 'next/navigation'

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  const isThreeRoute = pathname.startsWith('/three')

  return (
    <>
      {/* Floating background blobs — hidden on 3D routes */}
      {!isThreeRoute && (
        <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
          <motion.div
            className="absolute w-72 h-72 bg-green-300 rounded-full blur-3xl opacity-20 top-[-60px] left-[-60px]"
            animate={{ x: [0, 50, -50, 0], y: [0, -50, 50, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute w-56 h-56 bg-emerald-200 rounded-full blur-3xl opacity-15 bottom-[-40px] right-[-40px]"
            animate={{ x: [0, -40, 40, 0], y: [0, 40, -40, 0] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: isThreeRoute ? 0 : 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: isThreeRoute ? 0 : -20 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          style={isThreeRoute ? { position: 'fixed', inset: 0, width: '100vw', height: '100vh' } : undefined}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </>
  )
}
