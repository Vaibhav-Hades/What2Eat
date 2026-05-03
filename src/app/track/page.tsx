'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import BottomNav from '@/components/BottomNav'
import { supabase } from '@/lib/supabaseClient'

type Pick = { price: number; created_at: string; item_name: string; place_name: string }

const BUDGET = 500
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function getToday() { return new Date().toISOString().split('T')[0] }
function isSameDay(a: string, b: string) { return new Date(a).toISOString().split('T')[0] === b }
function getWeeklyTotals(picks: Pick[]) {
  const totals = Array(7).fill(0)
  picks.forEach((p) => { const d = new Date(p.created_at).getDay(); totals[d === 0 ? 6 : d - 1] += Number(p.price) })
  const todayIdx = (() => { const d = new Date().getDay(); return d === 0 ? 6 : d - 1 })()
  return DAY_LABELS.map((label, i) => ({ day: label, amount: totals[i], isToday: i === todayIdx }))
}

export default function TrackPage() {
  const router = useRouter()
  const [picks, setPicks] = useState<Pick[]>([])
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => { if (!loading) setTimeout(() => setMounted(true), 30) }, [loading])

  useEffect(() => {
    const fetch = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      const { data } = await supabase.from('recent_picks')
        .select('price, created_at, item_name, place_name')
        .eq('user_id', user.id).order('created_at', { ascending: false })
      setPicks(data ?? [])
      setLoading(false)
    }
    fetch()
    window.addEventListener('focus', fetch)
    return () => window.removeEventListener('focus', fetch)
  }, [])

  const today = getToday()
  const todayPicks = picks.filter((p) => isSameDay(p.created_at, today))
  const totalSpent = todayPicks.reduce((sum, p) => sum + Number(p.price), 0)
  const remaining = Math.max(BUDGET - totalSpent, 0)
  const progress = Math.min((totalSpent / BUDGET) * 100, 100)
  const weeklyData = getWeeklyTotals(picks)
  const maxAmount = Math.max(...weeklyData.map((d) => d.amount), 1)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const weeklyTotal = picks
    .filter((p) => p.created_at >= sevenDaysAgo)
    .reduce((sum, p) => sum + Number(p.price), 0)
  const insightMessage = totalSpent === 0
    ? "You haven't spent anything today"
    : totalSpent <= 100 ? "You're within your budget 👍"
    : "You've exceeded your budget ⚠️"

  const activeDays = weeklyData.filter((d) => !d.isToday && d.amount > 0).length
  const weeklyAvg = activeDays > 0 ? weeklyTotal / activeDays : 0
  const comparisonMessage = weeklyAvg === 0 || totalSpent === 0
    ? null
    : totalSpent > weeklyAvg
    ? { text: "You're spending more than usual", warn: true }
    : { text: "You're on track 👍", warn: false }

  if (!loading && picks.length === 0) return (
    <main className="min-h-screen pb-24 flex flex-col" style={{ background: 'var(--bg-primary)' }}>
      <div className="flex-1 flex flex-col items-center justify-center px-5 text-center gap-5">
        <span className="text-5xl">🍽️</span>
        <div>
          <p className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>No spending tracked yet</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Start picking food to track your spending</p>
        </div>
        <button
          onClick={() => router.push('/home')}
          className="px-6 py-2.5 rounded-full text-sm font-bold"
          style={{ background: 'var(--brand)', color: '#000' }}
        >
          Find Food
        </button>
      </div>
      <BottomNav />
    </main>
  )

  return (
    <main className="min-h-screen pb-24" style={{ background: 'var(--bg-primary)' }}>
      <div className="w-full max-w-[420px] mx-auto px-5 pt-12 flex flex-col gap-4">

        {/* Header */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Overview</p>
          <h1 className="text-2xl font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>Spending Tracker</h1>
        </div>

        {/* Summary card */}
        <div className="rounded-2xl p-5"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-card)' }}>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Total Spent Today</p>
          <p className="text-4xl font-black mt-1 tracking-tight" style={{ color: 'var(--brand)' }}>₹{totalSpent}</p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>of ₹{BUDGET} monthly budget</p>
          <div className="mt-4 rounded-full h-1.5" style={{ background: 'var(--bg-input)' }}>
            <div className="rounded-full h-1.5 transition-all duration-500" style={{ width: `${progress}%`, background: 'var(--brand)' }} />
          </div>
          <div className="flex justify-between mt-2">
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Spent: ₹{totalSpent}</span>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Left: ₹{remaining}</span>
          </div>
        </div>

        {/* Insight */}
        <div className="rounded-xl px-4 py-3"
          style={{ background: 'var(--brand-soft)', border: '1px solid var(--brand-border)' }}>
          <p className="text-sm font-medium" style={{ color: 'var(--brand)' }}>💡 {insightMessage}</p>
        </div>

        {/* Comparison insight */}
        {comparisonMessage && (
          <div className="rounded-xl px-4 py-3"
            style={comparisonMessage.warn
              ? { background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }
              : { background: 'var(--brand-soft)', border: '1px solid var(--brand-border)' }
            }>
            <p className="text-sm font-medium"
              style={{ color: comparisonMessage.warn ? '#f87171' : 'var(--brand)' }}>
              📊 {comparisonMessage.text}
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Daily avg this week: ₹{Math.round(weeklyAvg)}
            </p>
          </div>
        )}

        {/* Bar chart */}
        <div className="rounded-2xl p-5"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-card)' }}>
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>This Week</p>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>₹ per day</span>
          </div>
          <p className="text-xs font-semibold mb-4" style={{ color: 'var(--brand)' }}>₹{weeklyTotal} spent this week</p>
          {loading ? (
            <div className="flex items-end justify-between gap-1.5 h-28 animate-pulse">
              {DAY_LABELS.map((d) => (
                <div key={d} className="flex flex-col items-center gap-1.5 flex-1">
                  <div className="w-full rounded-t-lg" style={{ height: '40%', minHeight: '8px', background: 'var(--bg-input)' }} />
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{d}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-end justify-between gap-1.5" style={{ height: '112px' }}>
              {weeklyData.map((d) => {
                const heightPct = mounted ? (d.amount / maxAmount) * 85 : 0
                const barBg = d.isToday
                  ? 'var(--brand)'
                  : d.amount > 0
                  ? 'rgba(250,204,21,0.18)'
                  : 'var(--bg-input)'
                return (
                  <div key={d.day} className="flex flex-col items-center justify-end gap-1" style={{ flex: 1, height: '100%' }}>
                    <span className="text-[10px] font-medium transition-opacity duration-300"
                      style={{ color: 'var(--text-muted)', opacity: d.amount > 0 ? 1 : 0, minHeight: '14px' }}>
                      {d.amount > 0 ? d.amount : ''}
                    </span>
                    <div
                      className="w-full rounded-t-xl"
                      style={{
                        height: `${Math.max(heightPct, 4)}%`,
                        background: barBg,
                        transition: 'height 0.6s cubic-bezier(0.34,1.56,0.64,1)',
                        boxShadow: d.isToday ? '0 0 10px rgba(250,204,21,0.35)' : 'none',
                      }}
                    />
                    <div className="flex flex-col items-center gap-0.5 pt-1.5">
                      <span className="text-[10px] font-semibold"
                        style={{ color: d.isToday ? 'var(--brand)' : 'var(--text-muted)' }}>
                        {d.day}
                      </span>
                      {d.isToday && (
                        <div className="w-1 h-1 rounded-full" style={{ background: 'var(--brand)' }} />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Today's picks */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Today&apos;s Picks</p>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {todayPicks.length} item{todayPicks.length !== 1 ? 's' : ''}
            </span>
          </div>
          {loading ? (
            <div className="flex flex-col gap-2 animate-pulse">
              {[1, 2].map((n) => (
                <div key={n} className="flex items-center gap-3 rounded-2xl px-4 py-3.5"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
                  <div className="w-10 h-10 rounded-xl" style={{ background: 'var(--bg-input)' }} />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 rounded w-2/3" style={{ background: 'var(--bg-input)' }} />
                    <div className="h-3 rounded w-1/3" style={{ background: 'var(--bg-input)', opacity: 0.6 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : todayPicks.length === 0 ? (
            <div className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>
              No picks today yet. Tap &quot;I&apos;ll eat here&quot; on a food card.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {todayPicks.map((p, i) => (
                <div key={i} className="flex items-center justify-between rounded-2xl px-4 py-3.5 transition-all duration-200"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg"
                      style={{ background: 'var(--brand-soft)' }}>🍽️</div>
                    <div>
                      <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{p.item_name}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{p.place_name}</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold" style={{ color: 'var(--brand)' }}>-₹{p.price}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <BottomNav />
    </main>
  )
}
