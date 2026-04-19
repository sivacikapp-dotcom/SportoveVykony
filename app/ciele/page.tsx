'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, User, ChevronRight } from 'lucide-react'
import { DISCIPLINES, ATHLETE_LABELS, type Athlete } from '@/lib/disciplines'
import { useAuth } from '@/app/components/AuthProvider'

export default function CielePage() {
  const { admin } = useAuth()
  const router = useRouter()
  const [athlete, setAthlete] = useState<Athlete>('samkosko')

  useEffect(() => { if (!admin) router.replace('/') }, [admin, router])
  if (!admin) return null

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-600 text-zinc-400 hover:text-zinc-100 transition-colors"
              aria-label="Späť na dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-base font-bold text-zinc-100 leading-tight">Ciele</h1>
              <p className="text-xs text-zinc-500 hidden sm:block">Vyber disciplínu na nastavenie cieľov</p>
            </div>
          </div>
          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl p-1 gap-1">
            {(['samkosko', 'sivacik'] as Athlete[]).map(a => (
              <button
                key={a}
                onClick={() => setAthlete(a)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  athlete === a ? 'bg-blue-600 text-white shadow-md' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                {ATHLETE_LABELS[a]}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-zinc-50">{ATHLETE_LABELS[athlete]}</h2>
          <p className="text-zinc-500 text-sm mt-0.5">Klikni na disciplínu pre nastavenie mesačných cieľov</p>
        </div>

        <div className="flex flex-col gap-2">
          {DISCIPLINES.map(d => {
            const Icon = d.icon
            return (
              <Link
                key={d.id}
                href={`/ciele/${d.id}?athlete=${athlete}`}
                className="flex items-center gap-4 px-5 py-4 bg-zinc-900 border border-zinc-800 rounded-2xl hover:border-zinc-600 hover:bg-zinc-800/50 transition-colors group"
              >
                <div className="p-2 bg-blue-500/10 rounded-xl shrink-0">
                  <Icon className="w-4 h-4 text-blue-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-semibold text-zinc-100">{d.name}</span>
                  <span className="text-xs text-zinc-500 ml-2">({d.unit})</span>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-300 transition-colors shrink-0" />
              </Link>
            )
          })}
        </div>
      </main>
    </div>
  )
}
