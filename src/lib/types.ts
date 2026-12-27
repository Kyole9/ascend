export type ModuleId = 'stoic' | 'physical' | 'sexual' | 'alcohol' | 'wealth' | 'creative' | 'spirit'
export type Period = 'day' | 'week' | 'month'
export type AutoKind = 'workout' | 'meditation' | 'stoic' | 'gratitude' | 'prayer' | 'bible' | 'creative' | 'learning' | 'money' | 'sleep' | 'water' | 'pledge' | 'morning' | 'evening'

export interface Habit {
  id: string; name: string; module: ModuleId | 'core'; period: Period
  /** day: times per day. week / month: days per period. */
  target: number
  weight: number; reminder?: string; auto?: AutoKind; created: string; archived?: string
}
/** A user record in a named collection (workouts, cravings, transactions …). */
export interface Rec { id: string; ts: number; date: string; [k: string]: any }

export interface Assessment {
  daysPerWeek: number; drinks: number; morning: 'never' | 'sometimes' | 'often'
  withdrawal: string[]; seizures: boolean; detox: boolean; now: string[]; date: string
}
export type Risk = 'low' | 'moderate' | 'high' | 'urgent'
export interface Task { id: string; text: string; module: ModuleId | 'core'; route: string; done?: boolean }
export interface Morning { mood: number; energy: number; intention: string; obstacle: string; ts: number }
export interface Evening { mood: number; well: string; improve: string; gratitude: string; ts: number }
/** Optional Claude coach. The key never leaves this document except in requests to Anthropic, and is left out of backups. */
export interface Ai {
  on: boolean; key: string; model: 'claude-opus-5-6' | 'claude-sonnet-5-6' | 'claude-haiku-5-5'
  share: { records: boolean; journal: boolean; money: boolean; alcohol: boolean; sexual: boolean }
}
export type AlcoholGoal = 'quit' | 'maintain' | 'reduce'

export interface State {
  v: 1; onboarded: boolean; created: string
  profile: {
    name: string; age: number; fitness: string; minutes: number; units: 'metric' | 'imperial'; currency: string
    faith: 'christian' | 'other' | 'secular'; priorities: ModuleId[]; modules: ModuleId[]; career: string; money: string; purpose: string; values: string[]
  }
  alcohol: {
    goal: AlcoholGoal; status: 'preparing' | 'active'; lastDrink: string; start: string; reasons: string[]; assessment: Assessment | null
    baseline: { daysPerWeek: number; drinks: number; cost: number }; afTarget: number
    plan: Record<'signs' | 'situations' | 'strategies' | 'people' | 'ifthen' | 'emergency', string>; pledges: Record<string, true>
  }
  sexual: {
    retention: boolean; porn: boolean; mast: boolean; retentionStart: string; pornStart: string; retentionTarget: number; pornTarget: number; mastLimit: number; intention: string
  }
  habits: Habit[]; logs: Record<string, Record<string, number>>
  checkins: Record<string, { morning?: Morning; evening?: Evening }>
  missions: Record<string, { focus: string; items: Task[] }>
  programme: { start: string; days: Task[][] } | null
  nutrition: Record<string, { water: number; protein: number; kcal: number }>
  targets: { water: number; protein: number; kcal: number; sleep: number }
  sleep: Record<string, { hours: number; quality: number; soreness: number; rhr?: number }>
  templates: { id: string; name: string; exercises: { name: string; sets: number; reps: number; kg: number }[] }[]
  active: { template: string; name: string; started: number; exercises: { name: string; target: number; sets: { kg: number; reps: number; done: boolean }[] }[] } | null
  records: Record<string, Rec[]>
  ai: Ai
  settings: {
    discreet: boolean; notify: boolean; morning: string; evening: string; lockMinutes: number
    missionWeight: number; checkinWeight: number; spiritTabs: string[]
  }
}
