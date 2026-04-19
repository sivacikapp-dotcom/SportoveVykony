'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { getFirestore, collection, addDoc, query, where, getDocs, getDoc, doc, Timestamp } from 'firebase/firestore'
import {
  Plus, X, Trophy, Calendar, User, CheckCircle2, Settings, LogOut,
} from 'lucide-react'
import app from '@/lib/firebase'
import {
  DISCIPLINES, DEFAULT_GOALS, ATHLETE_LABELS, CURRENT_MONTH,
  type Athlete, type Discipline, type GoalMap,
} from '@/lib/disciplines'
import { useAuth } from '@/app/components/AuthProvider'

interface Performance {
  id: string
  athlete: Athlete
  discipline: string
  value: number
  date: Date
}

const db = getFirestore(app)

async function loadGoals(athlete: Athlete): Promise<GoalMap> {
  try {
    const snap = await getDoc(doc(db, 'goals', athlete))
    if (snap.exists()) return snap.data() as GoalMap
  } catch { /* fall through */ }
  return DEFAULT_GOALS[athlete]
}

function getBest(performances: Performance[], discipline: Discipline): number | null {
  const vals = performances.filter(p => p.discipline === discipline.id).map(p => p.value)
  if (!vals.length) return null
  return discipline.lowerIsBetter ? Math.min(...vals) : Math.max(...vals)
}

function calcProgress(best: number | null, goal: number, lowerIsBetter: boolean): number {
  if (best === null) return 0
  if (lowerIsBetter) {
    if (best <= goal) return 100
    const start = goal * 1.6
    return Math.max(0, Math.round(((start - best) / (start - goal)) * 100))
  }
  if (best >= goal) return 100
  return Math.max(0, Math.round((best / goal) * 100))
}

function isAchieved(best: number | null, goal: number, lowerIsBetter: boolean): boolean {
  if (best === null) return false
  return lowerIsBetter ? best <= goal : best >= goal
}

// ─── Goal row ─────────────────────────────────────────────────────────────────

interface GoalRowProps {
  label: string
  icon: React.ReactNode
  goal: number | null
  unit: string
  pct: number
  achieved: boolean
  barColor: string
  valueColor: string
}

function GoalRow({ label, icon, goal, unit, pct, achieved, barColor, valueColor }: GoalRowProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1 text-zinc-500">{icon}{label}</span>
        <span className={`flex items-center gap-1 font-semibold ${goal === null ? 'text-zinc-600' : valueColor}`}>
          {achieved && <CheckCircle2 className="w-3 h-3" />}
          {goal !== null ? `${goal} ${unit}` : 'Nenastavený'}
        </span>
      </div>
      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
      {goal !== null && <div className="text-right text-xs text-zinc-600">{pct} %</div>}
    </div>
  )
}

// ─── Discipline card ───────────────────────────────────────────────────────────

interface CardProps {
  discipline: Discipline
  performances: Performance[]
  goals: GoalMap
  onAdd: (id: string) => void
}

function DisciplineCard({ discipline, performances, goals, onAdd }: CardProps) {
  const Icon = discipline.icon
  const best = getBest(performances, discipline)
  const g = goals[discipline.id] ?? { march2027: 0, months: {} }
  const monthlyGoal = g.months?.[CURRENT_MONTH] ?? null
  const mPct = monthlyGoal !== null ? calcProgress(best, monthlyGoal, discipline.lowerIsBetter) : 0
  const yPct = calcProgress(best, g.march2027, discipline.lowerIsBetter)
  const mDone = monthlyGoal !== null && isAchieved(best, monthlyGoal, discipline.lowerIsBetter)
  const yDone = isAchieved(best, g.march2027, discipline.lowerIsBetter)

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col gap-4 hover:border-zinc-700 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0 p-2 bg-blue-500/10 rounded-xl">
            <Icon className="w-5 h-5 text-blue-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-zinc-100 leading-tight truncate">{discipline.name}</h3>
            <span className="text-xs text-zinc-500">{discipline.unit}</span>
          </div>
        </div>
        <button
          onClick={() => onAdd(discipline.id)}
          aria-label={`Pridať výkon – ${discipline.name}`}
          className="shrink-0 p-1.5 rounded-lg bg-zinc-800 hover:bg-blue-600 text-zinc-400 hover:text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center py-1">
        {best !== null ? (
          <>
            <span className="text-4xl font-bold tracking-tight text-zinc-50">{best}</span>
            <span className="text-xs text-zinc-500 mt-1">{discipline.unit} · najlepší výkon</span>
          </>
        ) : (
          <span className="text-sm text-zinc-600 italic">Zatiaľ žiadny výkon</span>
        )}
      </div>

      <div className="flex flex-col gap-3 pt-1 border-t border-zinc-800">
        <GoalRow
          label="Tento mesiac"
          icon={<Calendar className="w-3 h-3" />}
          goal={monthlyGoal}
          unit={discipline.unit}
          pct={mPct}
          achieved={mDone}
          barColor={mDone ? 'bg-green-500' : 'bg-blue-500'}
          valueColor={mDone ? 'text-green-400' : 'text-zinc-300'}
        />
        <GoalRow
          label="Marec 2027"
          icon={<Trophy className="w-3 h-3" />}
          goal={g.march2027}
          unit={discipline.unit}
          pct={yPct}
          achieved={yDone}
          barColor={yDone ? 'bg-amber-500' : 'bg-violet-500'}
          valueColor={yDone ? 'text-amber-400' : 'text-zinc-300'}
        />
      </div>
    </div>
  )
}

// ─── Main page ─────────────────────────────────────────────────────────────────

export default function Home() {
  const { admin, signOut } = useAuth()
  const [athlete, setAthlete] = useState<Athlete>('samkosko')
  const [performances, setPerformances] = useState<Performance[]>([])
  const [goals, setGoals] = useState<GoalMap>(DEFAULT_GOALS.samkosko)
  const [loading, setLoading] = useState(true)

  const [showForm, setShowForm] = useState(false)
  const [formDiscipline, setFormDiscipline] = useState(DISCIPLINES[0].id)
  const [formValue, setFormValue] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const reload = useCallback(async (a: Athlete) => {
    setLoading(true)
    try {
      const [goalsData, perfSnap] = await Promise.all([
        loadGoals(a),
        getDocs(query(collection(db, 'performances'), where('athlete', '==', a))),
      ])
      setGoals(goalsData)
      setPerformances(perfSnap.docs.map(d => {
        const data = d.data()
        return {
          id: d.id,
          athlete: data.athlete,
          discipline: data.discipline,
          value: data.value,
          date: data.date?.toDate?.() ?? new Date(),
        }
      }))
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { reload(athlete) }, [athlete, reload])

  function openForm(disciplineId: string) {
    setFormDiscipline(disciplineId)
    setFormValue('')
    setFormError('')
    setShowForm(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const val = parseFloat(formValue)
    if (isNaN(val) || !formValue.trim()) { setFormError('Zadaj platné číslo'); return }
    setSubmitting(true)
    try {
      await addDoc(collection(db, 'performances'), {
        athlete,
        discipline: formDiscipline,
        value: val,
        date: Timestamp.now(),
      })
      await reload(athlete)
      setShowForm(false)
    } catch (e) {
      setFormError('Chyba pri ukladaní. Skús znova.')
      console.error(e)
    } finally {
      setSubmitting(false)
    }
  }

  const selectedDiscipline = DISCIPLINES.find(d => d.id === formDiscipline)!

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-400" />
            <span className="text-base font-bold text-zinc-100 hidden sm:block">Športové výkony</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Athlete toggle */}
            <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl p-1 gap-1">
              {(['samkosko', 'sivacik'] as Athlete[]).map(a => (
                <button
                  key={a}
                  onClick={() => { setAthlete(a); setShowForm(false) }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    athlete === a ? 'bg-blue-600 text-white shadow-md' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  {ATHLETE_LABELS[a]}
                </button>
              ))}
            </div>

            {/* Goals link — admin only */}
            {admin && (
              <Link
                href="/ciele"
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-600 text-zinc-400 hover:text-zinc-100 transition-colors"
                aria-label="Nastaviť ciele"
              >
                <Settings className="w-4 h-4" />
              </Link>
            )}

            {/* Logout */}
            <button
              onClick={signOut}
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-red-800 text-zinc-400 hover:text-red-400 transition-colors"
              aria-label="Odhlásiť sa"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-zinc-50">{ATHLETE_LABELS[athlete]}</h2>
          <p className="text-zinc-500 text-sm mt-1">Prehľad výkonov a cieľov</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {DISCIPLINES.map(d => (
              <div key={d.id} className="h-64 rounded-2xl bg-zinc-900 border border-zinc-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {DISCIPLINES.map(d => (
              <DisciplineCard
                key={`${athlete}-${d.id}`}
                discipline={d}
                performances={performances}
                goals={goals}
                onAdd={openForm}
              />
            ))}
          </div>
        )}
      </main>

      {/* Add performance modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={e => { if (e.target === e.currentTarget) setShowForm(false) }}
        >
          <div className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
              <div>
                <p className="font-semibold text-zinc-100">Pridať výkon</p>
                <p className="text-xs text-zinc-500 mt-0.5">{ATHLETE_LABELS[athlete]}</p>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-zinc-400">Disciplína</label>
                <select
                  value={formDiscipline}
                  onChange={e => setFormDiscipline(e.target.value)}
                  className="bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500 transition-colors"
                >
                  {DISCIPLINES.map(d => (
                    <option key={d.id} value={d.id}>{d.name} ({d.unit})</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-zinc-400">
                  Hodnota <span className="text-zinc-600">({selectedDiscipline.unit})</span>
                </label>
                <input
                  type="number"
                  step="any"
                  autoFocus
                  value={formValue}
                  onChange={e => { setFormValue(e.target.value); setFormError('') }}
                  placeholder={`napr. ${goals[formDiscipline]?.months?.[CURRENT_MONTH] ?? goals[formDiscipline]?.march2027 ?? ''}`}
                  className="bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500 transition-colors placeholder:text-zinc-600"
                />
                {formError && <span className="text-red-400 text-xs">{formError}</span>}
              </div>
              <button
                type="submit"
                disabled={submitting || !formValue.trim()}
                className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white"
              >
                {submitting
                  ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <Plus className="w-4 h-4" />
                }
                {submitting ? 'Ukladám…' : 'Uložiť výkon'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
