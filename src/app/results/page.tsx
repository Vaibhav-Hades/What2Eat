'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence, Variants } from 'framer-motion'
import BottomNav from '@/components/BottomNav'
import { getRecommendations } from '@/lib/recommendationEngine'
import { supabase } from '@/lib/supabaseClient'

import Image from 'next/image'

type Result = {
  item_name: string; name: string; price: number; distance: number
  latitude: number; longitude: number; category: string
  isBestPick?: boolean; timeToReach?: number; image_url?: string
}
type Expense = { amount: number; date: string; item_name: string }

function saveExpense(amount: number, item_name: string) {
  const today = new Date().toISOString().split('T')[0]
  const existing: Expense[] = JSON.parse(localStorage.getItem('expenses') ?? '[]')
  existing.push({ amount, date: today, item_name })
  localStorage.setItem('expenses', JSON.stringify(existing))
}
function getTodayTotal(): number {
  const today = new Date().toISOString().split('T')[0]
  const existing: Expense[] = JSON.parse(localStorage.getItem('expenses') ?? '[]')
  return existing.filter((e) => e.date === today).reduce((sum, e) => sum + e.amount, 0)
}

const starPath = "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"

function InteractiveStars({ avg, userRating, onRate }: { avg: number; userRating: number; onRate: (s: number) => void }) {
  const [hovered, setHovered] = useState(0)
  const display = hovered || userRating || avg
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((s) => (
          <button key={s} onClick={() => onRate(s)} onMouseEnter={() => setHovered(s)} onMouseLeave={() => setHovered(0)}
            className="transition-transform duration-100 hover:scale-125 active:scale-110">
            <svg className="w-4 h-4" style={{ color: s <= Math.round(display) ? 'var(--brand)' : 'var(--border-subtle)' }}
              fill="currentColor" viewBox="0 0 20 20">
              <path d={starPath} />
            </svg>
          </button>
        ))}
      </div>
      {avg > 0 && (
        <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
          {avg.toFixed(1)}
        </span>
      )}
    </div>
  )
}

const cardListVariants: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.12 } } }
const cardVariants: Variants = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } } }

export default function ResultsPage() {
  const router = useRouter()
  const [results, setResults] = useState<Result[]>([])
  const [userLat, setUserLat] = useState<number | null>(null)
  const [userLng, setUserLng] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [totalSpent, setTotalSpent] = useState(0)
  const [savedItems, setSavedItems] = useState<Set<number>>(new Set())
  const [savedPlaces, setSavedPlaces] = useState<Set<number>>(new Set())
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [pickedItems, setPickedItems] = useState<Set<number>>(new Set())
  const [toast, setToast] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'veg' | 'non-veg'>('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [avgRatings, setAvgRatings] = useState<Record<string, number>>({})
  const [userRatings, setUserRatings] = useState<Record<string, number>>({})

  useEffect(() => {
    const lat = parseFloat(sessionStorage.getItem('userLat') ?? '')
    const lng = parseFloat(sessionStorage.getItem('userLng') ?? '')
    const budget = parseFloat(sessionStorage.getItem('budget') ?? '')
    if (!lat || !lng || !budget) { router.push('/home'); return }
    setUserLat(lat); setUserLng(lng)
    getRecommendations(lat, lng, budget)
      .then((data) => { setResults(data as Result[]); setTotalSpent(getTodayTotal()); setLoading(false) })
      .catch(() => { setError('Failed to fetch recommendations. Please try again.'); setLoading(false) })
  }, [])

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      supabase.from('saved_places').select('place_name, item_name').eq('user_id', user.id)
        .then(({ data }) => { if (data) setSavedIds(data.map((r) => r.place_name + r.item_name)) })
    })
  }, [])

  useEffect(() => {
    if (!results.length) return
    const keys = results.map((r) => `${r.item_name}__${r.name}`)
    supabase.from('ratings').select('item_name, place_name, rating, user_id')
      .in('item_name', results.map((r) => r.item_name))
      .then(async ({ data }) => {
        if (!data) return
        const avgs: Record<string, number> = {}
        keys.forEach((key) => {
          const [iName, pName] = key.split('__')
          const rows = data.filter((r) => r.item_name === iName && r.place_name === pName)
          if (rows.length) avgs[key] = rows.reduce((s, r) => s + r.rating, 0) / rows.length
        })
        setAvgRatings(avgs)
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        const mine: Record<string, number> = {}
        data.filter((r) => r.user_id === user.id).forEach((r) => { mine[`${r.item_name}__${r.place_name}`] = r.rating })
        setUserRatings(mine)
      })
  }, [results])

  const isSaved = (item: Result) => savedIds.includes(item.name + item.item_name)

  const handleToggleSave = async (item: Result, index: number) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setToast('Please log in to save places'); setTimeout(() => setToast(''), 3000); return }
    const key = item.name + item.item_name
    if (savedIds.includes(key)) {
      await supabase.from('saved_places').delete().eq('user_id', user.id).eq('place_name', item.name).eq('item_name', item.item_name)
      setSavedIds((prev) => prev.filter((id) => id !== key))
      setSavedPlaces((prev) => { const next = new Set(prev); next.delete(index); return next })
      setToast('Removed from saved')
    } else {
      await supabase.from('saved_places').insert({ user_id: user.id, place_name: item.name, item_name: item.item_name, price: item.price, lat: item.latitude, lng: item.longitude })
      setSavedIds((prev) => [...prev, key])
      setSavedPlaces((prev) => new Set(prev).add(index))
      setToast(`${item.item_name} saved!`)
    }
    setTimeout(() => setToast(''), 3000)
  }

  const getMapsUrl = (foodLat: number, foodLng: number): string | null => {
    if (!userLat || !userLng) return null
    return `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${foodLat},${foodLng}`
  }

  const handleViewOnMap = (item: Result, index: number, url: string | null) => {
    if (!url) return
    if (!savedItems.has(index)) { saveExpense(item.price, item.item_name); setSavedItems((prev) => new Set(prev).add(index)); setTotalSpent((prev) => prev + item.price) }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handlePick = async (item: Result, index: number) => {
    if (pickedItems.has(index)) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setToast('Please log in to track spending'); setTimeout(() => setToast(''), 3000); return }
    await supabase.from('recent_picks').insert({ user_id: user.id, item_name: item.item_name, place_name: item.name, price: item.price })
    setPickedItems((prev) => new Set(prev).add(index))
    setToast('Added to your spending ✓')
    setTimeout(() => setToast(''), 2500)
  }

  const insightMessage = totalSpent === 0 ? "You haven't spent anything today" : totalSpent <= 100 ? "You're within your budget 👍" : "You've exceeded your budget ⚠️"

  const ratingKey = (item: Result) => `${item.item_name}__${item.name}`

  const handleShare = async (item: Result) => {
    const text = `Check this out on What2Eat 🍽️\n\n${item.item_name} at ${item.name} for ₹${item.price}`
    if (navigator.share) {
      await navigator.share({ title: 'What2Eat Recommendation', text, url: window.location.href }).catch(() => {})
    } else {
      await navigator.clipboard.writeText(text)
      setToast('Copied to clipboard!')
      setTimeout(() => setToast(''), 2500)
    }
  }

  const handleRating = async (item: Result, rating: number) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setToast('Please log in to rate'); setTimeout(() => setToast(''), 3000); return }
    const key = ratingKey(item)
    await supabase.from('ratings').upsert(
      { user_id: user.id, item_name: item.item_name, place_name: item.name, rating },
      { onConflict: 'user_id,item_name,place_name' }
    )
    setUserRatings((prev) => ({ ...prev, [key]: rating }))
    setAvgRatings((prev) => {
      const existing = prev[key]
      return { ...prev, [key]: existing ? (existing + rating) / 2 : rating }
    })
    setToast(`Rated ${rating}★`)
    setTimeout(() => setToast(''), 2000)
  }

  // Derive unique categories from results for dynamic chips
  const categories = ['all', ...Array.from(new Set(results.map((r) => r.category.toLowerCase()).filter(Boolean)))]

  const filteredResults = results.filter((item) => {
    const cat = item.category.toLowerCase()
    const matchType = filterType === 'all' || cat.includes(filterType)
    const matchCategory = filterCategory === 'all' || cat.includes(filterCategory)
    return matchType && matchCategory
  })

  return (
    <main className="min-h-screen pb-24" style={{ background: 'var(--bg-primary)' }}>
      <motion.div className="w-full max-w-[420px] mx-auto px-5 pt-12 flex flex-col gap-4"
        initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: 'easeOut' }}>

        {/* Header */}
        <div className="flex items-center gap-3">
          <motion.button onClick={() => router.push('/home')} whileTap={{ scale: 0.92 }}
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
            <svg className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </motion.button>
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Top Picks</h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>📍 Showing results near you</p>
          </div>
        </div>

        {/* Skeleton */}
        {loading && (
          <div className="flex flex-col gap-3 pt-1">
            {[1, 2, 3].map((n) => (
              <div key={n} className="rounded-2xl p-5 animate-pulse" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
                <div className="w-full h-36 rounded-xl mb-3" style={{ background: 'var(--bg-input)' }} />
                <div className="flex justify-between mb-3">
                  <div className="h-4 rounded-full w-16" style={{ background: 'var(--bg-input)' }} />
                  <div className="h-4 rounded-full w-12" style={{ background: 'var(--bg-input)' }} />
                </div>
                <div className="h-5 rounded w-3/4 mb-2" style={{ background: 'var(--bg-input)' }} />
                <div className="h-4 rounded w-1/2 mb-4" style={{ background: 'var(--bg-input)', opacity: 0.6 }} />
                <div className="h-9 rounded-xl mt-4" style={{ background: 'var(--bg-input)', opacity: 0.6 }} />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl px-5 py-4 text-center bg-red-500/10 border border-red-500/20">
            <p className="text-red-400 text-sm font-medium">{error}</p>
            <button onClick={() => router.push('/home')} className="mt-3 text-xs text-yellow-400 font-semibold">← Go back</button>
          </motion.div>
        )}

        {/* No results */}
        {!loading && !error && results.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
            <p className="text-4xl mb-3">😕</p>
            <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>No food found within your budget.</p>
            <button onClick={() => router.push('/home')} className="mt-3 text-xs text-yellow-400 font-semibold">← Try a higher budget</button>
          </motion.div>
        )}

        {/* Spending summary */}
        {!loading && !error && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="rounded-xl px-4 py-3 flex items-center justify-between"
            style={{ background: 'var(--brand-soft)', border: '1px solid var(--brand-border)' }}>
            <p className="text-sm font-semibold" style={{ color: 'var(--brand)' }}>💰 Today: ₹{totalSpent}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{insightMessage}</p>
          </motion.div>
        )}

        {/* Filters */}
        {!loading && results.length > 0 && (
          <div className="flex flex-col gap-2">
            {/* Veg / Non-veg toggle */}
            <div className="flex gap-2">
              {(['all', 'veg', 'non-veg'] as const).map((type) => {
                const active = filterType === type
                const labels: Record<string, string> = { all: 'All', veg: '🥦 Veg', 'non-veg': '🍗 Non-veg' }
                return (
                  <motion.button
                    key={type}
                    onClick={() => setFilterType(type)}
                    whileTap={{ scale: 0.95 }}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-150"
                    style={active
                      ? { background: 'var(--brand)', color: '#000' }
                      : { background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }
                    }
                  >
                    {labels[type]}
                  </motion.button>
                )
              })}
            </div>

            {/* Category chips */}
            <div className="flex gap-2 overflow-x-auto pb-0.5">
              {categories.map((cat) => {
                const active = filterCategory === cat
                return (
                  <motion.button
                    key={cat}
                    onClick={() => setFilterCategory(cat)}
                    whileTap={{ scale: 0.95 }}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150"
                    style={active
                      ? { background: 'var(--brand)', color: '#000' }
                      : { background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }
                    }
                  >
                    {cat === 'all' ? 'All Categories' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </motion.button>
                )
              })}
            </div>
          </div>
        )}

        {/* No filtered results */}
        {!loading && !error && results.length > 0 && filteredResults.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-10">
            <p className="text-3xl mb-2">🔍</p>
            <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>No results match this filter.</p>
            <button onClick={() => { setFilterType('all'); setFilterCategory('all') }}
              className="mt-3 text-xs font-semibold" style={{ color: 'var(--brand)' }}>Clear filters</button>
          </motion.div>
        )}

        {/* Cards */}
        <motion.div layout className="flex flex-col gap-4" initial="hidden" animate="visible" variants={cardListVariants}>
          {filteredResults.map((item, index) => (
            <motion.div layout key={index} variants={cardVariants}
              whileHover={{ y: -2 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className="relative rounded-2xl p-5 transition-all duration-200 group"
              style={{
                background: 'var(--bg-card)',
                border: item.isBestPick ? `1.5px solid var(--brand-border)` : '1px solid var(--border-subtle)',
                boxShadow: item.isBestPick ? 'var(--brand-glow)' : 'var(--shadow-card)',
              }}>

              {item.isBestPick && (
                <div className="absolute -top-3 left-4">
                  <span className="bg-yellow-400 text-black text-xs font-bold px-3 py-1 rounded-full">
                    ⭐ Best Pick
                  </span>
                </div>
              )}

              {/* Food image */}
              <div className="w-full h-36 relative rounded-xl overflow-hidden mb-3">
                <Image
                  src={item.image_url || `https://picsum.photos/seed/${encodeURIComponent(item.item_name)}/400/200`}
                  alt={item.item_name}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                  sizes="420px"
                  unoptimized
                />
              </div>

              {/* Top row */}
              <div className="flex items-start justify-between mb-3">
                <span className="px-2.5 py-1 text-xs font-semibold rounded-full"
                  style={{ background: 'var(--brand-soft)', color: 'var(--brand)', border: '1px solid var(--brand-border)' }}>
                  {item.category}
                </span>
                <div className="flex items-center gap-2">
                  <motion.button whileTap={{ scale: 0.8 }} whileHover={{ scale: 1.2 }}
                    onClick={() => handleShare(item)}
                    className="text-base leading-none" title="Share">
                    🔗
                  </motion.button>
                  <motion.button whileTap={{ scale: 0.8 }} whileHover={{ scale: 1.2 }}
                    onClick={() => handleToggleSave(item, index)}
                    className="text-base leading-none" title={isSaved(item) ? 'Unsave' : 'Save'}>
                    {isSaved(item) ? '❤️' : '🤍'}
                  </motion.button>
                  <span className="px-2.5 py-1 text-xs font-bold rounded-full" style={{ background: 'var(--brand)', color: '#000' }}>
                    ₹{item.price}
                  </span>
                </div>
              </div>

              {/* Content */}
              <h3 className="text-base font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>{item.item_name}</h3>
              <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>{item.name}</p>

              <div className="flex items-center justify-between mt-2.5">
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {item.distance.toFixed(2)} km{item.timeToReach !== undefined && ` • ${item.timeToReach} min walk`}
                </p>
                <InteractiveStars
                  avg={avgRatings[ratingKey(item)] ?? 0}
                  userRating={userRatings[ratingKey(item)] ?? 0}
                  onRate={(s) => handleRating(item, s)}
                />
              </div>

              {/* Actions */}
              <div className="mt-4 flex gap-2">
                <motion.button whileTap={{ scale: 0.97 }} whileHover={{ scale: 1.02 }}
                  onClick={() => { const url = getMapsUrl(item.latitude, item.longitude); if (url) window.open(url, '_blank', 'noopener,noreferrer') }}
                  className="flex-1 py-2.5 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-all duration-200"
                  style={{ border: '1px solid var(--brand-border)', color: 'var(--brand)', background: 'transparent' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(250,204,21,0.08)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
                  📍 Open in Maps
                </motion.button>
                <motion.button whileTap={{ scale: 0.97 }}
                  onClick={() => handleViewOnMap(item, index, getMapsUrl(item.latitude, item.longitude))}
                  className="flex-1 py-2.5 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-all duration-200"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                  {savedItems.has(index) ? '✓ Navigating' : 'Navigate'}
                </motion.button>
              </div>

              {/* I'll eat here */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                whileHover={!pickedItems.has(index) ? { scale: 1.01 } : {}}
                onClick={() => handlePick(item, index)}
                disabled={pickedItems.has(index)}
                className="mt-2 w-full py-3 rounded-xl text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2"
                style={pickedItems.has(index)
                  ? { background: 'var(--bg-input)', color: 'var(--text-muted)', cursor: 'not-allowed' }
                  : { background: 'var(--brand)', color: '#000', boxShadow: 'var(--shadow-accent)' }
                }
              >
                {pickedItems.has(index) ? '✓ Added to spending' : '🍽️ I\'ll eat here'}
              </motion.button>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 text-sm font-medium px-5 py-3 rounded-2xl shadow-xl z-50 whitespace-nowrap"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
      <BottomNav />
    </main>
  )
}
