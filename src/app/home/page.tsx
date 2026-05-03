'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { motion } from 'framer-motion'
import BottomNav from '@/components/BottomNav'
import IconCircle from '@/components/ui/IconCircle'
import { supabase } from '@/lib/supabaseClient'
import ThemeToggle from '@/components/ThemeToggle'
import type { User } from '@supabase/supabase-js'

const ThreeChef = dynamic(() => import('@/components/ChefModel'), { ssr: false })

const quickAmounts = [50, 100, 150, 200]

type SearchEntry = { budget: number; timestamp: number }
type RecentPick = { id: string; item_name: string; place_name: string; price: number; created_at: string }

function loadHistory(): SearchEntry[] {
  try { return JSON.parse(localStorage.getItem('search_history') ?? '[]') } catch { return [] }
}
function saveToHistory(budget: number) {
  const history = loadHistory()
  localStorage.setItem('search_history', JSON.stringify([{ budget, timestamp: Date.now() }, ...history].slice(0, 5)))
}
function getTimeAgo(dateStr: string): string {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 60000
  if (diff < 1) return 'just now'
  if (diff < 60) return `${Math.floor(diff)}m ago`
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`
  return 'Yesterday'
}

const spring = { type: 'spring' as const, stiffness: 260, damping: 20 }

export default function HomePage() {
  const router = useRouter()
  const [budget, setBudget] = useState('')
  const [useLocation, setUseLocation] = useState(true)
  const [locError, setLocError] = useState('')
  const [locating, setLocating] = useState(false)
  const [recentPicks, setRecentPicks] = useState<RecentPick[]>([])
  const [user, setUser] = useState<User | null>(null)
  const [imgError, setImgError] = useState(false)
  const [username, setUsername] = useState<string | null>(null)
  const [showUsernameModal, setShowUsernameModal] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [savingName, setSavingName] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setUser(session?.user ?? null))
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null))
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return
    if (localStorage.getItem('notif_asked')) return
    const timer = setTimeout(() => {
      Notification.requestPermission().finally(() => {
        localStorage.setItem('notif_asked', '1')
      })
    }, 3000)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!user) return
    supabase.from('recent_picks').select('*').eq('user_id', user.id)
      .order('created_at', { ascending: false }).limit(5)
      .then(({ data }) => setRecentPicks(data ?? []))
    supabase.from('profiles').select('username').eq('id', user.id).single()
      .then(({ data }) => data?.username ? setUsername(data.username) : setShowUsernameModal(true))
  }, [user])

  const handleSaveName = async () => {
    if (!nameInput.trim() || !user) return
    setSavingName(true)
    await supabase.from('profiles').upsert({ id: user.id, username: nameInput.trim() })
    setUsername(nameInput.trim())
    setShowUsernameModal(false)
    setSavingName(false)
  }

  const getGreeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }

  const getDisplayName = () => {
    if (username) return username
    const g = user?.user_metadata?.full_name
    return g ? g.split(' ')[0] : 'there'
  }

  const isValid = parseFloat(budget) > 0
  const canSearch = isValid && useLocation

  const handleSurprise = () => {
    const randomBudget = Math.floor(Math.random() * (300 - 100 + 1)) + 100
    sessionStorage.setItem('budget', String(randomBudget))
    // keep existing location if already stored from a previous search
    router.push('/results')
  }

  const triggerSearch = (budgetValue: string) => {
    const parsed = parseFloat(budgetValue)
    if (!parsed || parsed <= 0) return
    setLocError('')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        sessionStorage.setItem('userLat', String(pos.coords.latitude))
        sessionStorage.setItem('userLng', String(pos.coords.longitude))
        sessionStorage.setItem('budget', budgetValue)
        saveToHistory(parsed)
        setLocating(false)
        router.push('/results')
      },
      () => { setLocating(false); setLocError('Location access denied. Please enable it and try again.') },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  return (
    <main className="min-h-screen pb-24" style={{ background: 'var(--bg-primary)' }}>

      {/* Username modal */}
      {showUsernameModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-6 bg-black/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="w-full max-w-sm rounded-2xl shadow-2xl p-7 flex flex-col gap-5"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="text-center">
              <p className="text-3xl mb-2">👋</p>
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>What should we call you?</h2>
              <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>We&apos;ll use this to personalise your experience</p>
            </div>
            <input
              type="text"
              placeholder="Enter your name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
              className="w-full px-4 py-3.5 rounded-xl text-base focus:outline-none transition"
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                outline: 'none',
              }}
              onFocus={(e) => (e.target.style.borderColor = 'var(--brand)')}
              onBlur={(e) => (e.target.style.borderColor = 'var(--border-subtle)')}
              autoFocus
            />
            <motion.button
              onClick={handleSaveName}
              disabled={!nameInput.trim() || savingName}
              whileTap={{ scale: 0.97 }}
              className="w-full py-3.5 rounded-xl font-semibold transition-all duration-200"
              style={nameInput.trim() && !savingName
                ? { background: 'var(--brand)', color: '#000', boxShadow: 'var(--shadow-accent)' }
                : { background: 'var(--bg-input)', color: 'var(--text-muted)', cursor: 'not-allowed' }
              }
            >
              {savingName ? 'Saving...' : 'Continue →'}
            </motion.button>
          </motion.div>
        </div>
      )}

      <motion.div
        className="w-full max-w-[420px] mx-auto px-5 pt-12 flex flex-col gap-5"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="What2Eat" className="w-7 h-7 rounded-lg object-contain" />
            <div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{getGreeting()}, {getDisplayName()} 👋</p>
              <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>What2Eat</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user?.user_metadata?.avatar_url && !imgError ? (
              <img src={user.user_metadata.avatar_url} alt="avatar" onError={() => setImgError(true)}
                className="w-9 h-9 rounded-full object-cover"
                style={{ border: '2px solid var(--brand-border)' }} />
            ) : (
              <div className="w-9 h-9 rounded-full flex items-center justify-center"
                style={{ background: 'var(--brand)' }}>
                <span className="text-black text-sm font-bold">
                  {(user?.user_metadata?.full_name ?? user?.email ?? 'U').charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Budget card */}
        <div className="rounded-2xl p-5 flex flex-col gap-4"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-card)' }}>

          <div>
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Your Budget</p>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>How much do you want to spend?</p>
          </div>

          {/* Amount input */}
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold" style={{ color: 'var(--brand)' }}>₹</span>
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="0"
              className="w-full pl-10 pr-4 py-3.5 text-2xl font-bold rounded-xl transition"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)', outline: 'none' }}
              onFocus={(e) => (e.target.style.borderColor = 'var(--brand)')}
              onBlur={(e) => (e.target.style.borderColor = 'var(--border-subtle)')}
            />
          </div>

          {/* Quick chips */}
          <div className="flex gap-2">
            {quickAmounts.map((amt) => {
              const selected = budget === String(amt)
              return (
                <motion.button
                  key={amt}
                  onClick={() => setBudget(String(amt))}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  transition={spring}
                  className="flex-1 py-2 rounded-xl text-sm font-semibold transition-all duration-150"
                  style={selected
                    ? { background: 'var(--brand)', color: '#000', boxShadow: 'var(--shadow-accent)' }
                    : { background: 'var(--bg-input)', color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }
                  }
                >
                  ₹{amt}
                </motion.button>
              )
            })}
          </div>

          {/* Location toggle */}
          <div className="flex items-center justify-between py-3 px-4 rounded-xl"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)' }}>
            <div className="flex items-center gap-3">
              <IconCircle variant="filled" size="sm">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </IconCircle>
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Use my location</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Find food near you</p>
              </div>
            </div>
            <motion.button
              onClick={() => setUseLocation((prev) => { if (prev) setLocError(''); return !prev })}
              whileTap={{ scale: 0.9 }}
              className="w-11 h-6 rounded-full relative"
              style={{ background: useLocation ? 'var(--brand)' : 'var(--bg-card-hover)' }}
            >
              <motion.span
                className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm"
                animate={{ left: useLocation ? '22px' : '2px' }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            </motion.button>
          </div>

          {!useLocation && (
            <p className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>Turn on location to see nearby food</p>
          )}

          {locError && (
            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
              className="rounded-xl px-4 py-3 bg-red-500/10 border border-red-500/20">
              <p className="text-red-400 text-xs font-medium">📍 {locError}</p>
            </motion.div>
          )}

          {/* CTA */}
          <motion.button
            onClick={() => triggerSearch(budget)}
            disabled={!canSearch || locating}
            whileHover={canSearch && !locating ? { scale: 1.02 } : {}}
            whileTap={canSearch && !locating ? { scale: 0.97 } : {}}
            transition={spring}
            className="w-full py-3.5 rounded-xl font-bold text-base transition-all duration-200 flex items-center justify-center gap-2"
            style={canSearch && !locating
              ? { background: 'var(--brand)', color: '#000', boxShadow: 'var(--shadow-accent)' }
              : { background: 'var(--bg-input)', color: 'var(--text-muted)', cursor: 'not-allowed' }
            }
          >
            {locating ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Getting location...
              </>
            ) : 'Find Food 🍜'}
          </motion.button>

          {/* Surprise Me */}
          <motion.button
            onClick={handleSurprise}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={spring}
            className="w-full py-3 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2"
            style={{ background: 'transparent', border: '1px solid var(--brand-border)', color: 'var(--brand)' }}
          >
            🎲 Surprise Me
          </motion.button>

          {/* Ask Chef */}
          <motion.button
            onClick={() => router.push('/chat')}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={spring}
            className="w-full py-3 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2"
            style={{ background: 'transparent', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            🤖 Ask Chef
          </motion.button>
        </div>

        {/* Recent Picks */}
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
          <p className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>🍽️ Recent Picks</p>
          {recentPicks.length > 0 ? (
            <div className="flex flex-col gap-2">
              {recentPicks.map((pick) => (
                <motion.div key={pick.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between rounded-2xl px-4 py-3 transition-all duration-200"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}
                  whileHover={{ borderColor: 'var(--brand-border)' } as never}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <IconCircle variant="filled" size="sm">🍽️</IconCircle>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{pick.item_name}</p>
                      <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{pick.place_name}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end flex-shrink-0 ml-3">
                    <span className="text-xs font-bold" style={{ color: 'var(--brand)' }}>₹{pick.price}</span>
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{getTimeAgo(pick.created_at)}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {user ? 'No recent picks yet. Tap "I\'ll eat here" on a food card.' : 'Log in to see your recent picks.'}
            </p>
          )}
        </div>
      </motion.div>
      <BottomNav />
      <ThreeChef />
    </main>
  )
}
