'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'

export default function SplashScreen({ onDone }: { onDone: () => void }) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const hide = setTimeout(() => setVisible(false), 1000)
    return () => clearTimeout(hide)
  }, [])

  useEffect(() => {
    if (!visible) {
      const done = setTimeout(onDone, 400)
      return () => clearTimeout(done)
    }
  }, [visible, onDone])

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-4"
      style={{
        background: 'var(--bg-primary)',
        opacity: visible ? 1 : 0,
        transition: 'opacity 0.4s ease',
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      <div
        style={{
          transform: visible ? 'scale(1)' : 'scale(0.96)',
          opacity: visible ? 1 : 0,
          transition: 'transform 0.4s ease, opacity 0.4s ease',
        }}
        className="flex flex-col items-center gap-4"
      >
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            animation: 'splashEntry 0.5s cubic-bezier(0.34,1.56,0.64,1) both',
          }}
        >
          <Image src="/logo.png" alt="What2Eat" width={80} height={80} priority />
        </div>

        <div
          className="flex flex-col items-center gap-1"
          style={{ animation: 'splashFade 0.5s ease 0.15s both' }}
        >
          <p
            className="text-2xl font-black tracking-tight"
            style={{ color: 'var(--brand)', fontFamily: 'var(--font-poppins)' }}
          >
            What2Eat
          </p>
          <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
            Decide fast. Spend less.
          </p>
        </div>
      </div>

      <style>{`
        @keyframes splashEntry {
          from { opacity: 0; transform: scale(0.8); }
          to   { opacity: 1; transform: scale(1); }
        }
        @keyframes splashFade {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}
