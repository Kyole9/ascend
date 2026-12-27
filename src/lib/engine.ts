import type { Assessment, AutoKind, Habit, ModuleId, Rec, Risk, State, Task } from './types'
import { addDays, diff, monthDays, monthEnd, monthStart, range, today, weekday, weekStart, WDL } from './date'
import { recs } from './store'

const cache = <T>(make: (s: State) => T) => { const m = new WeakMap<State, T>(); return (s: State) => { let v = m.get(s); if (!v) m.set(s, (v = make(s))); return v } }

// ---------- automatic habit completion, derived from what was actually logged ----------
export const autoDates = cache((s): Record<AutoKind, Map<string, number>> => {
  const from = (...cs: string[]) => { const m = new Map<string, number>(); cs.forEach(c => recs(s, c).forEach(r => m.set(r.date, (m.get(r.date) ?? 0) + 1))); return m }
  const keys = <V,>(o: Record<string, V>, ok: (v: V) => boolean) => new Map(Object.entries(o).filter(([, v]) => ok(v)).map(([k]) => [k, 1] as [string, number]))
  const gratitude = from('gratitude')
  Object.entries(s.checkins).forEach(([d, c]) => { if (c.evening?.gratitude) gratitude.set(d, (gratitude.get(d) ?? 0) + 1) })
  return {
    workout: from('workouts', 'cardio'), meditation: from('meditation'), stoic: from('stoic', 'control', 'premeditatio'), gratitude,
    prayer: from('prayer'), bible: from('bible'), creative: from('output', 'writing'), learning: from('learning'), money: from('tx'),
    sleep: keys(s.sleep, v => v.hours >= s.targets.sleep), water: keys(s.nutrition, v => v.water >= s.targets.water), pledge: keys(s.alcohol.pledges, Boolean),
    morning: keys(s.checkins, c => !!c.morning), evening: keys(s.checkins, c => !!c.evening),
  }
})
export const isAuto = (s: State, h: Habit, d: string) => !!h.auto && (autoDates(s)[h.auto]?.get(d) ?? 0) > (s.logs[h.id]?.[d] ?? 0)
export const count = (s: State, h: Habit, d: string) => Math.max(s.logs[h.id]?.[d] ?? 0, h.auto ? autoDates(s)[h.auto]?.get(d) ?? 0 : 0)
export const doneOn = (s: State, h: Habit, d: string) => count(s, h, d) >= (h.period === 'day' ? h.target : 1)
export const activeOn = (h: Habit, d: string) => h.created <= d && (!h.archived || h.archived > d)
export const liveHabits = (s: State) => s.habits.filter(h => !h.archived)

const bounds = (h: Habit, d: string) => h.period === 'week' ? [weekStart(d), addDays(weekStart(d), 6)] : h.period === 'month' ? [monthStart(d), monthEnd(d)] : [d, d]
/** Progress inside the current period, up to and including day d. */
export const periodCount = (s: State, h: Habit, d: string) => h.period === 'day' ? count(s, h, d) : range(bounds(h, d)[0], d).filter(x => doneOn(s, h, x)).length
/** Is this habit something the day should be judged on? Weekly habits only become due when time is running out. */
export function due(s: State, h: Habit, d: string) {
  if (!activeOn(h, d)) return false
  if (h.period === 'day' || doneOn(s, h, d)) return true
  const [from, to] = bounds(h, d)
  // A habit begun mid-period owes only a fair share of that period.
  const len = h.period === 'week' ? 7 : monthDays(d)
  const span = diff(h.created > from ? h.created : from, to) + 1
  const target = Math.min(h.target, Math.max(1, Math.round(h.target * span / len)))
  const left = target - periodCount(s, h, d)
  return left > 0 && diff(d, to) + 1 <= left
}

// ---------- mission ----------
export const missionFor = (s: State, d: string): { focus: string; items: Task[] } => {
  if (s.missions[d]) return s.missions[d]
  const n = s.programme ? diff(s.programme.start, d) : -1
  return { focus: '', items: (n >= 0 ? s.programme!.days[n] : undefined) ?? [] }
}

// ---------- discipline score ----------
export interface Part { label: string; got: number; of: number }
const scores = cache(() => new Map<string, { score: number; parts: Part[] } | null>())
export function dayScore(s: State, d: string) {
  const m = scores(s)
  if (!m.has(d)) m.set(d, compute(s, d))
  return m.get(d)!
}
function compute(s: State, d: string) {
  if (d < s.created || d > today()) return null
  const parts: Part[] = []
  for (const h of s.habits) if (due(s, h, d)) {
    const w = h.weight * (h.module !== 'core' && s.profile.priorities.includes(h.module) ? 1.5 : 1)
    parts.push({ label: s.settings.discreet && (h.module === 'alcohol' || h.module === 'sexual') ? 'Private practice' : h.name, got: w * Math.min(1, count(s, h, d) / (h.period === 'day' ? h.target : 1)), of: w })
  }
  const items = missionFor(s, d).items, { missionWeight, checkinWeight } = s.settings
  if (items.length && missionWeight) parts.push({ label: 'Daily mission', got: missionWeight * items.filter(i => i.done).length / items.length, of: missionWeight })
  if (checkinWeight) {
    parts.push({ label: 'Morning check-in', got: s.checkins[d]?.morning ? checkinWeight : 0, of: checkinWeight })
    parts.push({ label: 'Evening reflection', got: s.checkins[d]?.evening ? checkinWeight : 0, of: checkinWeight })
  }
  const of = parts.reduce((a, p) => a + p.of, 0)
  return of ? { score: Math.round(100 * parts.reduce((a, p) => a + p.got, 0) / of), parts } : null
}
export const mean = (a: number[]) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null
/** Mean score over a range. Today is left out while it is still in progress, unless it is all there is. */
export function avgScore(s: State, from: string, to: string) {
  const ds = range(from < s.created ? s.created : from, to > today() ? today() : to), t = today()
  const vals = (l: string[]) => l.map(d => dayScore(s, d)?.score).filter((x): x is number => x !== undefined)
  const past = vals(ds.filter(d => d !== t))
  return mean(past.length ? past : vals(ds))
}

// ---------- habit history ----------
/** Share of due occasions completed between two dates (inclusive), 0–1, or null when nothing was due. */
export function rate(s: State, h: Habit, from: string, to: string) {
  let a = 0, b = 0
  for (const d of range(from < h.created ? h.created : from, to)) if (due(s, h, d)) { b++; if (doneOn(s, h, d)) a++ }
  return b ? a / b : null
}
/** Consecutive periods kept. For daily habits one isolated miss is forgiven; two in a row end the run. */
export function streak(s: State, h: Habit, d = today()) {
  let run = 0
  if (h.period === 'day') {
    let miss = 0
    for (let x = d; x >= h.created; x = addDays(x, -1)) {
      if (doneOn(s, h, x)) { run++; miss = 0 } else if (x !== d && ++miss >= 2) break
    }
    return run
  }
  let end = d, first = true
  while (end >= h.created) {
    const [from, to] = bounds(h, end)
    const n = periodCount(s, h, to < d ? to : d)
    if (n >= h.target) run++
    else if (!first && from >= h.created) break
    else if (!first) break
    first = false; end = addDays(from, -1)
  }
  return run
}

// ---------- alcohol ----------
export function risk(a: Assessment | null): Risk | null {
  if (!a) return null
  if (a.now.length) return 'urgent'
  const weekly = a.daysPerWeek * a.drinks
  if (a.seizures || a.detox || a.morning !== 'never' || a.withdrawal.length >= 2 || a.withdrawal.includes('Seeing or hearing things') || a.withdrawal.includes('Confusion')
    || (a.daysPerWeek >= 6 && a.drinks >= 6) || weekly >= 35) return 'high'
  if (a.withdrawal.length || (a.daysPerWeek >= 4 && a.drinks >= 4) || a.drinks >= 10 || weekly >= 20) return 'moderate'
  return 'low'
}
export const lapseDates = cache(s => {
  const o = new Set<string>()
  recs(s, 'lapses').forEach(r => { for (let i = 0; i < Math.min(60, Math.max(1, r.days || 1)); i++) o.add(addDays(r.date, -i)) })
  return o
})
export function sober(s: State, d = today()) {
  const a = s.alcohol
  if (a.status !== 'active' || !a.start) return null
  const lapses = [...lapseDates(s)].filter(x => x > a.start && x <= d).sort()
  const last = lapses.at(-1) ?? a.lastDrink
  const elapsed = Math.max(0, diff(a.start, d))
  const free = elapsed - lapses.length
  const ws = weekStart(d), wk = range(ws, d).filter(x => x > a.start && !lapseDates(s).has(x)).length
  // Longest run between drinking days, counting the current one.
  const marks = [a.start, ...lapses]
  let best = Math.max(0, diff(last, d))
  for (let i = 1; i < marks.length; i++) best = Math.max(best, diff(marks[i - 1], marks[i]) - 1)
  const perDay = a.baseline.daysPerWeek * a.baseline.drinks * a.baseline.cost / 7
  return { run: Math.max(0, diff(last, d)), last, free, elapsed, best, lapses, week: wk, saved: free * perDay, perDay, share: elapsed ? free / elapsed : 1 }
}

// ---------- sexual discipline ----------
export function abstain(s: State, kind: 'ejaculation' | 'pornography', d = today()) {
  const start = kind === 'ejaculation' ? s.sexual.retentionStart : s.sexual.pornStart
  if (!start) return null
  const ev = recs(s, 'sexlog').filter(r => r.what?.includes(kind) && r.date >= start && r.date <= d).map(r => r.date).sort()
  const last = ev.at(-1) ?? start
  const from = addDays(d, -29) > start ? addDays(d, -29) : start
  return { run: Math.max(0, diff(last, d)), since: last, clear30: range(from, d).filter(x => !ev.includes(x)).length, of30: diff(from, d) + 1 }
}

// ---------- training ----------
export const e1rm = (kg: number, reps: number) => reps <= 1 ? kg * reps : kg * (1 + reps / 30)
export const vo2Cooper = (m: number) => (m - 504.9) / 44.73
export function lastSets(s: State, name: string) {
  const w = [...recs(s, 'workouts')].sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts).find(w => w.exercises.some((e: any) => e.name === name))
  return w ? { date: w.date, ...w.exercises.find((e: any) => e.name === name) } as { date: string; name: string; target: number; sets: { kg: number; reps: number }[] } : null
}
/** Progressive overload: add load once every set met its rep target, otherwise repeat the weight. */
export function nextLoad(s: State, ex: { name: string; sets: number; reps: number; kg: number }) {
  const l = lastSets(s, ex.name)
  if (!l?.sets.length) return { kg: ex.kg, why: 'Starting weight' }
  const top = Math.max(...l.sets.map(x => x.kg))
  const met = l.sets.length >= ex.sets && l.sets.every(x => x.reps >= ex.reps && x.kg >= top)
  if (!top) return { kg: 0, why: met ? 'All reps met: add a rep or slow the tempo' : 'Aim to match every rep' }
  return met ? { kg: top + (top >= 60 ? 2.5 : 1.25), why: 'All reps met last time: small increase' } : { kg: top, why: 'Repeat until every set meets its reps' }
}
export function exerciseHistory(s: State, name: string) {
  const m = new Map<string, number>()
  recs(s, 'workouts').forEach(w => w.exercises.forEach((e: any) => { if (e.name === name) e.sets.forEach((x: any) => { const v = x.kg ? e1rm(x.kg, x.reps) : x.reps; if (v > (m.get(w.date) ?? 0)) m.set(w.date, v) }) }))
  return [...m].sort((a, b) => a[0].localeCompare(b[0]))
}
export function recovery(s: State, d: string) {
  const x = s.sleep[d]
  if (!x) return null
  return Math.round(100 * (0.5 * Math.min(1, x.hours / s.targets.sleep) + 0.3 * x.quality / 5 + 0.2 * (5 - x.soreness) / 4))
}

// ---------- money ----------
export function money(s: State, from: string, to: string) {
  const t = recs(s, 'tx').filter(r => r.date >= from && r.date <= to)
  const sum = (k: string) => t.filter(r => r.kind === k).reduce((a, r) => a + r.amount, 0)
  const cats = new Map<string, number>()
  t.filter(r => r.kind === 'Expense').forEach(r => cats.set(r.category, (cats.get(r.category) ?? 0) + r.amount))
  const income = sum('Income'), expense = sum('Expense')
  return { income, expense, net: income - expense, cats: [...cats].sort((a, b) => b[1] - a[1]), n: t.length }
}
export function trades(s: State) {
  const t = recs(s, 'trades').filter(r => typeof r.pnl === 'number').sort((a, b) => a.date.localeCompare(b.date) || a.ts - b.ts)
  let losing = 0
  for (let i = t.length - 1; i >= 0 && t[i].pnl < 0; i--) losing++
  return { n: t.length, wins: t.filter(r => r.pnl > 0).length, pnl: t.reduce((a, r) => a + r.pnl, 0), plan: t.length ? t.filter(r => r.plan).length / t.length : 0, losing }
}

// ---------- 30-day programme ----------
type T = [string, string] // text, route
const BANK: Record<ModuleId, T[]> = {
  stoic: [
    ['Read today’s passage and answer its question', 'stoic'], ['Sit for five minutes of quiet attention', 'stoic-meditate'], ['Sort one worry into what is and is not yours to control', 'stoic-control'],
    ['Write three things you are grateful for', 'stoic-gratitude'], ['Meditate for ten minutes', 'stoic-meditate'], ['Rehearse one thing that could go wrong, and how you would meet it', 'stoic-negative'],
    ['Log one moment of irritation and what lay under it', 'stoic-anger'], ['Reread your reflections so far. Note one pattern', 'stoic'],
  ],
  physical: [
    ['Walk for twenty minutes', 'physical-cardio'], ['Create your first training template', 'physical-train'], ['Log last night’s sleep', 'physical-recovery'], ['Complete one strength session', 'physical-train'],
    ['Reach your water target', 'physical-fuel'], ['Do a cardio session at a pace where you can still talk', 'physical-cardio'], ['Record weight and one measurement', 'physical-measures'], ['Add a little load or one rep to a main lift', 'physical-train'],
  ],
  alcohol: [
    ['Write your reasons and read them aloud', 'alcohol-plan'], ['List the situations where drinking is most likely', 'alcohol-plan'], ['Name two people you could call. Tell one of them', 'alcohol-plan'], ['Clear alcohol from your home, or put it out of reach', 'alcohol'],
    ['Write one if–then plan for this weekend', 'alcohol-plan'], ['Practise the urge exercise while calm', 'urge'], ['Plan an evening you will look forward to', 'alcohol-cravings'], ['Review your craving journal for a pattern', 'alcohol-report'],
  ],
  sexual: [
    ['Write what you want this practice to give you', 'sexual-goals'], ['Move your phone out of the bedroom tonight', 'sexual'], ['Practise the urge exercise once', 'urge'], ['Note the time and feeling behind one urge', 'sexual-journal'],
    ['Redirect one urge into ten minutes of making', 'sexual-redirect'], ['Reflect: what does desire ask you for?', 'sexual-journal'], ['Review your triggers', 'sexual-journal'], ['Adjust your goal so it feels honest', 'sexual-goals'],
  ],
  wealth: [
    ['Log everything you spent today', 'wealth'], ['Set one savings goal with a number and a date', 'wealth-goals'], ['Spend thirty minutes on a professional skill', 'wealth-career'], ['Cancel or reduce one cost you do not value', 'wealth'],
    ['Add the next step to your learning roadmap', 'wealth-career'], ['Contact one person who could open a door', 'wealth-business'], ['Move money to savings, however small', 'wealth-goals'], ['Complete your monthly financial review', 'wealth-review'],
  ],
  creative: [
    ['Capture one idea', 'creative-ideas'], ['Open one project and define “finished”', 'creative'], ['Work for twenty-five minutes without your phone', 'creative-output'], ['Accept one creative challenge', 'creative-challenges'],
    ['Write a page, unedited', 'creative-writing'], ['Complete one project milestone', 'creative'], ['Return to an idea and develop it', 'creative-ideas'], ['Share something unfinished with someone you trust', 'creative-challenges'],
  ],
  spirit: [
    ['Begin the day with five minutes of prayer or stillness', 'spirit'], ['Write down your three core values', 'spirit-values'], ['Read one chapter or passage slowly', 'spirit-reading'], ['Give thanks for one person by name', 'spirit-gratitude'],
    ['Write a sentence on what your life is for', 'spirit-values'], ['Do one unannounced kindness', 'spirit'], ['Sit with today’s passage twice', 'spirit-scripture'], ['Write your weekly reflection', 'spirit-weekly'],
  ],
}
export function focusModules(s: State): ModuleId[] {
  const on = s.profile.priorities.filter(m => s.profile.modules.includes(m))
  return (on.length ? on : s.profile.modules).slice(0, 3)
}
export function makeProgramme(s: State, start = today()): NonNullable<State['programme']> {
  const focus = focusModules(s), min = s.profile.minutes
  const perDay = Math.min(focus.length, min <= 20 ? 1 : min <= 45 ? 2 : 3)
  const next: Partial<Record<ModuleId, number>> = {}
  const r = risk(s.alcohol.assessment), medical = s.profile.modules.includes('alcohol') && (r === 'high' || r === 'urgent')
  const days = Array.from({ length: 30 }, (_, d) => {
    const out: Task[] = []
    if (medical && s.alcohol.status !== 'active' && d % 3 === 0) out.push({ id: `p${d}-med`, module: 'alcohol', route: 'alcohol-safety', text: d === 0 ? 'Arrange to speak with a doctor or alcohol service before you stop drinking' : 'Check in on your medical appointment, or book it if you have not' })
    if (d % 7 === 6) out.push({ id: `p${d}-week`, module: 'core', route: 'progress-week', text: 'Complete your weekly review' })
    for (let k = 0; out.length < Math.max(perDay, out.length ? 1 : 0) && k < focus.length; k++) {
      const m = focus[(d + k) % focus.length]
      const bank = BANK[m].filter(t => m !== 'alcohol' || s.alcohol.status === 'active' || !t[0].startsWith('Clear alcohol'))
      const i = next[m] ?? 0; next[m] = i + 1
      const t = bank[i % bank.length]
      out.push({ id: `p${d}-${k}`, module: m, route: t[1], text: t[0] })
    }
    return out
  })
  return { start, days }
}
export const PHASES = [
  { name: 'Foundation', from: 0, note: 'Small, certain wins. Show up.' }, { name: 'Structure', from: 7, note: 'Give each practice a time and a place.' },
  { name: 'Depth', from: 14, note: 'A little more effort where it matters most.' }, { name: 'Consolidation', from: 21, note: 'Keep what works. Let go of what does not.' },
]

type H = Pick<Habit, 'name' | 'module' | 'period' | 'target' | 'weight' | 'auto'>
export function starterHabits(s: State): H[] {
  const fit = s.profile.fitness, faith = s.profile.faith
  const b: Record<ModuleId, H[]> = {
    stoic: [{ name: 'Answer the daily reflection', module: 'stoic', period: 'day', target: 1, weight: 2, auto: 'stoic' }, { name: 'Meditate', module: 'stoic', period: 'week', target: 4, weight: 1, auto: 'meditation' }],
    physical: [{ name: 'Train', module: 'physical', period: 'week', target: fit === 'new' ? 2 : fit === 'some' ? 3 : 4, weight: 3, auto: 'workout' }, { name: `Sleep ${s.targets.sleep} hours`, module: 'physical', period: 'day', target: 1, weight: 1, auto: 'sleep' }],
    alcohol: s.alcohol.status === 'active' && s.alcohol.goal !== 'reduce' ? [{ name: 'Make today’s alcohol-free commitment', module: 'alcohol', period: 'day', target: 1, weight: 3, auto: 'pledge' }] : [],
    sexual: [{ name: 'Phone out of the bedroom', module: 'sexual', period: 'day', target: 1, weight: 2 }],
    wealth: [{ name: 'Study or build a skill', module: 'wealth', period: 'week', target: 3, weight: 2, auto: 'learning' }, { name: 'Log spending', module: 'wealth', period: 'week', target: 4, weight: 1, auto: 'money' }],
    creative: [{ name: 'Make something', module: 'creative', period: 'week', target: 3, weight: 2, auto: 'creative' }],
    spirit: [{ name: faith === 'secular' ? 'Stillness' : 'Prayer', module: 'spirit', period: 'day', target: 1, weight: 2, auto: 'prayer' }],
  }
  return focusModules(s).flatMap(m => s.profile.minutes <= 20 ? b[m].slice(0, 1) : b[m])
}

// ---------- patterns and coaching ----------
export interface Insight { id: string; kind: 'progress' | 'attention' | 'pattern' | 'suggestion'; title: string; body: string; route?: string; act?: { label: string; run: (s: State) => void } }
const pct = (x: number) => Math.round(x * 100) + '%'
const top = <T,>(a: T[]) => { const m = new Map<T, number>(); a.forEach(x => m.set(x, (m.get(x) ?? 0) + 1)); return [...m].sort((x, y) => y[1] - x[1])[0] as [T, number] | undefined }
const partOfDay = (h: number) => h < 5 ? 'late at night' : h < 12 ? 'in the morning' : h < 17 ? 'in the afternoon' : h < 21 ? 'in the evening' : 'late at night'

export function urgePattern(list: Rec[]) {
  if (list.length < 3) return null
  const t = top(list.map(r => r.trigger).filter(Boolean)), h = top(list.map(r => partOfDay(new Date(r.ts).getHours())))
  const kept = list.filter(r => r.outcome === 'It passed')
  return { n: list.length, trigger: t, when: h, passed: kept.length / list.length, best: top(kept.map(r => r.strategy).filter(Boolean)), avg: mean(list.map(r => r.intensity))! }
}
export function weekdayScores(s: State, days = 56) {
  const t = today(), b: number[][] = WDL.map(() => [])
  for (const d of range(addDays(t, -days) < s.created ? s.created : addDays(t, -days), addDays(t, -1))) { const x = dayScore(s, d); if (x) b[weekday(d)].push(x.score) }
  return b.map(x => ({ avg: mean(x), n: x.length }))
}
export function insights(s: State): Insight[] {
  const t = today(), y = addDays(t, -1), out: Insight[] = [], days = diff(s.created, t)
  const on = (m: ModuleId) => s.profile.modules.includes(m)
  const hs = liveHabits(s)

  const so = on('alcohol') ? sober(s) : null
  if (so && s.alcohol.goal !== 'reduce') {
    if (so.lapses.length && so.run <= 3) out.push({ id: 'lapse', kind: 'suggestion', title: 'Come back to your plan', body: `A lapse is information, not a verdict. You have had ${so.free} alcohol-free days since you began and none of them are lost. Update your prevention plan with what this one taught you.`, route: 'alcohol-plan' })
    else if (so.run >= 7) out.push({ id: 'sober', kind: 'progress', title: `${so.run} days alcohol-free`, body: `That is ${so.run} separate evenings when you chose. ${so.saved ? 'Your spending baseline suggests real money has stayed with you too.' : ''}`, route: 'alcohol' })
  }
  for (const [c, name, m, route] of [['cravings', 'cravings', 'alcohol', 'alcohol-cravings'], ['impulses', 'sexual urges', 'sexual', 'sexual-journal']] as const) if (on(m)) {
    const p = urgePattern(recs(s, c).filter(r => r.date >= addDays(t, -30)))
    if (!p) continue
    if (p.trigger && p.trigger[1] >= 2) out.push({ id: c + '-t', kind: 'pattern', title: `${p.trigger[0]} is behind many ${name}`, body: `${p.trigger[1]} of your last ${p.n} ${name} came with “${String(p.trigger[0]).toLowerCase()}”, most often ${p.when![0]}. Decide now what you will do the next time that happens.`, route: c === 'cravings' ? 'alcohol-plan' : route })
    if (p.best && p.best[1] >= 2) out.push({ id: c + '-s', kind: 'progress', title: `“${p.best[0]}” is working for you`, body: `It was there for ${p.best[1]} of the ${name} that passed. Reach for it first.`, route: 'urge' })
  }

  if (days >= 5) {
    const r = hs.filter(h => diff(h.created, t) >= 5).map(h => ({ h, r: rate(s, h, addDays(t, -14), y) })).filter(x => x.r !== null).sort((a, b) => b.r! - a.r!)
    const best = r[0], worst = r.at(-1)
    if (best && best.r! >= 0.7) out.push({ id: 'best', kind: 'progress', title: `${best.h.name} is becoming part of you`, body: `Kept ${pct(best.r!)} of the time over the last two weeks. Notice what makes this one easy, and copy it.`, route: 'habits' })
    if (worst && worst.r! < 0.5 && worst !== best) {
      const h = worst.h, cut = h.period === 'day' && h.target === 1
      out.push({
        id: 'worst', kind: 'attention', title: `${h.name} keeps slipping`, body: `Kept ${pct(worst.r!)} of the time over two weeks. That usually means the habit is too big or has no fixed place in the day, not that you lack will. ${cut ? 'Four days a week, kept, is worth more than seven, missed.' : 'Try attaching it to something you already do.'}`, route: 'habits',
        act: cut ? { label: 'Change to 4 days a week', run: s => { const x = s.habits.find(x => x.id === h.id); if (x) { x.period = 'week'; x.target = 4 } } } : h.period !== 'day' && h.target > 1 ? { label: `Lower to ${h.target - 1} a ${h.period}`, run: s => { const x = s.habits.find(x => x.id === h.id); if (x) x.target = Math.max(1, x.target - 1) } } : undefined,
      })
    }
    const all = mean(r.map(x => x.r!))
    if (hs.length >= 7 && all !== null && all < 0.55) out.push({ id: 'many', kind: 'suggestion', title: 'You may be carrying too much', body: `${hs.length} active habits, kept ${pct(all)} of the time. Retire two for now. You can bring them back when the rest feel automatic.`, route: 'habits' })
  }
  const a = avgScore(s, addDays(t, -7), y), b = avgScore(s, addDays(t, -14), addDays(t, -8))
  if (days >= 14 && a !== null && b !== null && Math.abs(a - b) >= 5) out.push(a > b
    ? { id: 'up', kind: 'progress', title: `Up ${Math.round(a - b)} points on the week before`, body: `Your average moved from ${Math.round(b)} to ${Math.round(a)}. Keep the week ahead the same rather than adding to it.`, route: 'progress' }
    : { id: 'down', kind: 'attention', title: `Down ${Math.round(b - a)} points on the week before`, body: `From ${Math.round(b)} to ${Math.round(a)}. A lighter week is not a failure. Pick the one habit that makes the others easier and protect it.`, route: 'progress' })
  const wd = weekdayScores(s), full = wd.filter(x => x.n >= 3)
  if (full.length >= 5) {
    const all = mean(full.map(x => x.avg!))!, low = wd.map((x, i) => ({ ...x, i })).filter(x => x.n >= 3).sort((p, q) => p.avg! - q.avg!)[0]
    if (all - low.avg! >= 10) out.push({ id: 'wd', kind: 'pattern', title: `${WDL[low.i]}s are your hardest day`, body: `They average ${Math.round(low.avg!)} against ${Math.round(all)} overall. Plan a smaller ${WDL[low.i]} on purpose.`, route: 'progress-patterns' })
  }
  const sl = sleepLink(s)
  if (sl && sl.good - sl.poor >= 8) out.push({ id: 'sleep', kind: 'pattern', title: 'You do better after enough sleep', body: `Days after ${s.targets.sleep} hours or more average ${Math.round(sl.good)}; shorter nights average ${Math.round(sl.poor)}. This is a link in your records, not proof of cause, but bedtime looks like a good lever.`, route: 'physical-recovery' })
  if (on('wealth')) {
    const tr = trades(s)
    if (tr.losing >= 3) out.push({ id: 'trade', kind: 'attention', title: `${tr.losing} losing trades in a row`, body: 'Stop for a day or two and review before the next one. Trading to win back losses is how small losses become large ones. If it feels hard to stop, treat that as a reason to talk to someone.', route: 'wealth-trading' })
  }
  if (!hs.length) out.push({ id: 'nohab', kind: 'suggestion', title: 'Choose one habit to begin', body: 'One small habit you keep tells you more than ten you plan.', route: 'habits' })
  if (days < 5) out.push({ id: 'new', kind: 'suggestion', title: 'Your patterns will appear here', body: 'After about five days there is enough to compare. Until then, the only aim is to check in morning and evening.', route: 'today' })
  return out
}
export function sleepLink(s: State) {
  const g: number[] = [], p: number[] = []
  for (const [d, x] of Object.entries(s.sleep)) { if (d === today()) continue; const c = dayScore(s, d); if (c) (x.hours >= s.targets.sleep ? g : p).push(c.score) }
  return g.length >= 4 && p.length >= 4 ? { good: mean(g)!, poor: mean(p)!, n: g.length + p.length } : null
}

/** Everything a weekly or monthly report needs, from records only. */
export function report(s: State, from: string, to: string) {
  const end = to > today() ? today() : to, inR = (r: Rec) => r.date >= from && r.date <= end, L = (c: string) => recs(s, c).filter(inR)
  const sum = (c: string, k: string) => L(c).reduce((a, r) => a + (r[k] || 0), 0)
  const hs = s.habits.filter(h => h.created <= end && (!h.archived || h.archived > from)).map(h => ({ h, r: rate(s, h, from, end), n: range(from, end).filter(d => doneOn(s, h, d)).length })).filter(x => x.r !== null).sort((a, b) => b.r! - a.r!)
  const ds = range(from, end), sl = ds.map(d => s.sleep[d]?.hours).filter((x): x is number => !!x)
  const af = s.alcohol.status === 'active' ? ds.filter(d => d > s.alcohol.start && !lapseDates(s).has(d)).length : null
  const moods = ds.flatMap(d => [s.checkins[d]?.morning?.mood, s.checkins[d]?.evening?.mood]).filter((x): x is number => !!x)
  return {
    from, to: end, avg: avgScore(s, from, end), habits: hs, checkins: ds.reduce((a, d) => a + (s.checkins[d]?.morning ? 1 : 0) + (s.checkins[d]?.evening ? 1 : 0), 0),
    training: L('workouts').length + L('cardio').length, sleep: mean(sl), mood: mean(moods), af, days: ds.length, cravings: L('cravings').length, passed: L('cravings').filter(r => r.outcome === 'It passed').length,
    learning: sum('learning', 'minutes'), creative: sum('output', 'minutes'), prayer: L('prayer').length + L('bible').length, money: money(s, from, end),
    mission: ds.reduce((a, d) => { const m = missionFor(s, d).items; return { done: a.done + m.filter(i => i.done).length, of: a.of + m.length } }, { done: 0, of: 0 }),
  }
}
export function reviewText(s: State, r: ReturnType<typeof report>, prev: ReturnType<typeof report>, span: string): string[] {
  const o: string[] = []
  if (r.avg === null) return [`Nothing was logged this ${span}. That is a starting point, not a judgement.`]
  const dl = prev.avg === null ? null : Math.round(r.avg - prev.avg)
  o.push(`Your discipline score averaged ${Math.round(r.avg)}${dl === null ? '' : dl === 0 ? `, level with the ${span} before` : `, ${Math.abs(dl)} ${dl > 0 ? 'higher' : 'lower'} than the ${span} before`}.`)
  const shown = s.settings.discreet ? r.habits.filter(x => x.h.module !== 'alcohol' && x.h.module !== 'sexual') : r.habits, best = shown[0], low = shown.at(-1)
  if (best && best.r! >= 0.6) o.push(`${best.h.name} held strongest, kept ${pct(best.r!)} of the time it was due.`)
  if (low && low !== best && low.r! < 0.6) o.push(`${low.h.name} was hardest, at ${pct(low.r!)}. Make it smaller or give it a fixed time before trying harder.`)
  if (r.af !== null && s.profile.modules.includes('alcohol') && !s.settings.discreet) o.push(`${r.af} alcohol-free ${r.af === 1 ? 'day' : 'days'}${r.cravings ? `, and ${r.passed} of ${r.cravings} logged cravings passed` : ''}.`)
  if (r.training) o.push(`You trained ${r.training} ${r.training === 1 ? 'time' : 'times'}${r.sleep ? ` and slept ${r.sleep.toFixed(1)} hours on average` : ''}.`)
  if (r.creative || r.learning) o.push(`${[r.learning && `${r.learning} minutes of learning`, r.creative && `${r.creative} minutes of creative work`].filter(Boolean).join(' and ')} went into your craft.`)
  return o
}
