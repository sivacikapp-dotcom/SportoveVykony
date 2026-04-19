'use client'

import { use, useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { getFirestore, doc, getDoc, updateDoc, setDoc } from 'firebase/firestore'
import { ArrowLeft, User, Save, CheckCircle2, Calendar, Trophy } from 'lucide-react'
import app from '@/lib/firebase'
import {
  DISCIPLINES, DEFAULT_GOALS, ATHLETE_LABELS, MONTHS, CURRENT_MONTH,
  type Athlete, type GoalMap,
} from '@/lib/disciplines'
import { useAuth } from '@/app/components/AuthProvider'

const db = getFirestore(app)

type MonthForm = Record<string, string>

export default function DisciplineGoalsPage({
  params,
}: {
  params: Promise<{ disciplineId: string }>
}) {
  const { disciplineId } = use(params)
  const { admin } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialAthlete = (searchParams.get('athlete') ?? 'samkosko') as Athlete

  const discipline = DISCIPLINES.find(d => d.id === disciplineId)

  useEffect(() => { if (!admin) router.replace('/') }, [admin, router])

  const [athlete, setAthlete] = useState<Athlete>(initialAthlete)
  const [march2027, setMarch2027] = useState('')
  const [monthForm, setMonthForm] = useState<MonthForm>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const load = useCallback(async (a: Athlete) => {
    setLoading(true)
    setSaved(false)
    try {
      const snap = await getDoc(doc(db, 'goals', a))
      const data = snap.exists() ? (snap.data() as GoalMap) : {}
      const entry = data[disciplineId]
      setMarch2027(entry?.march2027 != null ? String(entry.march2027) : String(DEFAULT_GOALS[a][disciplineId]?.march2027 ?? ''))
      const months = entry?.months ?? {}
      const form: MonthForm = {}
      for (const m of MONTHS) {
        form[m.key] = months[m.key] != null ? String(months[m.key]) : ''
      }
      setMonthForm(form)
    } catch {
      setMarch2027(String(DEFAULT_GOALS[a][disciplineId]?.march2027 ?? ''))
      const empty: MonthForm = {}
      for (const m of MONTHS) empty[m.key] = ''
      setMonthForm(empty)
    } finally {
      setLoading(false)
    }
  }, [disciplineId])

  useEffect(() => { load(athlete) }, [athlete, load])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const months: Record<string, number> = {}
      for (const m of MONTHS) {
        const val = parseFloat(monthForm[m.key])
        if (!isNaN(val)) months[m.key] = val
      }
      const march2027Val = parseFloat(march2027) || 0
      const ref = doc(db, 'goals', athlete)
      try {
        await updateDoc(ref, {
          [`${disciplineId}.march2027`]: march2027Val,
          [`${disciplineId}.months`]: months,
        })
      } catch {
        const base: GoalMap = structuredClone(DEFAULT_GOALS[athlete])
        base[disciplineId] = { march2027: march2027Val, months }
        await setDoc(ref, base)
      }
      setSaved(true)
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  if (!admin) return null

  if (!discipline) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-400">
        Disciplína nenájdená.{' '}
        <Link href="/ciele" className="underline ml-1 text-blue-400">Späť</Link>
      </div>
    )
  }

  const Icon = discipline.icon

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/ciele"
              className="shrink-0 p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-600 text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="shrink-0 p-1.5 bg-blue-500/10 rounded-lg">
                <Icon className="w-4 h-4 text-blue-400" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-bold text-zinc-100 leading-tight truncate">{discipline.name}</h1>
                <p className="text-xs text-zinc-500">{discipline.unit}{discipline.lowerIsBetter ? ' · nižšie = lepšie' : ''}</p>
              </div>
            </div>
          </div>
          <div className="shrink-0 flex items-center bg-zinc-900 border border-zinc-800 rounded-xl p-1 gap-1">
            {(['samkosko', 'sivacik'] as Athlete[]).map(a => (
              <button
                key={a}
                onClick={() => setAthlete(a)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  athlete === a ? 'bg-blue-600 text-white shadow-md' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{ATHLETE_LABELS[a]}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-zinc-50">{ATHLETE_LABELS[athlete]}</h2>
          <p className="text-zinc-500 text-sm mt-0.5">Nastav cieľ na marec 2027 a mesačné ciele</p>
        </div>

        {loading ? (
          <div className="flex flex-col gap-2">
            <div className="h-16 rounded-2xl bg-zinc-900 border border-zinc-800 animate-pulse mb-4" />
            {MONTHS.map(m => (
              <div key={m.key} className="h-14 rounded-2xl bg-zinc-900 border border-zinc-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <form onSubmit={handleSave} className="flex flex-col gap-2">
            {/* March 2027 goal — prominent card */}
            <div className="flex items-center gap-4 px-5 py-4 mb-2 bg-amber-950/30 border border-amber-700/40 rounded-2xl">
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-200">Cieľ na marec 2027</p>
                <p className="text-xs text-amber-700/80">Dlhodobý cieľ pre túto disciplínu</p>
              </div>
              <div className="flex items-center gap-2 bg-zinc-800 border border-amber-700/40 rounded-xl px-3 py-2 focus-within:border-amber-500 transition-colors">
                <input
                  type="number"
                  step="any"
                  value={march2027}
                  onChange={e => { setMarch2027(e.target.value); setSaved(false) }}
                  placeholder="0"
                  className="w-24 bg-transparent text-sm text-zinc-100 focus:outline-none placeholder:text-zinc-600 text-right"
                />
                <span className="text-xs text-zinc-500 shrink-0">{discipline.unit}</span>
              </div>
            </div>

            {/* Divider */}
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider px-1 mb-1 mt-2">
              Mesačné ciele
            </p>

            {/* Monthly rows */}
            {MONTHS.map(m => {
              const isCurrent = m.key === CURRENT_MONTH
              const isMarch2027 = m.key === '2027-03'
              return (
                <div
                  key={m.key}
                  className={`flex items-center gap-4 px-5 py-3 rounded-2xl border transition-colors ${
                    isCurrent
                      ? 'bg-blue-950/40 border-blue-700/50 ring-1 ring-blue-700/30'
                      : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Calendar className={`w-3.5 h-3.5 shrink-0 ${isMarch2027 ? 'text-amber-400' : isCurrent ? 'text-blue-400' : 'text-zinc-500'}`} />
                    <span className={`text-sm font-medium truncate ${isCurrent ? 'text-blue-200' : 'text-zinc-300'}`}>
                      {m.label}
                    </span>
                    {isCurrent && (
                      <span className="shrink-0 text-xs font-semibold text-blue-400 bg-blue-500/15 px-2 py-0.5 rounded-full">
                        aktuálny
                      </span>
                    )}
                  </div>
                  <div className={`flex items-center gap-2 bg-zinc-800 border rounded-xl px-3 py-2 transition-colors ${
                    isCurrent ? 'border-blue-600/50 focus-within:border-blue-500' : 'border-zinc-700 focus-within:border-blue-500'
                  }`}>
                    <input
                      type="number"
                      step="any"
                      value={monthForm[m.key] ?? ''}
                      onChange={e => { setSaved(false); setMonthForm(prev => ({ ...prev, [m.key]: e.target.value })) }}
                      placeholder="—"
                      className="w-24 bg-transparent text-sm text-zinc-100 focus:outline-none placeholder:text-zinc-600 text-right"
                    />
                    <span className="text-xs text-zinc-500 shrink-0">{discipline.unit}</span>
                  </div>
                </div>
              )
            })}

            {/* Save */}
            <div className="sticky bottom-4 mt-4">
              <button
                type="submit"
                disabled={saving}
                className={`w-full flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold transition-all shadow-lg ${
                  saved
                    ? 'bg-green-600 text-white'
                    : 'bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white'
                }`}
              >
                {saving ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : saved ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {saving ? 'Ukladám…' : saved ? 'Uložené!' : 'Uložiť ciele'}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  )
}
