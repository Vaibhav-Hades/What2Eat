'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from 'next-themes'
import BottomNav from '@/components/BottomNav'

type Role = 'bot' | 'user'
type Message = { id: number; role: Role; text: string }
type Option = { label: string; next: string; value?: string; action?: 'search'; mood?: string; foodType?: string }
type Step = { message: string; options: Option[] }
type Answers = { mood: string; foodType: string; budget: string }

const TREE: Record<string, Step> = {
  start: {
    message: "Hey 👋 What are you in the mood for today?",
    options: [
      { label: '🍟 Quick snack',     next: 'type', mood: 'snack'  },
      { label: '🍱 Full meal',        next: 'type', mood: 'meal'   },
      { label: '😋 Something tasty', next: 'type', mood: 'tasty'  },
    ],
  },
  type: {
    message: "Got it! Veg or non-veg?",
    options: [
      { label: '🥦 Veg',     next: 'budget', foodType: 'veg'     },
      { label: '🍗 Non-veg', next: 'budget', foodType: 'non-veg' },
    ],
  },
  budget: {
    message: "What's your budget?",
    options: [
      { label: '₹100', next: 'confirm', value: '100' },
      { label: '₹200', next: 'confirm', value: '200' },
      { label: '₹300', next: 'confirm', value: '300' },
    ],
  },
  confirm: {
    message: "Perfect! Ready to find food near you? 📍",
    options: [
      { label: "Let's go 🍜",    next: 'done',   action: 'search' },
      { label: '← Change budget', next: 'budget' },
    ],
  },
  done: {
    message: "Finding the best picks near you... 🔍",
    options: [],
  },
}

let idSeq = 0
const mkMsg = (role: Role, text: string): Message => ({ id: idSeq++, role, text })

export default function ChatPage() {
  const router = useRouter()
  const [messages, setMessages] = useState<Message[]>([])
  const [step, setStep] = useState<string>('start')
  const [options, setOptions] = useState<Option[]>([])
  const [answers, setAnswers] = useState<Answers>({ mood: '', foodType: '', budget: '100' })
  const [typing, setTyping] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'
  const bottomRef = useRef<HTMLDivElement>(null)

  const getAutoReply = (text: string): string => {
    const t = text.toLowerCase()
    if (t.includes('veg') && !t.includes('non'))  return "Great choice! 🥦 Try filtering by Veg on the results page. Want me to find something now?"
    if (t.includes('non-veg') || t.includes('chicken') || t.includes('meat')) return "Yum! 🍗 Non-veg it is. What's your budget?"
    if (t.includes('cheap') || t.includes('budget') || t.includes('less'))    return "Budget-friendly picks coming right up! 💰 Try ₹100 or ₹150 on the home screen."
    if (t.includes('spicy'))   return "🌶️ Love the heat! Look for items tagged 'spicy' in your results."
    if (t.includes('sweet') || t.includes('dessert')) return "🍮 Sweet tooth? Try searching with a ₹50–₹100 budget for snacks!"
    if (t.includes('fast') || t.includes('quick') || t.includes('snack'))     return "⚡ Quick snack mode! Set a small budget and hit Find Food."
    if (t.includes('hello') || t.includes('hi') || t.includes('hey'))         return "Hey there! 👋 I'm your food assistant. Ask me anything about what to eat!"
    if (t.includes('help'))    return "I can help you find food nearby! Tell me your mood, budget, or food type. 🍽️"
    return "Hmm, let me think... 🤔 Try using the quick buttons above, or head to the home page to search by budget!"
  }

  const handleSend = () => {
    const text = inputValue.trim()
    if (!text || typing) return
    setMessages((prev) => [...prev, mkMsg('user', text)])
    setInputValue('')
    setOptions([])
    setTyping(true)
    setTimeout(() => {
      setMessages((prev) => [...prev, mkMsg('bot', getAutoReply(text))])
      setTyping(false)
    }, 700)
  }

  const pushBot = (text: string, nextStep: string) => {
    setTyping(true)
    setOptions([])
    setTimeout(() => {
      setMessages((prev) => [...prev, mkMsg('bot', text)])
      setOptions(TREE[nextStep]?.options ?? [])
      setStep(nextStep)
      setTyping(false)
    }, 600)
  }

  useEffect(() => { pushBot(TREE.start.message, 'start') }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing])

  const handleOption = (opt: Option) => {
    const next = { ...answers }
    if (opt.mood)     next.mood     = opt.mood
    if (opt.foodType) next.foodType = opt.foodType
    if (opt.value)    next.budget   = opt.value
    setAnswers(next)
    setMessages((prev) => [...prev, mkMsg('user', opt.label)])
    setOptions([])

    if (opt.action === 'search') {
      sessionStorage.setItem('budget', next.budget)
      sessionStorage.setItem('mood', next.mood)
      sessionStorage.setItem('foodType', next.foodType)
      pushBot(TREE[opt.next].message, opt.next)
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          sessionStorage.setItem('userLat', String(pos.coords.latitude))
          sessionStorage.setItem('userLng', String(pos.coords.longitude))
          setTimeout(() => router.push('/results'), 900)
        },
        () => setTimeout(() => router.push('/results'), 900),
        { enableHighAccuracy: true, timeout: 8000 }
      )
      return
    }

    pushBot(TREE[opt.next].message, opt.next)
  }

  return (
    <main
      className="relative min-h-screen pb-36 flex flex-col"
      style={{ background: 'var(--bg-primary)' }}
    >
      {/* Watermark image — fixed, centered, softly faded */}
      <img
        src="/avatar/chef.png"
        aria-hidden
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '320px',
          opacity: isDark ? 0.06 : 0.08,
          pointerEvents: 'none',
          userSelect: 'none',
          zIndex: 0,
          filter: isDark ? 'grayscale(30%)' : 'grayscale(10%)',
        }}
      />

      {/* Header */}
      <div
        className="relative z-10 w-full max-w-[420px] mx-auto px-5 pt-12 pb-4 flex items-center gap-3 sticky top-0"
        style={{ background: 'var(--bg-primary)/90', backdropFilter: 'blur(8px)', borderBottom: '1px solid var(--border-subtle)' }}
      >
        <img src="/logo.png" alt="What2Eat" className="w-8 h-8 rounded-lg object-contain flex-shrink-0" />
        <div>
          <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>What2Eat Assistant</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Here to help you decide</p>
        </div>
      </div>

      {/* Messages */}
      <div className="relative z-10 flex-1 w-full max-w-[420px] mx-auto px-5 py-4">
        <div className="flex flex-col gap-3">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className="max-w-[75%] px-4 py-2.5 rounded-2xl text-sm font-medium"
                style={msg.role === 'bot'
                  ? { background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)', borderBottomLeftRadius: '6px' }
                  : { background: 'var(--brand)', color: '#000', borderBottomRightRadius: '6px' }
                }
              >
                {msg.text}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Typing indicator */}
        <AnimatePresence>
          {typing && (
            <motion.div
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="flex justify-start"
            >
              <div className="px-4 py-3 rounded-2xl flex items-center gap-1"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderBottomLeftRadius: '6px' }}>
                {[0, 1, 2].map((i) => (
                  <span key={i} className="w-1.5 h-1.5 rounded-full"
                    style={{
                      background: 'var(--text-muted)',
                      animation: `bounce 1s ease-in-out ${i * 0.15}s infinite`,
                    }} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bottomRef} />
        </div>
      </div>

      {/* Option chips */}
      <div className="relative z-10 w-full max-w-[420px] mx-auto px-5 pb-2">
        <AnimatePresence>
          {options.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="flex flex-wrap gap-2 pb-2"
            >
              {options.map((opt) => (
                <motion.button
                  key={opt.label}
                  onClick={() => handleOption(opt)}
                  whileTap={{ scale: 0.95 }}
                  className="px-4 py-2 rounded-full text-sm font-semibold transition-all duration-150"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--brand-border)', color: 'var(--text-primary)' }}
                >
                  {opt.label}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input bar */}
      <div
        className="fixed bottom-16 left-1/2 -translate-x-1/2 w-full max-w-[420px] px-4 py-3 z-20"
        style={{ background: 'var(--bg-primary)', borderTop: '1px solid var(--border-subtle)' }}
      >
        <div className="relative flex items-center">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask anything about food..."
            className="w-full pl-4 pr-12 py-3 rounded-full text-sm transition"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
              outline: 'none',
            }}
            onFocus={(e) => (e.target.style.borderColor = 'var(--brand)')}
            onBlur={(e)  => (e.target.style.borderColor = 'var(--border-subtle)')}
          />
          {/* Send button */}
          <motion.button
            onClick={handleSend}
            whileTap={{ scale: 0.92 }}
            disabled={!inputValue.trim() || typing}
            className="absolute right-2 w-9 h-9 rounded-full flex items-center justify-center transition-opacity"
            style={{
              background: 'var(--brand)',
              opacity: inputValue.trim() && !typing ? 1 : 0.35,
              cursor: inputValue.trim() && !typing ? 'pointer' : 'not-allowed',
            }}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="#000" strokeWidth={2.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </motion.button>
        </div>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
      `}</style>

      <BottomNav />
    </main>
  )
}
