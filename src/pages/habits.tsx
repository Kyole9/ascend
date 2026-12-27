import { useState } from 'react'
import { uid, update, useStore } from '../lib/store'
import { Card, Confirm, Fields, Head, plural, Sheet, Stats, toast, useForm, useToday, type Field } from '../ui/kit'
import { Icon } from '../ui/icons'
import { Heat } from '../ui/charts'
import { bump, HabitRow } from './today'
import { count, doneOn, due, isAuto, liveHabits, rate, streak } from '../lib/engine'
import { addDays, fmt, range, weekday, WD } from '../lib/date'
import { MODULES } from '../lib/content'
import type { AutoKind, Habit } from '../lib/types'

const AUTO: [AutoKind | 'none', string][] = [['none', 'I will tick it myself'], ['workout', 'A workout or cardio session'], ['sleep', 'Meeting my sleep target'], ['water', 'Meeting my water target'], ['meditation', 'A meditation'], ['stoic', 'A Stoic reflection'], ['gratitude', 'A gratitude entry'], ['prayer', 'A prayer entry'], ['bible', 'A reading entry'], ['learning', 'A learning session'], ['money', 'A transaction'], ['creative', 'Creative work'], ['pledge', 'My daily commitment'], ['morning', 'The morning check-in'], ['evening', 'The evening reflection']]
const F: Field[] = [
  { k: 'name', label: 'Habit', req: true, ph: 'Walk after lunch', hint: 'Small enough to do on a bad day.' },
  { k: 'period', label: 'How often', type: 'chips', req: true, def: 'day', options: [['day', 'Daily'], ['week', 'Weekly'], ['month', 'Monthly']] },
  { k: 'target', label: 'Target', type: 'num', req: true, int: true, min: 1, max: 31, def: 1, hint: 'Daily: times each day. Weekly or monthly: how many days.', check: (n, v) => v.period === 'week' && n > 7 ? 'A week has seven days.' : undefined },
  { k: 'weight', label: 'How much should it count?', type: 'chips', req: true, def: '1', options: [['1', 'Normal'], ['2', 'Important'], ['3', 'Essential']] },
  { k: 'module', label: 'Pillar', type: 'select', req: true, def: 'core', options: [['core', 'General'], ...Object.entries(MODULES).map(([k, m]) => [k, m.name] as [string, string])] },
  { k: 'auto', label: 'Completes itself when I log', type: 'select', def: 'none', options: AUTO },
  { k: 'reminder', label: 'Reminder time', type: 'time' },
]
const clean = (o: any) => ({ name: o.name, period: o.period, target: o.target, weight: +o.weight, module: o.module, auto: o.auto === 'none' ? undefined : o.auto, reminder: o.reminder || undefined })

function Edit({ h, onClose }: { h?: Habit; onClose: () => void }) {
  const f = useForm(F, h && { ...h, weight: String(h.weight), auto: h.auto ?? 'none' }), d = useToday()
  return <Sheet title={h ? 'Edit habit' : 'New habit'} onClose={onClose} dirty={f.dirty}><form className="stack" noValidate onSubmit={e => {
    e.preventDefault(); const o = f.submit(); if (!o) return
    update(s => { if (h) Object.assign(s.habits.find(x => x.id === h.id)!, clean(o)); else s.habits.push({ id: uid(), created: d, ...clean(o) } as Habit) }); onClose(); toast(h ? 'Saved' : 'Habit added')
  }}><Fields fields={F} v={f.v} set={f.set} errs={f.errs} />{f.v.reminder && <p className="faint small">Reminders appear while ASCEND is open. For alarms with the app closed, add them to your calendar from Preferences.</p>}<button className="btn gold full">Save habit</button></form></Sheet>
}
function Detail({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: () => void }) {
  const s = useStore(), d = useToday(), h = s.habits.find(x => x.id === id)
  if (!h) return null
  const from = addDays(d, -(12 * 7) - weekday(d)), r14 = rate(s, h, addDays(d, -30), d), prev = rate(s, h, addDays(d, -61), addDays(d, -31))
  const total = Object.values(range(h.created, d)).filter(x => doneOn(s, h, x)).length, unit = h.period
  return <Sheet title={h.name} onClose={onClose}><div className="stack">
    <Stats items={[['Current run', plural(streak(s, h, d), unit)], ['Last 30 days', r14 === null ? '–' : Math.round(r14 * 100) + '%'], ...(prev !== null ? [['30 before', Math.round(prev * 100) + '%'] as [string, string]] : []), ['Days done', String(total)]]} />
    {h.period === 'day' && <p className="faint small">One missed day does not end a run. Two in a row does.</p>}
    <Heat label={`${h.name}, last twelve weeks`} days={range(from, d).map(x => ({ d: x, v: x < h.created && !doneOn(s, h, x) ? null : h.period === 'day' ? Math.min(1, count(s, h, x) / h.target) : doneOn(s, h, x) ? 1 : due(s, h, x) ? 0 : null, t: `${fmt(x)}: ${doneOn(s, h, x) ? 'done' : 'not done'}` }))} />
    <div><h3>Last seven days</h3><p className="faint small">Tap to correct a day.</p><div className="scale" style={{ marginTop: 8 }}>{range(addDays(d, -6), d).map(x => { const on = doneOn(s, h, x), a = isAuto(s, h, x); return <button key={x} aria-checked={on} role="checkbox" aria-label={fmt(x)} aria-disabled={x < h.created || a} onClick={() => a ? toast('Completed from what you logged.') : x < h.created ? toast('This habit began later.') : bump(h, x, on ? 0 : h.period === 'day' ? h.target : 1)}>{WD[weekday(x)].slice(0, 2)}</button> })}</div></div>
    <div className="row start wrap"><button className="btn" onClick={onEdit}>Edit</button>
      <button className="btn" onClick={() => { update(s => { const x = s.habits.find(x => x.id === id)!; if (x.archived) delete x.archived; else x.archived = d }); onClose(); toast(h.archived ? 'Habit restored' : 'Retired. Its history is kept.') }}>{h.archived ? 'Bring back' : 'Retire, keep history'}</button></div>
    <Confirm label="Delete with history" ask={`Delete “${h.name}” and every day you logged for it? Past scores will change.`} yes="Delete" run={() => { onClose(); update(s => { s.habits = s.habits.filter(x => x.id !== id); delete s.logs[id] }); toast('Habit deleted') }} />
  </div></Sheet>
}
export function Habits() {
  const s = useStore(), d = useToday(), [id, setId] = useState(''), [ed, setEd] = useState<Habit | 'new' | null>(null)
  const hs = liveHabits(s), old = s.habits.filter(h => h.archived)
  const from = addDays(d, -(15 * 7) - weekday(d))
  return <div className="stack"><Head title="Habits" sub="Each small act is a vote for the man you are becoming." right={<button className="btn gold" onClick={() => setEd('new')}><Icon n="plus" />Add</button>} />
    <div className="cols"><div className="stack">{([['day', 'Daily'], ['week', 'Weekly'], ['month', 'Monthly']] as const).map(([p, l]) => { const x = hs.filter(h => h.period === p); return x.length ? <Card key={p} title={l}><ul className="list">{x.map(h => <HabitRow key={h.id} h={h} d={d} onOpen={() => setId(h.id)} />)}</ul></Card> : null })}
      {!hs.length && <Card title="Start with one"><p className="soft">Pick something so small it is hard to refuse: one glass of water, one page, one minute of stillness.</p></Card>}</div>
      <div className="stack">{hs.length > 0 && <Card title="Every habit, by day"><Heat label="Share of due habits completed each day, last fifteen weeks" days={range(from, d).map(x => { const l = s.habits.filter(h => due(s, h, x)), n = l.filter(h => doneOn(s, h, x)).length; return { d: x, v: l.length ? n / l.length : null, t: `${fmt(x)}: ${l.length ? `${n} of ${l.length} kept` : 'nothing due'}` } })} /></Card>}
        {old.length > 0 && <Card title="Retired"><ul className="list">{old.map(h => <li key={h.id}><button className="item" onClick={() => setId(h.id)}><span className="t grow">{h.name}</span><span className="faint"><Icon n="next" /></span></button></li>)}</ul></Card>}</div></div>
    {id && !ed && <Detail id={id} onClose={() => setId('')} onEdit={() => { setEd(s.habits.find(h => h.id === id)!) }} />}
    {ed && <Edit h={ed === 'new' ? undefined : ed} onClose={() => { setEd(null); setId('') }} />}
  </div>
}
