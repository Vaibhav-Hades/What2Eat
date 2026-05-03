'use client'

export default function OfflinePage() {
  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center px-6 text-center gap-5"
      style={{ background: 'var(--bg-primary)' }}
    >
      <span className="text-6xl">📡</span>

      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
          You&apos;re offline
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Check your internet connection
        </p>
      </div>

      <button
        onClick={() => window.location.reload()}
        className="px-6 py-2.5 rounded-full text-sm font-bold"
        style={{ background: 'var(--brand)', color: '#000' }}
      >
        Retry
      </button>
    </main>
  )
}
