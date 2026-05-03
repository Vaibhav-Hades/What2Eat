'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { showNotification } from '@/lib/notify'

const REMINDERS = [
  { hour: 13, key: 'reminder_lunch', title: 'Time to eat! 🍽️', body: 'Find something under your budget' },
  { hour: 19, key: 'reminder_dinner', title: 'Hungry again? 😋', body: 'Try something new tonight' },
]

function msUntil(hour: number): number {
  const now = new Date()
  const target = new Date(now)
  target.setHours(hour, 0, 0, 0)
  if (target <= now) target.setDate(target.getDate() + 1)
  return target.getTime() - now.getTime()
}
export default function ServiceWorkerRegistrar() {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const LAST_KEY = 'last_opened'
    const AWAY_MS = 2 * 60 * 60 * 1000
    const last = parseInt(localStorage.getItem(LAST_KEY) ?? '0', 10)
    if (last && Date.now() - last > AWAY_MS) {
      showNotification('🎲 Not sure what to eat?', 'Try Surprise Me!')
    }
    localStorage.setItem(LAST_KEY, String(Date.now()))
  }, [])

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
  }, [])

  useEffect(() => {
    const timers = REMINDERS.map(({ hour, key, title, body }) => {
      const todayKey = `${key}_${new Date().toDateString()}`
      if (localStorage.getItem(todayKey)) return null
      return setTimeout(() => {
        showNotification(title, body)
        localStorage.setItem(todayKey, '1')
      }, msUntil(hour))
    })
    return () => timers.forEach((t) => t && clearTimeout(t))
  }, [])

  useEffect(() => {
    if (!navigator.onLine && pathname !== '/offline') {
      router.replace('/offline')
    }

    const goOffline = () => router.replace('/offline')
    const goOnline = () => { if (pathname === '/offline') router.replace('/') }

    window.addEventListener('offline', goOffline)
    window.addEventListener('online', goOnline)
    return () => {
      window.removeEventListener('offline', goOffline)
      window.removeEventListener('online', goOnline)
    }
  }, [pathname, router])

  return null
}
