import { useState } from 'react'
import { get, recs, uid, update, useStore } from '../lib/store'
import { Bar, Card, cash, Fields, go, Head, plural, Sheet, Tick, toast, useForm, useToday, type Field } from '../ui/kit'
import { Icon } from '../ui/icons'
import { Chart, Ridge } from '../ui/charts'
import { abstain, activeOn, autoDates, avgScore, count, dayScore, doneOn, due, insights, isAuto, liveHabits, missionFor, money, periodCount, PHASES, recovery, sober, streak } from '../lib/engine'
import { addDays, diff, fmtLong, range, WD, weekStart } from '../lib/date'
import { ENCOURAGE, MILESTONES, MODULES, STOIC } from '../lib/content'
import type { Habit, ModuleId, Task } from '../lib/types'

const dayN = (d: string) => diff('2025-01-01', d)
export const pick = <T,>(l: T[], d: string) => l[((dayN(d) % l.length) + l.length) % l.length]

/** In discreet mode, anything tied to the two sensitive pillars loses its wording on shared screens. */
export const veil = (m: string, text: string, what = 'Private practice') => get().settings.discreet && (m === 'alcohol' || m === 'sexual') ? what : text
export function bump(h: Habit, d: string, n: number) {
  update(s => { const l = (s.logs[h.id] ??= {}); const v = Math.max(0, n); if (v) l[d] = v; else delete l[d] })
}
export function HabitRow({ h, d, onOpen }: { h: Habit; d: string; onOpen?: () => void }) {
  const s = useStore(), n = count(s, h, d), done = doneOn(s, h, d), auto = isAuto(s, h, d), st = streak(s, h, d)
  const many = h.period === 'day' && h.target > 1, name = veil(h.module, h.name)
  const sub = h.period === 'day' ? (many ? `${n} of ${h.target} today` : '') : `${periodCount(s, h, d)} of ${h.target} this ${h.period}`
  const run = st > 1 ? `${st} ${h.period}s kept` : ''
  const tap = () => { if (auto) return toast('Completed from what you logged. Edit that entry to change it.'); bump(h, d, many ? (done ? 0 : n + 1) : done ? 0 : 1) }
  const body = <span className="grow"><span className="t">{name}</span>{(sub || run) && <span className="s">{[sub, run].filter(Boolean).join(' · ')}</span>}</span>
  return <li className={'row start' + (done ? ' done' : '')} style={{ gap: 6 }}><Tick on={done} label={many ? `${name}, add one` : name} disabled={auto} onClick={tap} />
    {onOpen ? <button className="item" onClick={onOpen}>{body}<span className="faint"><Icon n="next" /></span></button> : <div className="item">{body}</div>}</li>
}

export const MORNING: Field[] = [
  { k: 'mood', label: 'How is your mind this morning?', type: 'scale', max: 5, req: true, ends: ['Heavy', 'Clear'] }, { k: 'energy', label: 'And your energy?', type: 'scale', max: 5, req: true, ends: ['Empty', 'Full'] },
  { k: 'intention', label: 'If today goes well, what will you have done?', req: true, ph: 'One thing' }, { k: 'obstacle', label: 'What might get in the way, and how will you meet it?', type: 'area' }]
const EVENING: Field[] = [
  { k: 'mood', label: 'How are you ending the day?', type: 'scale', max: 5, req: true, ends: ['Heavy', 'At peace'] }, { k: 'well', label: 'What did you do well?', type: 'area', req: true },
  { k: 'improve', label: 'What would you do differently?', type: 'area' }, { k: 'gratitude', label: 'What are you grateful for?', type: 'area' }]
export function CheckIn({ kind, d, onClose }: { kind: 'morning' | 'evening'; d: string; onClose: () => void }) {
  const s = useStore(), tracking = kind === 'evening' && s.alcohol.status === 'active' && s.profile.modules.includes('alcohol')
  const fields: Field[] = kind === 'morning' ? MORNING : tracking ? [...EVENING, { k: 'alcohol', label: s.settings.discreet ? 'Did today go to plan?' : 'Alcohol today', type: 'chips', options: s.settings.discreet ? [['free', 'Yes'], ['drank', 'Not quite']] : [['free', 'Alcohol-free'], ['drank', 'I had a drink']] }] : EVENING
  const f = useForm(fields, s.checkins[d]?.[kind])
  const m = s.checkins[d]?.morning
  return <Sheet title={kind === 'morning' ? 'Morning check-in' : 'Evening reflection'} onClose={onClose} dirty={f.dirty}><form className="stack" noValidate onSubmit={e => {
    e.preventDefault(); const o = f.submit(); if (!o) return
    const { alcohol, ...rest } = o
    update(s => { (s.checkins[d] ??= {})[kind] = { ...rest, ts: Date.now() } as any })
    onClose()
    if (alcohol === 'drank') go('alcohol-lapse'); else toast(kind === 'morning' ? 'Begin well.' : 'The day is closed. Rest.')
  }}>{kind === 'evening' && m && <p className="soft">This morning you set out to: <i className="serif" style={{ fontSize: 20 }}>{m.intention}</i></p>}
    <Fields fields={fields} v={f.v} set={f.set} errs={f.errs} /><button className="btn gold full">{kind === 'morning' ? 'Begin the day' : 'Close the day'}</button></form></Sheet>
}

const MISSION: Field[] = [{ k: 'focus', label: 'Today’s one-line mission', ph: 'Finish the proposal before noon' }]
function MissionEdit({ d, onClose }: { d: string; onClose: () => void }) {
  const cur = missionFor(get(), d), f = useForm(MISSION, cur), [items, setItems] = useState<Task[]>(cur.items), [t, setT] = useState(''), [touched, touch] = useState(false)
  const add = () => { if (t.trim()) { setItems([...items, { id: uid(), text: t.trim(), module: 'core', route: '' }]); setT(''); touch(true) } }
  return <Sheet title="Daily mission" onClose={onClose} dirty={f.dirty || touched || !!t}><div className="stack">
    <Fields fields={MISSION} v={f.v} set={f.set} errs={f.errs} />
    <ul className="list">{items.map(i => <li key={i.id} className="item"><span className="t grow">{i.text}</span><button className="icon" aria-label={`Remove ${i.text}`} onClick={() => { setItems(items.filter(x => x !== i)); touch(true) }}><Icon n="x" /></button></li>)}</ul>
    <form className="ask" onSubmit={e => { e.preventDefault(); add() }}><input aria-label="Add a task" placeholder="Add a task" value={t} onChange={e => setT(e.target.value)} /><button className="btn">Add</button></form>
    <button className="btn gold full" onClick={() => { const l = t.trim() ? [...items, { id: uid(), text: t.trim(), module: 'core' as const, route: '' }] : items; update(s => { s.missions[d] = { focus: f.v.focus.trim(), items: l } }); onClose(); toast('Mission set') }}>Save mission</button>
  </div></Sheet>
}
function ScoreSheet({ d, onClose }: { d: string; onClose: () => void }) {
  const s = useStore(), x = dayScore(s, d)
  return <Sheet title="How today’s score is made" onClose={onClose}><div className="stack"><p className="soft">Each item counts by the importance you gave it, and items in your focus pillars count half as much again. One missed item costs only its own share. Weekly habits count when you do them, or when time is running out.</p>
    <div className="stack tight">{x?.parts.map((p, i) => <div className="hbar" key={i}><div className="row"><span>{p.label}</span><span className="num soft">{Math.round(p.got * 10) / 10} of {p.of}</span></div><Bar v={p.got / p.of} label={p.label} /></div>)}</div>
    <a className="btn" href="#preferences" onClick={onClose}>Change the weights</a></div></Sheet>
}

export function Today() {
  const s = useStore(), d = useToday(), [open, setOpen] = useState<'morning' | 'evening' | 'mission' | 'score' | null>(null)
  const on = (m: ModuleId) => s.profile.modules.includes(m), secret = s.settings.discreet
  const hr = new Date().getHours(), sc = dayScore(s, d), c = s.checkins[d], ms = missionFor(s, d), so = sober(s, d)
  const l30 = range(addDays(d, -29), d).map(x => dayScore(s, x)?.score ?? null)
  const ws = weekStart(d), week = range(ws, addDays(ws, 6)), au = autoDates(s)
  const wk = (k: keyof typeof au) => week.reduce((a, x) => a + (au[k].get(x) ?? 0), 0)
  const mins = (c: string) => recs(s, c).filter(r => r.date >= ws && r.date <= d).reduce((a, r) => a + (r.minutes || 0), 0)
  const pn = s.programme ? diff(s.programme.start, d) : -1, phase = PHASES.filter(p => p.from <= pn).at(-1)
  const hs = liveHabits(s).filter(h => activeOn(h, d)), ordered = [...hs].sort((a, b) => +doneOn(s, a, d) - +doneOn(s, b, d) || +due(s, b, d) - +due(s, a, d) || b.weight - a.weight)
  const toggle = (id: string) => update(s => { const m = structuredClone(missionFor(s, d)); m.items = m.items.map(i => i.id === id ? { ...i, done: !i.done } : i); s.missions[d] = m })
  const ask = !c?.morning && hr < 17 ? 'morning' : !c?.evening && hr >= 17 ? 'evening' : null
  const q = pick(STOIC, d), all = insights(s), ins = all.find(x => x.id !== 'sober') ?? all[0], rec = recovery(s, d), mo = money(s, d.slice(0, 7) + '-01', d), avg = avgScore(s, ws, d), next = so && MILESTONES.find(m => m.d > so.run)
  const po = on('sexual') && s.sexual.porn ? abstain(s, 'pornography', d) : null, re = on('sexual') && s.sexual.retention ? abstain(s, 'ejaculation', d) : null
  const greet = hr < 5 ? 'Still up' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'
  return <div className="stack">
    <div className="hero"><Head title={`${greet}, ${s.profile.name}`} sub={fmtLong(d) + (pn >= 0 && pn < 30 ? ` · Day ${pn + 1} of 30, ${phase!.name.toLowerCase()}` : '')} right={<a className="icon" href="#preferences" aria-label="Preferences"><Icon n="gear" /></a>} />
      <div className="fig"><button onClick={() => setOpen('score')} aria-label={`Discipline score today ${sc?.score ?? 0}. See how it is made.`}><span className="big">{sc?.score ?? 0}</span><span className="soft small" style={{ paddingBottom: 4 }}>Discipline today{avg !== null && <><br />{Math.round(avg)} average this week</>}</span></button></div>
      <Ridge vals={l30} label={`Discipline score over 30 days, today ${sc?.score ?? 0}`} />
    </div>
    {ask && <section className="card row"><div className="grow"><h2>{ask === 'morning' ? 'Morning check-in' : 'Evening reflection'}</h2><p className="soft small">{ask === 'morning' ? 'Two minutes to choose the day.' : 'Look back plainly, then let it go.'}</p></div><button className="btn gold" onClick={() => setOpen(ask)}>{ask === 'morning' ? 'Begin' : 'Reflect'}</button></section>}
    <div className="cols wide"><div className="stack">
      <Card title={ms.focus || 'Daily mission'} right={<button className="link" onClick={() => setOpen('mission')}>Edit</button>}>
        {c?.morning?.intention && <p className="soft" style={{ marginBottom: 6 }}>Intention: {c.morning.intention}</p>}
        {ms.items.length ? <ul className="list">{ms.items.map(i => ({ ...i, text: veil(i.module, i.text, 'Private task') })).map(i => <li key={i.id} className={'row start' + (i.done ? ' done' : '')} style={{ gap: 6 }}><Tick on={!!i.done} label={i.text} onClick={() => toggle(i.id)} /><div className="item"><span className="grow t">{i.text}</span></div>{i.route && !i.done && <a className="icon" href={'#' + i.route} aria-label={`Open: ${i.text}`}><Icon n="next" /></a>}</li>)}</ul>
          : <p className="empty">{pn >= 30 ? 'Your 30 days are complete. Start a new programme from Preferences, or write your own mission.' : 'Nothing set for today.'}</p>}
      </Card>
      <Card title="Habits" right={<a className="link" href="#habits">Manage</a>}>{ordered.length ? <ul className="list">{ordered.map(h => <HabitRow key={h.id} h={h} d={d} />)}</ul> : <p className="empty">No habits yet. Add one you could keep on your worst day.</p>}</Card>
    </div><div className="stack">
      {on('alcohol') && <Card title={secret ? 'Private' : 'Sobriety'} right={<a className="link" href="#alcohol">Open</a>}>
        {so ? <div className="stack tight"><div className="row start" style={{ alignItems: 'flex-end' }}><span className="big">{s.alcohol.goal === 'reduce' ? so.week : so.run}</span><span className="soft" style={{ paddingBottom: 4 }}>{secret ? 'days' : s.alcohol.goal === 'reduce' ? `alcohol-free this week, aiming for ${s.alcohol.afTarget}` : so.run === 1 ? 'day alcohol-free' : 'days alcohol-free'}</span></div>
          {next && s.alcohol.goal !== 'reduce' && <div className="stack tight"><Bar v={so.run / next.d} label="Next milestone" /><p className="soft small">{plural(next.d - so.run, 'day')} to {next.name.toLowerCase()}{so.saved > 0 && !secret ? `. About ${cash(so.saved, 0)} kept.` : ''}</p></div>}
          <p className="quote" style={{ fontSize: 20 }}>{pick(ENCOURAGE, d)}</p>
          <div className="row start wrap">{s.alcohol.goal !== 'reduce' && <button className={'btn' + (s.alcohol.pledges[d] ? '' : ' gold')} aria-pressed={!!s.alcohol.pledges[d]} onClick={() => update(s => { if (s.alcohol.pledges[d]) delete s.alcohol.pledges[d]; else s.alcohol.pledges[d] = true })}>{s.alcohol.pledges[d] ? <><Icon n="check" />Committed today</> : 'Commit to today'}</button>}<a className="btn" href="#urge">I need a moment</a></div></div>
          : <div className="stack tight"><p className="soft">{secret ? 'Not started yet.' : 'You are preparing. The counter starts when you are ready and it is safe.'}</p><a className="btn" href="#alcohol">Prepare safely</a></div>}
      </Card>}
      {ins && <Card title="Your coach noticed" right={<a className="link" href="#coach">More</a>}><h3>{secret && /alcohol|drink|craving|sexual/i.test(ins.title + ins.body) ? 'There is a private note for you' : ins.title}</h3>{!(secret && /alcohol|drink|craving|sexual/i.test(ins.title + ins.body)) && <p className="soft" style={{ marginTop: 4 }}>{ins.body}</p>}</Card>}
    </div></div>
    <div className="tiles">
      {on('physical') && <a className="tile" href="#physical"><span className="k">Training<Icon n="physical" /></span><span className="mid">{wk('workout')}</span><span className="s">{wk('workout') === 1 ? 'session' : 'sessions'} this week{rec !== null ? `, recovery ${rec}` : ''}</span></a>}
      {on('wealth') && <a className="tile" href="#wealth-career"><span className="k">Learning<Icon n="habits" /></span><span className="mid">{mins('learning')}</span><span className="s">minutes this week</span></a>}
      {on('wealth') && <a className="tile" href="#wealth"><span className="k">Wealth<Icon n="wealth" /></span><span className="mid">{cash(mo.net, 0)}</span><span className="s">net this month{mo.n ? '' : ', nothing logged'}</span></a>}
      {on('creative') && <a className="tile" href="#creative-output"><span className="k">Creative<Icon n="creative" /></span><span className="mid">{mins('output')}</span><span className="s">minutes made this week</span></a>}
      {on('spirit') && <a className="tile" href="#spirit"><span className="k">Spirit<Icon n="spirit" /></span><span className="mid">{wk('prayer') + wk('bible')}</span><span className="s">practices this week</span></a>}
      {on('stoic') && <a className="tile" href="#stoic"><span className="k">Mind<Icon n="stoic" /></span><span className="mid">{wk('stoic') + wk('meditation')}</span><span className="s">reflections and sits this week</span></a>}
      {(po || re) && <a className="tile" href="#sexual"><span className="k">{secret ? 'Private' : 'Desire'}<Icon n={secret ? 'lock' : 'sexual'} /></span><span className="mid">{(po ?? re)!.run}</span><span className="s">{secret ? 'days' : `${(po ?? re)!.run === 1 ? 'day' : 'days'} since your ${po ? 'last use' : 'start or last release'}`}</span></a>}
    </div>
    <div className="cols"><Card title="This week" right={<a className="link" href="#progress-week">Review</a>}><Chart kind="bar" name="Discipline score" h={160} min={0} max={100} pts={week.map((x, i) => ({ x: WD[i], y: dayScore(s, x)?.score ?? null }))} /></Card>
      <Card title="Today’s passage" right={on('stoic') ? <a className="link" href="#stoic">Reflect</a> : undefined}><blockquote className="quote">{q.text}</blockquote><p className="faint small" style={{ marginTop: 10 }}>After {q.who}, {q.ref}</p><p className="soft" style={{ marginTop: 10 }}>{q.ask}</p></Card></div>
    {!ask && <div className="row start wrap"><button className="btn" onClick={() => setOpen('morning')}>{c?.morning ? 'Edit' : 'Add'} morning check-in</button><button className="btn" onClick={() => setOpen('evening')}>{c?.evening ? 'Edit' : 'Write'} evening reflection</button></div>}
    {open === 'morning' || open === 'evening' ? <CheckIn kind={open} d={d} onClose={() => setOpen(null)} /> : open === 'mission' ? <MissionEdit d={d} onClose={() => setOpen(null)} /> : open === 'score' ? <ScoreSheet d={d} onClose={() => setOpen(null)} /> : null}
  </div>
}
export const modName = (m: string) => MODULES[m as ModuleId]?.short ?? 'General'
