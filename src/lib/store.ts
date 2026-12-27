import { useSyncExternalStore } from 'react'
import type { Rec, State } from './types'
import { today, isDate } from './date'
import { decrypt, deriveKey, encrypt, newSalt, type Sealed } from './crypto'

const KEY = 'ascend:v1'
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export const blank = (): State => ({
  v: 1, onboarded: false, created: today(),
  profile: { name: '', age: 0, fitness: 'some', minutes: 30, units: 'metric', currency: 'GBP', faith: 'secular', priorities: [], modules: [], career: '', money: '', purpose: '', values: [] },
  alcohol: {
    goal: 'quit', status: 'preparing', lastDrink: '', start: '', reasons: [], assessment: null, baseline: { daysPerWeek: 0, drinks: 0, cost: 0 }, afTarget: 5,
    plan: { signs: '', situations: '', strategies: '', people: '', ifthen: '', emergency: '' }, pledges: {},
  },
  sexual: { retention: false, porn: false, mast: false, retentionStart: '', pornStart: '', retentionTarget: 7, pornTarget: 30, mastLimit: 0, intention: '' },
  habits: [], logs: {}, checkins: {}, missions: {}, programme: null, nutrition: {}, targets: { water: 2000, protein: 120, kcal: 2400, sleep: 7.5 }, sleep: {},
  templates: [], active: null, records: {},
  ai: { on: false, key: '', model: 'claude-opus-5-6', share: { records: true, journal: false, money: false, alcohol: false, sexual: false } },
  settings: { discreet: false, notify: false, morning: '07:00', evening: '21:00', lockMinutes: 5, missionWeight: 3, checkinWeight: 1, spiritTabs: ['prayer', 'reading', 'scripture', 'gratitude', 'weekly', 'values'] },
})

const isObj = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x)
/** Fill anything missing or of the wrong shape from defaults, so an older or hand-edited backup still opens. */
export function normalise(raw: unknown): State {
  if (!isObj(raw) || raw.v !== 1) throw new Error('This is not an ASCEND backup.')
  const base = blank() as any
  const out: any = { ...base }
  for (const k of Object.keys(base)) {
    const b = base[k], r = raw[k]
    if (r === undefined || r === null) continue
    if (Array.isArray(b)) { if (Array.isArray(r)) out[k] = r }
    else if (isObj(b)) {
      if (!isObj(r)) continue
      out[k] = { ...b, ...r }
      for (const f of Object.keys(b)) {
        const bad = b[f] !== null && r[f] !== undefined && (Array.isArray(b[f]) !== Array.isArray(r[f]) || typeof b[f] !== typeof r[f] || r[f] === null)
        if (bad) out[k][f] = b[f]
        else if (isObj(b[f])) out[k][f] = { ...b[f], ...(isObj(r[f]) ? r[f] : {}) }
      }
    } else if (b === null || typeof r === typeof b) out[k] = r
  }
  if (!isDate(out.created)) out.created = today()
  out.habits = out.habits.filter((h: any) => isObj(h) && typeof h.id === 'string' && typeof h.name === 'string' && ['day', 'week', 'month'].includes(h.period) && isDate(h.created))
    .map((h: any) => ({ ...h, target: Math.max(1, Number(h.target) || 1), weight: Math.min(3, Math.max(1, Number(h.weight) || 1)) }))
  for (const c of Object.keys(out.records)) {
    out.records[c] = Array.isArray(out.records[c]) ? out.records[c].filter((x: any) => isObj(x) && typeof x.id === 'string' && isDate(x.date)) : []
  }
  if (out.programme && !(isDate(out.programme.start) && Array.isArray(out.programme.days))) out.programme = null
  for (const f of ['lastDrink', 'start']) if (out.alcohol[f] && !isDate(out.alcohol[f])) out.alcohol[f] = ''
  if (!['claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5'].includes(out.ai.model)) out.ai.model = base.ai.model
  if (out.alcohol.status === 'active' && !(out.alcohol.start && out.alcohol.lastDrink)) out.alcohol.status = 'preparing'
  return out
}

// ---------- storage ----------
type Boot = 'ready' | 'locked'
let state: State = blank()
let boot: Boot = 'ready'
let key: CryptoKey | null = null
let salt = ''
let problem = ''
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const write = (s: string) => {
  try { localStorage.setItem(KEY, s); if (problem) { problem = ''; emit() } }
  catch { problem = 'Your latest changes could not be saved in this browser. Export a backup from Preferences.'; emit() }
}
const isSealed = (x: any): x is Sealed => isObj(x) && x.sealed === 1

function load() {
  const raw = read()
  if (!raw) { state = blank(); boot = 'ready'; return }
  try {
    const d = JSON.parse(raw)
    if (isSealed(d)) { salt = d.salt; boot = 'locked'; return }
    state = normalise(d); boot = 'ready'
  } catch {
    // Never overwrite something we could not read: park it under another key first.
    try { localStorage.setItem(KEY + ':unreadable', raw) } catch { /* storage full */ }
    problem = 'Saved data could not be read. A copy was kept in this browser.'
    state = blank(); boot = 'ready'
  }
}
load()

let pending = Promise.resolve()
let gen = 0
function persist() {
  if (!key) return write(JSON.stringify(state))
  const k = key, g = ++gen
  pending = pending.then(async () => {
    if (g !== gen || !key) return // a newer save is queued, or the lock was removed
    const s = await encrypt(k, salt, JSON.stringify(state))
    if (g === gen && key) write(JSON.stringify(s))
  })
}

export function update(fn: (s: State) => void) {
  const next = structuredClone(state)
  fn(next); state = next; persist(); emit()
}
export const get = () => state
export const useStore = () => useSyncExternalStore(sub, () => state)
export const useBoot = () => useSyncExternalStore(sub, () => boot)
export const useProblem = () => useSyncExternalStore(sub, () => problem)
export const useLocked = () => useSyncExternalStore(sub, () => key !== null)

export function replaceAll(s: State) { state = s; persist(); emit() }
export function wipe() {
  gen++; key = null; salt = ''; boot = 'ready'; state = blank(); problem = ''
  try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + ':unreadable') } catch { /* unavailable */ }
  emit()
}

// ---------- passcode ----------
export const canEncrypt = () => !!globalThis.crypto?.subtle
export async function setPasscode(code: string) {
  salt = newSalt(); key = await deriveKey(code, salt)
  const g = ++gen, s = await encrypt(key, salt, JSON.stringify(state))
  if (g === gen) write(JSON.stringify(s)); else persist()
  emit()
}
export function clearPasscode() { gen++; key = null; salt = ''; persist(); emit() }
export async function lock() {
  if (!key) return
  await pending
  const s = await encrypt(key, salt, JSON.stringify(state)); write(JSON.stringify(s))
  gen++; key = null; state = blank(); boot = 'locked'; emit()
}
export async function unlock(code: string) {
  const d = JSON.parse(read() || 'null')
  if (!isSealed(d)) { load(); emit(); return true }
  try {
    const k = await deriveKey(code, d.salt)
    const next = normalise(JSON.parse(await decrypt(k, d)))
    key = k; salt = d.salt; state = next; boot = 'ready'; emit(); return true
  } catch { return false }
}

if (typeof window !== 'undefined') window.addEventListener('storage', async e => {
  if (e.key !== KEY) return
  // Another tab saved. Adopt its version so the two never overwrite each other.
  const d = e.newValue ? JSON.parse(e.newValue) : null
  if (isSealed(d) && key && d.salt === salt) { gen++; try { state = normalise(JSON.parse(await decrypt(key, d))) } catch { return } }
  else { gen++; key = null; load() }
  emit()
})

// ---------- records ----------
export const recs = (s: State, c: string): Rec[] => s.records[c] ?? []
export function saveRec(c: string, r: Partial<Rec> & { date?: string }) {
  const id = r.id || uid()
  update(s => {
    const list = (s.records[c] ??= [])
    const i = list.findIndex(x => x.id === id)
    if (i >= 0) list[i] = { ...list[i], ...r } as Rec
    else list.push({ ts: Date.now(), ...r, date: r.date || today(), id } as Rec)
  })
  return id
}
/** Removes a record and returns a function that puts it back. */
export function removeRec(c: string, id: string) {
  const i = recs(state, c).findIndex(x => x.id === id), old = recs(state, c)[i]
  update(s => { s.records[c] = recs(s, c).filter(x => x.id !== id) })
  return () => update(s => { (s.records[c] ??= []).splice(i, 0, old) })
}
