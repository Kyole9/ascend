import './setup'
import { describe, expect, it } from 'vitest'
import { blank, normalise } from '../src/lib/store'
import { abstain, avgScore, dayScore, due, insights, makeProgramme, nextLoad, rate, risk, sober, streak, trades } from '../src/lib/engine'
import { answer, safety } from '../src/lib/coach'
import { badKey, connected, context, echo, SYSTEM, without } from '../src/lib/claude'
import { addDays, diff, monthEnd, range, today, weekday, weekStart } from '../src/lib/date'
import { bible } from '../src/lib/content'
import { decrypt, deriveKey, encrypt, newSalt } from '../src/lib/crypto'
import type { Assessment, Habit, State } from '../src/lib/types'

const t = today()
const make = (days = 30, f?: (s: State) => void) => { const s = blank(); s.created = addDays(t, -days); s.onboarded = true; f?.(s); return s }
const hab = (p: Partial<Habit> = {}): Habit => ({ id: 'h', name: 'H', module: 'core', period: 'day', target: 1, weight: 1, created: addDays(t, -30), ...p })
const A = (p: Partial<Assessment> = {}): Assessment => ({ daysPerWeek: 2, drinks: 2, morning: 'never', withdrawal: [], seizures: false, detox: false, now: [], date: t, ...p })
const log = (...n: number[]) => Object.fromEntries(n.map(x => [addDays(t, -x), 1]))

describe('dates', () => {
  it('handles leap years, month ends and DST', () => { expect(addDays('2028-02-28', 1)).toBe('2028-02-29'); expect(monthEnd('2027-02-10')).toBe('2027-02-28'); expect(diff('2027-03-27', '2027-03-29')).toBe(2); expect(weekday('2026-12-27')).toBe(6); expect(weekStart('2026-12-27')).toBe('2026-12-21') })
})
describe('discipline score', () => {
  it('one missed habit costs only its share', () => {
    const s = make(30, s => { s.settings.checkinWeight = 0; s.habits = [hab(), hab({ id: 'b' }), hab({ id: 'c', weight: 2 })]; s.logs = { h: log(1), c: log(1) } })
    expect(dayScore(s, addDays(t, -1))!.score).toBe(75)
  })
  it('gives focus pillars more weight and partial credit for repeats', () => {
    const s = make(30, s => { s.settings.checkinWeight = 0; s.profile.priorities = ['stoic']; s.habits = [hab({ module: 'stoic' }), hab({ id: 'b', target: 4 })]; s.logs = { h: log(1), b: { [addDays(t, -1)]: 2 } } })
    expect(dayScore(s, addDays(t, -1))!.score).toBe(80)
  })
  it('is null outside the record and never counts a lapse against the day', () => {
    const s = make(5); expect(dayScore(s, addDays(t, -9))).toBeNull(); expect(dayScore(s, addDays(t, 1))).toBeNull()
    const x = make(30, s => { s.habits = [hab()]; s.logs = { h: log(1) }; s.records.lapses = [{ id: '1', ts: 0, date: addDays(t, -1), days: 1 }] })
    expect(dayScore(x, addDays(t, -1))!.parts.some(p => /laps|alcohol/i.test(p.label))).toBe(false)
  })
  it('leaves an unfinished today out of averages', () => { const s = make(30, s => { s.settings.checkinWeight = 0; s.habits = [hab()]; s.logs = { h: log(1, 2) } }); expect(avgScore(s, addDays(t, -2), t)).toBe(100) })
})
describe('habits', () => {
  it('forgives one missed day but not two', () => {
    expect(streak(make(30, s => { s.logs = { h: log(0, 1, 3, 4) } }), hab(), t)).toBe(4)
    expect(streak(make(30, s => { s.logs = { h: log(0, 1, 4, 5) } }), hab(), t)).toBe(2)
    expect(streak(make(30, s => { s.logs = { h: log(1, 2) } }), hab(), t)).toBe(2)
  })
  it('makes a weekly habit due only when time is running out', () => {
    const h = hab({ period: 'week', target: 3, created: '2026-01-01' }), s = make(0, s => { s.habits = [h] })
    const days = range('2026-03-02', '2026-03-08'); expect(days.map(d => due(s, h, d))).toEqual([false, false, false, false, true, true, true])
    const u = make(0, s => { s.logs = { h: { '2026-03-02': 1, '2026-03-03': 1, '2026-03-04': 1 } } })
    expect(days.map(d => due(u, h, d))).toEqual([true, true, true, false, false, false, false]); expect(rate(u, h, days[0], days[6])).toBe(1)
  })
  it('counts weekly runs with the current week still open', () => { const h = hab({ period: 'week', target: 2, created: '2026-01-05' }); const s = make(0, s => { s.logs = { h: { '2026-02-02': 1, '2026-02-04': 1, '2026-02-09': 1, '2026-02-10': 1, '2026-02-16': 1 } } }); expect(streak(s, h, '2026-02-17')).toBe(2); expect(streak(s, h, '2026-02-24')).toBe(0) })
  it('completes itself from what was logged', () => { const s = make(3, s => { s.settings.checkinWeight = 0; s.habits = [hab({ auto: 'workout' })]; s.records.cardio = [{ id: 'c', ts: 0, date: t, minutes: 20 }] }); expect(dayScore(s, t)!.score).toBe(100) })
})
describe('sobriety', () => {
  const S = (f?: (s: State) => void) => make(30, s => { Object.assign(s.alcohol, { status: 'active', start: addDays(t, -20), lastDrink: addDays(t, -20), baseline: { daysPerWeek: 7, drinks: 2, cost: 5 } }); f?.(s) })
  it('counts days and money', () => { const x = sober(S())!; expect([x.run, x.free, x.saved, x.best]).toEqual([20, 20, 200, 20]) })
  it('keeps earlier days after a lapse', () => { const x = sober(S(s => { s.records.lapses = [{ id: 'l', ts: 0, date: addDays(t, -5), days: 2 }] }))!; expect([x.run, x.free, x.best]).toEqual([5, 18, 13]) })
  it('is off until the person begins', () => expect(sober(make())).toBeNull())
})
describe('withdrawal risk', () => {
  it('grades conservatively', () => {
    expect(risk(A())).toBe('low'); expect(risk(A({ daysPerWeek: 5, drinks: 4 }))).toBe('moderate'); expect(risk(A({ withdrawal: ['Sweating'] }))).toBe('moderate')
    for (const p of [{ seizures: true }, { detox: true }, { morning: 'sometimes' as const }, { withdrawal: ['Confusion'] }, { daysPerWeek: 7, drinks: 6 }]) expect(risk(A(p))).toBe('high')
    expect(risk(A({ now: ['A seizure or fit'] }))).toBe('urgent')
  })
  it('puts medical advice first and never tells a high-risk person to stop', () => {
    const p = makeProgramme(make(0, s => { s.profile.modules = s.profile.priorities = ['alcohol', 'physical']; s.alcohol.assessment = A({ seizures: true }) }))
    expect(p.days).toHaveLength(30); expect(p.days[0][0].text).toMatch(/doctor/); expect(p.days.flat().some(x => /^(stop|quit|clear)/i.test(x.text))).toBe(false); expect(p.days.every(d => d.length)).toBe(true)
  })
})
describe('coach', () => {
  const s = make()
  it('puts emergencies before everything', () => {
    expect(answer(s, 'I want to drink and end my life').urgent).toBe(true); expect(answer(s, 'had a craving then a seizure').urgent).toBe(true); expect(answer(s, 'I am hallucinating').text.join()).toMatch(/999/)
  })
  it('refuses a tapering schedule', () => { const r = answer(s, 'give me a taper plan'); expect(r.text.join(' ')).toMatch(/cannot give you a detox or tapering schedule/) })
  it('meets a lapse without shame', () => { const r = answer(s, 'I relapsed'); expect(r.text[0]).toMatch(/Thank you/); expect(r.urgent).toBeFalsy() })
  it('suggests a smaller habit when one keeps slipping', () => {
    const x = make(20, s => { s.habits = [hab({ name: 'Read' }), hab({ id: 'b', name: 'Walk' })]; s.logs = { b: log(...Array.from({ length: 14 }, (_, i) => i + 1)) } }), i = insights(x)
    expect(i.find(y => y.id === 'worst')!.title).toMatch(/Read/); i.find(y => y.id === 'worst')!.act!.run(x); expect(x.habits[0].period).toBe('week')
  })
})
describe('claude', () => {
  const s = make(20, s => {
    s.profile.modules = ['stoic', 'alcohol', 'sexual', 'wealth']; s.profile.purpose = 'PURPOSE'; s.profile.name = 'NAMEX'; s.profile.career = 'CAREER'
    s.habits = [hab({ name: 'READ' }), hab({ id: 'b', name: 'SOBERPLEDGE', module: 'alcohol' }), hab({ id: 'c', name: 'NOPORN', module: 'sexual' })]
    s.alcohol.status = 'active'; s.alcohol.start = s.alcohol.lastDrink = addDays(t, -15); s.alcohol.reasons = ['MYREASON']; s.alcohol.plan.people = 'PHONE'
    s.sexual.porn = true; s.sexual.pornStart = addDays(t, -9)
    s.records = { goals: [{ id: 'g', ts: 0, date: t, title: 'SEXGOAL', module: 'sexual' }], sexnotes: [{ id: 'n', ts: 0, date: t, text: 'SECRETNOTE' }], lapses: [{ id: 'l', ts: 0, date: addDays(t, -5), days: 1, trigger: 'LAPSETRIGGER' }] }
    s.checkins[t] = { morning: { mood: 4, energy: 3, intention: 'INTENT', obstacle: '', ts: 0 } }; s.ai.key = 'sk-ant-SECRETKEY12345'
  })
  const share = (x: Partial<State['ai']['share']>) => { const c = structuredClone(s); Object.assign(c.ai.share, x); return context(c) }
  it('is off until a key is added', () => { expect(connected(blank())).toBe(false); expect(connected(s)).toBe(false) })
  it('shares only what was switched on', () => {
    const d = share({}); expect(d).toContain('READ'); expect(d).not.toMatch(/SOBERPLEDGE|NOPORN|MYREASON|LAPSETRIGGER|SEXGOAL|PURPOSE|INTENT|CAREER|days in the current run|Days without/)
    expect(share({ alcohol: true })).toMatch(/MYREASON[\s\S]*LAPSETRIGGER/); expect(share({ alcohol: true })).not.toMatch(/Days without|NOPORN/)
    expect(share({ sexual: true })).toMatch(/Days without pornography: 9/); expect(share({ journal: true })).toMatch(/PURPOSE[\s\S]*INTENT/)
    expect(share({ records: false })).not.toMatch(/READ|discipline score/)
  })
  it('never shares the key, the name, private notes or contacts', () => { expect(share({ records: true, journal: true, money: true, alcohol: true, sexual: true })).not.toMatch(/SECRETKEY|NAMEX|SECRETNOTE|PHONE/) })
  it('leaves the original untouched when removing a pillar', () => { const x = without(s, ['alcohol', 'sexual']); expect(x.habits).toHaveLength(1); expect(x.records.lapses).toBeUndefined(); expect(s.habits).toHaveLength(3); expect(s.records.lapses).toHaveLength(1) })
  it('handles emergencies and detox on the device, and leaves the rest to Claude', () => {
    for (const q of ['I want to end my life', 'I had a seizure', 'give me a taper schedule', 'I have the shakes', 'how do I stop drinking']) expect(safety(s, q)).not.toBeNull()
    for (const q of ['I am angry with my brother', 'I had a lapse', 'are protein shakes useful']) expect(safety(s, q)).toBeNull()
  })
  it('carries the safety rules', () => { for (const x of [/Never give a detox, tapering/, /Never diagnose/, /never claim that retention raises testosterone/, /never encourage gambling/, /Never shame/]) expect(SYSTEM).toMatch(x) })
  it('checks the shape of a key', () => { expect(badKey('hello')).toBeTruthy(); expect(badKey('sk-ant-admin01-abcdefghijkl')).toMatch(/admin/); expect(badKey('sk-ant-api03-abcdefghijkl')).toBe('') })
  it('drops only the declined model’s thinking after a fallback', () => {
    const c = [{ type: 'thinking' }, { type: 'text', text: 'a' }, { type: 'fallback' }, { type: 'thinking' }, { type: 'text', text: 'b' }] as any
    expect((echo(c).content as any[]).map(b => b.type)).toEqual(['text', 'fallback', 'thinking', 'text']); expect((echo(c.slice(3)).content as any[]).length).toBe(2)
  })
})
describe('other pillars', () => {
  it('adds load only when every rep was met', () => {
    const e = { name: 'Squat', sets: 2, reps: 5, kg: 50 }, w = (r: number) => make(9, s => { s.records.workouts = [{ id: 'w', ts: 0, date: t, exercises: [{ name: 'Squat', target: 5, sets: [{ kg: 60, reps: 5 }, { kg: 60, reps: r }] }] }] })
    expect(nextLoad(w(5), e).kg).toBe(62.5); expect(nextLoad(w(4), e).kg).toBe(60); expect(nextLoad(make(), e).kg).toBe(50)
  })
  it('tracks abstinence by the kind of event', () => { const s = make(30, s => { s.sexual.pornStart = s.sexual.retentionStart = addDays(t, -10); s.records.sexlog = [{ id: 'e', ts: 0, date: addDays(t, -4), what: ['ejaculation'] }] }); expect(abstain(s, 'ejaculation')!.run).toBe(4); expect(abstain(s, 'pornography')!.run).toBe(10) })
  it('spots a losing run', () => { const s = make(9, s => { s.records.trades = [5, -1, -1, -1].map((pnl, i) => ({ id: '' + i, ts: i, date: t, pnl })) }); expect(trades(s).losing).toBe(3) })
  it('has all 1,189 chapters', () => { expect(bible).toHaveLength(66); expect(bible.reduce((a, b) => a + b[1], 0)).toBe(1189) })
})
describe('data', () => {
  it('rejects other files and repairs damaged ones', () => {
    expect(() => normalise({ a: 1 })).toThrow(); expect(() => normalise(null)).toThrow()
    const s = normalise({ v: 1, onboarded: true, habits: [{ id: 'x' }, hab()], records: { a: 'no', b: [{ id: '1', date: 'bad' }, { id: '2', date: t }] }, settings: { discreet: 'yes' }, alcohol: { status: 'active' } })
    expect(s.habits).toHaveLength(1); expect(s.records.a).toEqual([]); expect(s.records.b).toHaveLength(1); expect(s.settings.discreet).toBe(false); expect(s.alcohol.status).toBe('preparing')
  })
  it('encrypts, and only the right passcode opens it', async () => {
    const salt = newSalt(), k = await deriveKey('correct1', salt), x = await encrypt(k, salt, 'private £'); expect(JSON.stringify(x)).not.toContain('private')
    expect(await decrypt(k, x)).toBe('private £'); await expect(decrypt(await deriveKey('wrong123', salt), x)).rejects.toThrow()
  })
})
