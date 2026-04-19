import { Timer, Activity, Target, TrendingUp, ChevronsDown, Dumbbell, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type Athlete = 'samkosko' | 'sivacik'

export const ATHLETE_LABELS: Record<Athlete, string> = {
  samkosko: 'Samkoško',
  sivacik:  'Siváčik',
}

export interface Discipline {
  id: string
  name: string
  unit: string
  icon: LucideIcon
  lowerIsBetter: boolean
}

export type GoalEntry = {
  march2027: number
  months: Record<string, number>   // key: 'YYYY-MM'
}
export type GoalMap = Record<string, GoalEntry>

export const DISCIPLINES: Discipline[] = [
  { id: 'beh50m',   name: 'Beh 50m',              unit: 's',  icon: Timer,        lowerIsBetter: true  },
  { id: 'beh12min', name: '12 min beh',            unit: 'm',  icon: Activity,     lowerIsBetter: false },
  { id: 'medicin',  name: 'Hod medicinbalom 2kg',  unit: 'm',  icon: Target,       lowerIsBetter: false },
  { id: 'skok',     name: 'Skok z miesta',         unit: 'cm', icon: TrendingUp,   lowerIsBetter: false },
  { id: 'predklon', name: 'Predklon',              unit: 'cm', icon: ChevronsDown, lowerIsBetter: false },
  { id: 'zhyby',    name: 'Zhyby',                 unit: 'opakovania', icon: Dumbbell,     lowerIsBetter: false },
  { id: 'brusaky',  name: 'Brušáky 2 min',         unit: 'opakovania', icon: Zap,          lowerIsBetter: false },
]

export const MONTHS: { key: string; label: string }[] = [
  { key: '2026-04', label: 'Apríl 2026'     },
  { key: '2026-05', label: 'Máj 2026'       },
  { key: '2026-06', label: 'Jún 2026'       },
  { key: '2026-07', label: 'Júl 2026'       },
  { key: '2026-08', label: 'August 2026'    },
  { key: '2026-09', label: 'September 2026' },
  { key: '2026-10', label: 'Október 2026'   },
  { key: '2026-11', label: 'November 2026'  },
  { key: '2026-12', label: 'December 2026'  },
  { key: '2027-01', label: 'Január 2027'    },
  { key: '2027-02', label: 'Február 2027'   },
  { key: '2027-03', label: 'Marec 2027'     },
]

export const CURRENT_MONTH = new Date().toISOString().slice(0, 7)   // 'YYYY-MM'

export const DEFAULT_GOALS: Record<Athlete, GoalMap> = {
  samkosko: {
    beh50m:   { march2027: 7.0,  months: {} },
    beh12min: { march2027: 2600, months: {} },
    medicin:  { march2027: 650,  months: {} },
    skok:     { march2027: 220,  months: {} },
    predklon: { march2027: 20,   months: {} },
    zhyby:    { march2027: 15,   months: {} },
    brusaky:  { march2027: 70,   months: {} },
  },
  sivacik: {
    beh50m:   { march2027: 7.2,  months: {} },
    beh12min: { march2027: 2400, months: {} },
    medicin:  { march2027: 600,  months: {} },
    skok:     { march2027: 210,  months: {} },
    predklon: { march2027: 18,   months: {} },
    zhyby:    { march2027: 12,   months: {} },
    brusaky:  { march2027: 65,   months: {} },
  },
}
