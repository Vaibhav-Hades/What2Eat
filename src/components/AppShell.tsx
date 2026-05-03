'use client'

import { useState } from 'react'
import SplashScreen from './SplashScreen'
import ThemeSwitcher from './ThemeSwitcher'

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [splashDone, setSplashDone] = useState(false)

  return (
    <>
      {!splashDone && <SplashScreen onDone={() => setSplashDone(true)} />}
      {/* Always render children so useEffect/router calls inside pages work
          during the splash. Visibility is controlled by opacity only. */}
      <div style={{ opacity: splashDone ? 1 : 0, transition: 'opacity 0.3s ease' }}>
        {children}
        <ThemeSwitcher />
      </div>
    </>
  )
}
