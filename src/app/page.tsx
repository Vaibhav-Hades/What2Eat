'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { supabase } from '@/lib/supabaseClient'

export default function AuthPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')
  const [signingIn, setSigningIn] = useState(false)

  useEffect(() => {
    let redirected = false

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (redirected) return
      if (session?.user) {
        redirected = true
        // Strip the OAuth hash fragment (#access_token=...) before navigating
        // so Next.js router doesn't treat /# as the current route
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname)
        }
        router.replace('/home')
      } else {
        setLoading(false)
      }
    })

    // Fallback: unblock UI if Supabase never fires (missing env vars, network error)
    const fallback = setTimeout(() => {
      if (!redirected) setLoading(false)
    }, 3000)

    return () => {
      listener.subscription.unsubscribe()
      clearTimeout(fallback)
    }
  }, [router])

  const handleGoogleLogin = async () => {
    setAuthError('')
    setSigningIn(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`,
        queryParams: { prompt: 'select_account' },
      },
    })
    if (error) {
      setAuthError(error.message)
      setSigningIn(false)
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center">
        <svg className="w-8 h-8 animate-spin" style={{ color: 'var(--brand)' }} fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[var(--bg-primary)] flex flex-col items-center justify-center px-6">
      <motion.div
        className="flex flex-col items-center gap-8 w-full max-w-sm"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        {/* Logo mark */}
        <div className="flex flex-col items-center gap-4">
          <img
            src="/logo.png"
            alt="What2Eat"
            className="w-24 h-24 rounded-2xl object-contain shadow-[0_0_30px_rgba(250,204,21,0.2)]"
          />
          <div className="text-center">
            <h1 className="text-4xl font-bold text-[var(--text-primary)] tracking-tight">What2Eat</h1>
            <p className="text-[var(--text-secondary)] mt-2 text-base">Decide fast. Spend less.</p>
          </div>
        </div>

        {/* Auth card */}
        <div className="w-full bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-3xl p-6 flex flex-col gap-4 shadow-[var(--shadow-card)]">

          {/* Google button */}
          <motion.button
            onClick={handleGoogleLogin}
            disabled={signingIn}
            whileHover={!signingIn ? { scale: 1.02 } : {}}
            whileTap={!signingIn ? { scale: 0.97 } : {}}
            className="w-full py-4 font-semibold rounded-2xl transition-all duration-200 flex items-center justify-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: 'var(--brand)', color: '#000', boxShadow: 'var(--shadow-accent)' }}
          >
            {signingIn ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Connecting...
              </>
            ) : (
              <>
                <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
              </>
            )}
          </motion.button>

          {authError && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-950/40 border border-red-500/30 rounded-xl px-4 py-3"
            >
              <p className="text-red-400 text-xs font-medium text-center">{authError}</p>
            </motion.div>
          )}

          <p className="text-center text-xs text-[var(--text-muted)]">
            By continuing, you agree to our{' '}
            <span className="cursor-pointer hover:opacity-80 transition-colors" style={{ color: 'var(--brand)' }}>Terms of Service</span>
          </p>
        </div>

        {/* Feature hints */}
        <div className="flex gap-6 text-center">
          {['Smart picks', 'Real-time distance', 'Spend tracker'].map((f) => (
            <div key={f} className="flex flex-col items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--brand)' }} />
              <span className="text-[var(--text-muted)] text-[11px]">{f}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </main>
  )
}
