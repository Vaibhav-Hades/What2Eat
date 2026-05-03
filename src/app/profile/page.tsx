'use client'

import { useEffect, useState } from 'react'
import { motion, Variants } from 'framer-motion'
import BottomNav from '@/components/BottomNav'
import { supabase } from '@/lib/supabaseClient'
import ThemeToggle from '@/components/ThemeToggle'
import type { User } from '@supabase/supabase-js'

type SavedPlace = { id: string; item_name: string; place_name: string; price: number }
type Subscription = { plan: string; status: string; valid_till: string }

const features = [
  'No ads, seamless experience',
  'Custom categorized spending',
  'Export monthly expense reports',
]

const listVariants: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }
const itemVariants: Variants = { hidden: { opacity: 0, x: -8 }, visible: { opacity: 1, x: 0, transition: { duration: 0.2 } } }

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null)
  const [username, setUsername] = useState<string | null>(null)
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([])
  const [imgError, setImgError] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const { data: { user: u } } = await supabase.auth.getUser()
      if (!u) { setLoading(false); return }
      setUser(u)
      const [profileRes, subRes, savedRes] = await Promise.all([
        supabase.from('profiles').select('username').eq('id', u.id).single(),
        supabase.from('subscriptions').select('plan, status, valid_till').eq('user_id', u.id).maybeSingle(),
        supabase.from('saved_places').select('id, item_name, place_name, price').eq('user_id', u.id).order('created_at', { ascending: false }),
      ])
      if (profileRes.data?.username) setUsername(profileRes.data.username)
      if (subRes.data) setSubscription(subRes.data)
      setSavedPlaces(savedRes.data ?? [])
      setLoading(false)
    }
    load()
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) { setUser(null); setLoading(false) }
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  const displayName = username || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'
  const isSubscribed = subscription?.status === 'active'

  if (loading) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-3" style={{ background: 'var(--bg-primary)' }}>
        <svg className="w-7 h-7 animate-spin" style={{ color: 'var(--brand)' }} fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading profile...</p>
      </main>
    )
  }

  return (
    <main className="min-h-screen pb-24" style={{ background: 'var(--bg-primary)' }}>
      <motion.div className="w-full max-w-md mx-auto px-5 pt-12 flex flex-col gap-4"
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: 'easeOut' }}>

        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Profile</h1>
          <ThemeToggle />
        </div>

        {/* ── Profile Info ── */}
        <div className="rounded-2xl p-5 flex items-center gap-4"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-card)' }}>
          {user?.user_metadata?.avatar_url && !imgError ? (
            <img src={user.user_metadata.avatar_url} alt="avatar" onError={() => setImgError(true)}
              className="w-14 h-14 rounded-full object-cover flex-shrink-0"
              style={{ border: '2px solid var(--brand-border)' }} />
          ) : (
            <div className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ background: 'var(--brand)' }}>
              <span className="text-black text-xl font-bold">{displayName.charAt(0).toUpperCase()}</span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-bold truncate" style={{ color: 'var(--text-primary)' }}>{displayName}</h2>
            <p className="text-sm truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>{user?.email}</p>
            <span className="text-xs font-medium" style={{ color: 'var(--brand)' }}>● Google account</span>
          </div>
        </div>

        {/* ── Subscription ── */}
        {isSubscribed ? (
          <div className="rounded-2xl p-5 relative overflow-hidden"
            style={{ background: 'var(--bg-card)', border: '1.5px solid var(--brand-border)', boxShadow: 'var(--brand-glow)' }}>
            <div className="absolute top-0 right-0 w-28 h-28 bg-yellow-400 opacity-5 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 text-black text-xs font-black rounded-full" style={{ background: 'var(--brand)' }}>
                  {subscription!.plan.toUpperCase()}
                </span>
                <span className="text-xs font-semibold text-green-400 bg-green-400/10 px-2.5 py-1 rounded-full">● Active</span>
              </div>
              <p className="font-bold" style={{ color: 'var(--text-primary)' }}>Premium Plan</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Valid till <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {new Date(subscription!.valid_till).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl p-5 relative overflow-hidden"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--brand-border)', boxShadow: 'var(--shadow-card)' }}>
            <div className="absolute top-[-20px] right-[-20px] w-32 h-32 bg-yellow-400 opacity-5 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 text-xs font-bold rounded-full"
                  style={{ background: 'var(--brand-soft)', color: 'var(--brand)', border: '1px solid var(--brand-border)' }}>
                  FREE PLAN
                </span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>$2.99 / month</span>
              </div>
              <div>
                <p className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>Upgrade to Premium</p>
                <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>Unlock powerful tools to save more.</p>
              </div>
              <motion.ul className="flex flex-col gap-2" initial="hidden" animate="visible" variants={listVariants}>
                {features.map((f) => (
                  <motion.li key={f} className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-secondary)' }} variants={itemVariants}>
                    <span className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ background: 'var(--brand)' }}>
                      <svg className="w-2.5 h-2.5 text-black" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    {f}
                  </motion.li>
                ))}
              </motion.ul>
              <motion.button whileTap={{ scale: 0.97 }} whileHover={{ scale: 1.02 }}
                className="w-full py-3 font-bold rounded-xl transition-all duration-200"
                style={{ background: 'var(--brand)', color: '#000', boxShadow: 'var(--shadow-accent)' }}>
                Upgrade Now
              </motion.button>
            </div>
          </div>
        )}

        {/* ── Saved Places ── */}
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
          <p className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>❤️ Saved Places</p>
          {savedPlaces.length > 0 ? (
            <div className="flex flex-col gap-2">
              {savedPlaces.map((place) => (
                <div key={place.id} className="rounded-2xl px-4 py-3.5 flex items-center justify-between transition-all duration-200"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{place.item_name}</p>
                    <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>{place.place_name}</p>
                  </div>
                  <span className="text-sm font-bold ml-3 flex-shrink-0" style={{ color: 'var(--brand)' }}>₹{place.price}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No saved places yet. Tap ❤️ on a food card to save.</p>
          )}
        </div>

        {/* ── Logout ── */}
        <motion.button whileTap={{ scale: 0.97 }} onClick={handleSignOut}
          className="w-full py-3.5 font-semibold rounded-2xl transition-all duration-200"
          style={{ background: 'transparent', border: '1px solid rgba(239,68,68,0.3)', color: 'rgb(248,113,113)' }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(239,68,68,0.06)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
          Logout
        </motion.button>

      </motion.div>
      <BottomNav />
    </main>
  )
}
