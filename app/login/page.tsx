'use client'

import { useState } from 'react'
import { Trophy } from 'lucide-react'
import { googleSignIn } from '@/app/components/AuthProvider'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSignIn() {
    setLoading(true)
    setError('')
    try {
      await googleSignIn()
      // AuthProvider redirect handles navigation
    } catch (e: unknown) {
      const code = (e as { code?: string }).code
      if (code === 'auth/popup-closed-by-user') {
        setError('')
      } else if (code === 'auth/unauthorized-domain') {
        setError('Táto doména nie je povolená v nastaveniach Firebase.')
      } else {
        setError('Prihlásenie zlyhalo. Skús to znova.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3 mb-10">
          <div className="p-4 bg-amber-500/10 rounded-2xl border border-amber-500/20">
            <Trophy className="w-8 h-8 text-amber-400" />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-bold text-zinc-50">Športové výkony</h1>
            <p className="text-sm text-zinc-500 mt-1">Sledovanie a ciele</p>
          </div>
        </div>

        {/* Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 flex flex-col gap-6">
          <div className="text-center">
            <h2 className="text-base font-semibold text-zinc-100">Prihlásiť sa</h2>
            <p className="text-sm text-zinc-500 mt-1">Prístup len pre oprávnené účty</p>
          </div>

          <button
            onClick={handleSignIn}
            disabled={loading}
            className="flex items-center justify-center gap-3 w-full py-3 px-4 rounded-xl bg-white hover:bg-zinc-100 disabled:bg-zinc-700 disabled:text-zinc-500 text-zinc-900 text-sm font-semibold transition-colors"
          >
            {loading && (
              <span className="w-4 h-4 border-2 border-zinc-400 border-t-zinc-700 rounded-full animate-spin" />
            )}
            {loading ? 'Prihlasujem…' : 'Pokračovať cez Google'}
          </button>

          {error && (
            <p className="text-red-400 text-xs text-center">{error}</p>
          )}
        </div>

        <p className="text-center text-xs text-zinc-700 mt-6">
          Prístup majú len oprávnené Google účty
        </p>
      </div>
    </div>
  )
}
