import { useState } from 'react'
import { get, recs, saveRec, uid, update, useStore } from '../lib/store'
import { Bar, Card, Confirm, Head, InlineForm, Records, Sheet, show, Stats, store, Tabs, Tick, toast, unitOf, useToday, when, plural, type Field } from '../ui/kit'
import { Icon } from '../ui/icons'
import { Chart } from '../ui/charts'
import { autoDates, exerciseHistory, lastSets, nextLoad, recovery, vo2Cooper } from '../lib/engine'
import { addDays, fmt, range, weekStart } from '../lib/date'

type Tpl = ReturnType<typeof get>['templates'][number]
const STARTERS: { name: string; exercises: Tpl['exercises'] }[] = [
  { name: 'Full body', exercises: [['Squat', 3, 8, 40], ['Bench press', 3, 8, 40], ['Row', 3, 10, 30], ['Plank (seconds)', 3, 30, 0]] },
  { name: 'Push', exercises: [['Bench press', 4, 8, 40], ['Overhead press', 3, 8, 25], ['Dips', 3, 8, 0], ['Lateral raise', 3, 12, 6]] },
  { name: 'Pull and legs', exercises: [['Deadlift', 3, 5, 60], ['Pull-up', 3, 6, 0], ['Lunge', 3, 10, 16], ['Curl', 3, 12, 10]] },
  { name: 'No equipment', exercises: [['Press-up', 4, 10, 0], ['Bodyweight squat', 4, 15, 0], ['Split squat', 3, 10, 0], ['Plank (seconds)', 3, 40, 0]] },
].map(t => ({ name: t.name, exercises: t.exercises.map(([name, sets, reps, kg]) => ({ name, sets, reps, kg }) as any) }))
const num = (x: string) => { const n = Number(x.replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0 }

function TplEdit({ t, onClose }: { t?: Tpl; onClose: () => void }) {
  const [name, setName] = useState(t?.name ?? ''), [ex, setEx] = useState((t?.exercises ?? [{ name: '', sets: 3, reps: 8, kg: 0 }]).map(e => ({ name: e.name, sets: String(e.sets), reps: String(e.reps), kg: String(show('weight', e.kg)) }))), [err, setErr] = useState(''), [dirty, setD] = useState(false)
  const set = (i: number, k: string, v: string) => { setEx(ex.map((e, j) => j === i ? { ...e, [k]: v } : e)); setD(true) }
  const save = () => {
    const l = ex.filter(e => e.name.trim()).map(e => ({ name: e.name.trim(), sets: Math.round(num(e.sets)), reps: Math.round(num(e.reps)), kg: store('weight', num(e.kg)) }))
    if (!name.trim()) return setErr('Give the template a name.')
    if (!l.length) return setErr('Add at least one exercise.')
    if (l.some(e => e.sets < 1 || e.sets > 20 || e.reps < 1 || e.reps > 1000)) return setErr('Use 1–20 sets and at least 1 rep.')
    update(s => { const i = s.templates.findIndex(x => x.id === t?.id); const n = { id: t?.id || uid(), name: name.trim(), exercises: l }; if (i >= 0) s.templates[i] = n; else s.templates.push(n) }); onClose(); toast('Template saved')
  }
  return <Sheet title={t?.id ? 'Edit template' : 'New template'} onClose={onClose} dirty={dirty}><div className="stack"><div className="field"><label htmlFor="tn">Name</label><input id="tn" value={name} onChange={e => { setName(e.target.value); setD(true) }} placeholder="Upper body" /></div>
    {ex.map((e, i) => <fieldset key={i} className="stack tight" style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}><div className="row"><input aria-label={`Exercise ${i + 1}`} placeholder="Exercise" value={e.name} onChange={x => set(i, 'name', x.target.value)} /><button className="icon" aria-label={`Remove exercise ${i + 1}`} onClick={() => { setEx(ex.filter((_, j) => j !== i)); setD(true) }}><Icon n="x" /></button></div>
      <div className="pair" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>{([['sets', 'Sets'], ['reps', 'Reps'], ['kg', unitOf('weight')]] as const).map(([k, l]) => <label key={k} className="small soft">{l}<input inputMode="decimal" value={e[k]} onChange={x => set(i, k, x.target.value)} /></label>)}</div></fieldset>)}
    <button className="btn" onClick={() => setEx([...ex, { name: '', sets: '3', reps: '8', kg: '0' }])}><Icon n="plus" />Add exercise</button>
    {err && <p className="err" role="alert" style={{ color: '#f0a088' }}>{err}</p>}<button className="btn gold full" onClick={save}>Save template</button>
    {t?.id && <Confirm label="Delete template" ask="Delete this template? Logged workouts stay." yes="Delete" run={() => { update(s => { s.templates = s.templates.filter(x => x.id !== t.id) }); onClose() }} />}</div></Sheet>
}
function begin(t: Tpl) {
  const s = get()
  update(x => { x.active = { template: t.id, name: t.name, started: Date.now(), exercises: t.exercises.map(e => { const n = nextLoad(s, e); return { name: e.name, target: e.reps, sets: Array.from({ length: e.sets }, () => ({ kg: n.kg, reps: e.reps, done: false })) } }) } })
}
function Session() {
  const s = useStore(), a = s.active!, d = useToday(), n = a.exercises.reduce((x, e) => x + e.sets.filter(y => y.done).length, 0)
  const set = (i: number, j: number, p: any) => update(x => { Object.assign(x.active!.exercises[i].sets[j], p) })
  const finish = () => {
    const ex = a.exercises.map(e => ({ name: e.name, target: e.target, sets: e.sets.filter(x => x.done).map(({ kg, reps }) => ({ kg, reps })) })).filter(e => e.sets.length)
    if (!ex.length) return toast('Tick at least one set first.')
    const prs = ex.filter(e => { const b = Math.max(0, ...exerciseHistory(s, e.name).map(x => x[1])), t = Math.max(...e.sets.map(x => x.kg ? x.kg * (x.reps <= 1 ? x.reps : 1 + x.reps / 30) : x.reps)); return b > 0 && t > b + 1e-6 }).map(e => e.name)
    saveRec('workouts', { date: d, title: a.name, template: a.template, minutes: Math.min(300, Math.max(1, Math.round((Date.now() - a.started) / 6e4))), exercises: ex, prs })
    update(x => { x.active = null }); toast(prs.length ? `New best: ${prs.join(', ')}` : 'Workout saved')
  }
  return <Card title={a.name} right={<span className="soft num">{n} sets done</span>}><div className="stack">{a.exercises.map((e, i) => { const l = lastSets(s, e.name); return <fieldset key={i} className="stack tight" style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}><legend className="sr">{e.name}</legend><div className="row"><h3>{e.name}</h3><span className="faint small">{l ? `Last: ${l.sets.map(x => `${x.kg ? show('weight', x.kg) + '×' : ''}${x.reps}`).join(', ')}` : `Target ${e.target} reps`}</span></div>
    {e.sets.map((x, j) => <div className="row" key={j} style={{ gap: 8 }}><span className="faint num" style={{ width: 14 }}>{j + 1}</span><div className="unit grow"><SetNum label={`${e.name} set ${j + 1} weight`} v={show('weight', x.kg)} set={v => set(i, j, { kg: store('weight', v) })} /><span>{unitOf('weight')}</span></div><div className="unit grow"><SetNum label={`${e.name} set ${j + 1} reps`} v={x.reps} set={v => set(i, j, { reps: Math.round(v) })} /><span>reps</span></div><div style={{ paddingLeft: 10 }}><Tick on={x.done} label={`${e.name} set ${j + 1} done`} onClick={() => set(i, j, { done: !x.done })} /></div></div>)}
    <button className="link" onClick={() => update(z => { const q = z.active!.exercises[i].sets; q.push({ ...(q.at(-1) ?? { kg: 0, reps: e.target }), done: false }) })}><Icon n="plus" />Add set</button></fieldset> })}
    <button className="btn gold full" onClick={finish}>Finish workout</button><Confirm label="Discard session" ask="Discard this session without saving it?" yes="Discard" run={() => update(x => { x.active = null })} /></div></Card>
}
function SetNum({ v, set, label }: { v: number; set: (n: number) => void; label: string }) {
  const [t, setT] = useState<string | null>(null)
  return <input aria-label={label} inputMode="decimal" value={t ?? String(v)} onFocus={e => { setT(String(v)); e.target.select() }} onChange={e => { setT(e.target.value); if (e.target.value !== '') set(num(e.target.value)) }} onBlur={() => setT(null)} />
}
function Train() {
  const s = useStore(), d = useToday(), [ed, setEd] = useState<Tpl | 'new' | null>(null), [ex, setEx] = useState(''), [rec, setRec] = useState<any>(null)
  const w = [...recs(s, 'workouts')].sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts), names = [...new Set(w.flatMap(x => x.exercises.map((e: any) => e.name)))] as string[], cur = names.includes(ex) ? ex : names[0]
  const vol = (r: any) => r.exercises.reduce((a: number, e: any) => a + e.sets.reduce((b: number, x: any) => b + x.kg * x.reps, 0), 0)
  const h = cur ? exerciseHistory(s, cur) : [], loaded = cur ? w.some(x => x.exercises.some((e: any) => e.name === cur && e.sets.some((y: any) => y.kg))) : false
  const wk = Array.from({ length: 8 }, (_, i) => addDays(weekStart(d), -7 * (7 - i))), wo = autoDates(s).workout
  return <div className="cols"><div className="stack">{s.active ? <Session /> : <Card title="Start a session" right={<button className="link" onClick={() => setEd('new')}><Icon n="plus" />Template</button>}>
    {s.templates.length ? <ul className="list">{s.templates.map(t => <li key={t.id} style={{ padding: '14px 0' }} className="stack tight"><div className="row"><button className="grow" onClick={() => setEd(t)}><h3>{t.name}</h3><span className="link" style={{ minHeight: 0 }}>Edit</span></button><button className="btn gold" onClick={() => begin(t)}>Start</button></div>
      <div className="small soft">{t.exercises.map(e => { const n = nextLoad(s, e); return <div key={e.name}>{e.name}: {e.sets}×{e.reps}{n.kg ? ` at ${show('weight', n.kg)} ${unitOf('weight')}` : ''} <span className="faint">{lastSets(s, e.name) ? n.why : ''}</span></div> })}</div></li>)}</ul>
      : <div className="stack tight"><p className="soft">Choose a starting point, then change anything you like. The weights are placeholders: begin lighter than you think.</p>{STARTERS.map(t => <button key={t.name} className="item card" onClick={() => setEd({ id: '', ...t })}><span className="grow"><span className="t">{t.name}</span><span className="s">{t.exercises.map(e => e.name).join(', ')}</span></span><Icon n="next" /></button>)}</div>}</Card>}
    <Card title="Workout history">{w.length ? <ul className="list">{w.slice(0, 12).map(r => <li key={r.id}><button className="item" onClick={() => setRec(r)}><span className="grow"><span className="t">{r.title}{r.prs?.length ? <span className="pill" style={{ marginLeft: 8 }}>New best</span> : ''}</span><span className="s">{when(r)} · {plural(r.exercises.length, 'exercise')}, {r.minutes} min</span></span><span className="v soft">{vol(r) ? `${Math.round(show('weight', vol(r), 0)).toLocaleString('en-GB')} ${unitOf('weight')}` : ''}</span></button></li>)}</ul> : <p className="empty">Finished sessions appear here.</p>}</Card></div>
    <div className="stack"><Card title="Progressive overload">{cur ? <div className="stack tight"><select aria-label="Exercise" value={cur} onChange={e => setEx(e.target.value)}>{names.map(n => <option key={n}>{n}</option>)}</select><p className="faint small">{loaded ? `Estimated one-rep max, ${unitOf('weight')}` : 'Best set, reps'}</p><Chart name={cur} pts={h.map(([x, y]) => ({ x: fmt(x), y: loaded ? show('weight', y) : y }))} /></div> : <p className="empty">Log a session to see each lift climb.</p>}</Card>
      <Card title="Sessions per week"><Chart kind="bar" name="Sessions" min={0} h={150} pts={wk.map(x => ({ x: fmt(x), y: range(x, addDays(x, 6)).reduce((a, q) => a + (wo.get(q) ?? 0), 0) }))} /></Card>
      <Records c="milestones" title="Fitness milestones" noun="milestone" fields={[{ k: 'title', label: 'Milestone', req: true, ph: 'Ten strict pull-ups' }, { k: 'status', label: 'Status', type: 'chips', req: true, def: 'Working on it', options: ['Working on it', 'Achieved'] }]} row={r => ({ t: r.title, s: `${r.status} · ${when(r)}` })} empty="Choose one concrete thing your body will be able to do." /></div>
    {ed && <TplEdit t={ed === 'new' ? undefined : ed} onClose={() => setEd(null)} />}
    {rec && <Sheet title={rec.title} onClose={() => setRec(null)}><div className="stack"><p className="soft">{when(rec)}, {rec.minutes} minutes</p>{rec.exercises.map((e: any) => <div key={e.name}><h3>{e.name}</h3><p className="soft num">{e.sets.map((x: any) => x.kg ? `${show('weight', x.kg)} ${unitOf('weight')} × ${x.reps}` : `${x.reps} reps`).join(', ')}</p></div>)}<Confirm label="Delete workout" ask="Delete this workout?" yes="Delete" run={() => { update(s => { s.records.workouts = recs(s, 'workouts').filter(x => x.id !== rec.id) }); setRec(null) }} /></div></Sheet>}
  </div>
}
export function Body({ tab }: { tab: string }) {
  const s = useStore(), d = useToday(), nt = s.nutrition[d] ?? { water: 0, protein: 0, kcal: 0 }, sl = s.sleep[d]
  const add = (k: 'water' | 'protein' | 'kcal', n: number) => update(s => { const x = (s.nutrition[d] ??= { water: 0, protein: 0, kcal: 0 }); x[k] = Math.max(0, x[k] + n) })
  const c = [...recs(s, 'cardio')].sort((a, b) => a.date.localeCompare(b.date)), ms = [...recs(s, 'measures')].sort((a, b) => a.date.localeCompare(b.date)), v2 = [...recs(s, 'vo2')].sort((a, b) => a.date.localeCompare(b.date))
  const l14 = range(addDays(d, -13), d), l30 = range(addDays(d, -29), d), wks = Array.from({ length: 8 }, (_, i) => addDays(weekStart(d), -7 * (7 - i)))
  const [m, setM] = useState('weight'), M: [string, string, 'weight' | 'len' | ''][] = [['weight', 'Weight', 'weight'], ['waist', 'Waist', 'len'], ['chest', 'Chest', 'len'], ['arm', 'Arm', 'len'], ['thigh', 'Thigh', 'len'], ['fat', 'Body fat %', '']]
  const mt = M.find(x => x[0] === m)!, sv = (k: 'weight' | 'len' | '', v: number) => k ? show(k, v) : v
  const rs = l30.map(x => s.sleep[x]?.hours).filter(Boolean)
  return <><Head title="Physical excellence" sub="Train, eat, sleep. Repeat with patience." />
    <Tabs page="physical" cur={tab || 'train'} tabs={[['train', 'Strength'], ['cardio', 'Cardio and VO₂ max'], ['fuel', 'Food and water'], ['recovery', 'Sleep'], ['measures', 'Measurements']]} />
    {(tab === '' || tab === 'train') && <Train />}
    {tab === 'cardio' && <div className="cols"><div className="stack"><Records c="cardio" title="Cardio" noun="session" fields={[{ k: 'title', label: 'Type', type: 'chips', req: true, options: ['Run', 'Walk', 'Cycle', 'Row', 'Swim', 'Football', 'Other'] }, { k: 'minutes', label: 'Time', type: 'num', req: true, min: 1, max: 1440, unit: 'min', half: true }, { k: 'dist', label: 'Distance', type: 'dist', min: 0, max: 1000, half: true }, { k: 'hr', label: 'Average heart rate', type: 'num', min: 30, max: 240, unit: 'bpm' }, { k: 'effort', label: 'Effort', type: 'scale', max: 10, ends: ['Easy', 'All out'] }, { k: 'text', label: 'Notes', type: 'area' }]}
        row={r => ({ t: r.title, s: [when(r), `${r.minutes} min`, r.dist && `${(() => { const p = r.minutes / show('dist', r.dist, 6); return `${Math.floor(p)}:${String(Math.floor(p * 60 % 60)).padStart(2, '0')}` })()} per ${unitOf('dist')}`].filter(Boolean).join(' · '), v: r.dist ? `${show('dist', r.dist)} ${unitOf('dist')}` : undefined })} empty="Log a run, ride or walk." />
      <Card title="Minutes per week"><Chart kind="bar" name="Cardio minutes" min={0} pts={wks.map(x => ({ x: fmt(x), y: c.filter(r => r.date >= x && r.date <= addDays(x, 6)).reduce((a, r) => a + r.minutes, 0) }))} /><p className="note">General health guidance for adults is at least 150 minutes of moderate activity a week.</p></Card></div>
      <div className="stack"><Card title="VO₂ max"><Chart name="VO₂ max, ml/kg/min" pts={v2.map(r => ({ x: fmt(r.date), y: +r.value.toFixed(1) }))} /></Card>
        <Card title="Estimate it: 12-minute run"><p className="soft" style={{ marginBottom: 14 }}>Warm up, then cover as much ground as you can in twelve minutes. This is a hard effort: if you are new to exercise or have a heart condition, ask a doctor first.</p><InlineForm fields={[{ k: 'm', label: 'Distance covered', type: 'num', req: true, min: 800, max: 5000, unit: 'metres' }]} label="Save estimate" onSave={o => { const v = vo2Cooper(o.m); saveRec('vo2', { value: v, title: 'Cooper test', text: `${o.m} m` }); toast(`Estimated VO₂ max ${v.toFixed(1)}`) }} /></Card>
        <Records c="vo2" title="Readings" noun="reading" fields={[{ k: 'value', label: 'VO₂ max', type: 'num', req: true, min: 10, max: 95, unit: 'ml/kg' }, { k: 'title', label: 'Source', def: 'Watch', ph: 'Watch, lab, test' }]} row={r => ({ t: r.title || 'Reading', s: when(r), v: r.value.toFixed(1) })} empty="Copy a reading from your watch, or use the test." /></div></div>}
    {tab === 'fuel' && <div className="cols"><Card title="Today">{([['water', 'Water', 'ml', [250, 500]], ['protein', 'Protein', 'g', [10, 30]], ['kcal', 'Energy', 'kcal', [100, 500]]] as const).map(([k, l, u, q]) => <div key={k} className="stack tight" style={{ paddingBottom: 18 }}><div className="row"><h3>{l}</h3><span className="num soft"><b style={{ color: 'var(--ink)' }}>{nt[k].toLocaleString('en-GB')}</b> of {s.targets[k].toLocaleString('en-GB')} {u}</span></div><Bar v={nt[k] / s.targets[k]} label={l} /><div className="row start">{q.map(n => <button key={n} className="btn" onClick={() => add(k, n)} aria-label={`Add ${n} ${u} of ${l.toLowerCase()}`}>+{n}</button>)}<button className="btn" disabled={!nt[k]} onClick={() => add(k, -q[0])} aria-label={`Remove ${q[0]} ${u} of ${l.toLowerCase()}`}>−{q[0]}</button></div></div>)}</Card>
      <div className="stack"><Card title="Water, last 14 days"><Chart kind="bar" name="Water, ml" min={0} target={s.targets.water} pts={l14.map(x => ({ x: fmt(x), y: s.nutrition[x]?.water ?? null }))} /></Card><Card title="Protein, last 14 days"><Chart kind="bar" name="Protein, g" min={0} target={s.targets.protein} pts={l14.map(x => ({ x: fmt(x), y: s.nutrition[x]?.protein ?? null }))} /></Card>
        <Card title="Targets"><InlineForm keep init={s.targets} fields={[{ k: 'water', label: 'Water', type: 'num', req: true, min: 500, max: 8000, unit: 'ml' }, { k: 'protein', label: 'Protein', type: 'num', req: true, min: 20, max: 400, unit: 'g' }, { k: 'kcal', label: 'Energy', type: 'num', req: true, min: 1200, max: 8000, unit: 'kcal' }]} label="Save targets" onSave={o => { update(s => { Object.assign(s.targets, o) }); toast('Targets saved') }} /></Card></div></div>}
    {tab === 'recovery' && <div className="cols"><Card title={sl ? 'Last night' : 'How did you sleep?'}><InlineForm key={d} keep init={sl} fields={[{ k: 'hours', label: 'Hours slept', type: 'num', req: true, min: 0, max: 24, unit: 'hours' }, { k: 'quality', label: 'Quality', type: 'scale', max: 5, req: true, ends: ['Poor', 'Deep'] }, { k: 'soreness', label: 'Muscle soreness', type: 'scale', max: 5, req: true, ends: ['None', 'Severe'] }, { k: 'rhr', label: 'Resting heart rate', type: 'num', min: 25, max: 150, unit: 'bpm' }]} onSave={o => { update(s => { s.sleep[d] = o }); toast('Sleep saved') }} /></Card>
      <div className="stack"><Card title="Recovery"><Stats items={[['Today', recovery(s, d) ?? '–'], ['30-day sleep', rs.length ? (rs.reduce((a, b) => a + b, 0) / rs.length).toFixed(1) + ' h' : '–']]} /><p className="note">Half from hours against your target, the rest from quality and soreness. A rough guide for choosing hard or easy, not a medical measure.</p></Card>
        <Card title="Hours, last 30 days"><Chart kind="bar" name="Hours slept" min={0} target={s.targets.sleep} pts={l30.map(x => ({ x: fmt(x), y: s.sleep[x]?.hours ?? null }))} /></Card>
        <Card title="Sleep target"><InlineForm keep init={s.targets} fields={[{ k: 'sleep', label: 'Hours a night', type: 'num', req: true, min: 5, max: 11, unit: 'hours' }]} onSave={o => { update(s => { s.targets.sleep = o.sleep }); toast('Target saved') }} /></Card></div></div>}
    {tab === 'measures' && <div className="cols"><Card title={mt[1]} right={<select aria-label="Measurement" style={{ width: 'auto' }} value={m} onChange={e => setM(e.target.value)}>{M.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}><Chart name={mt[1]} pts={ms.filter(r => r[m] !== undefined).map(r => ({ x: fmt(r.date), y: sv(mt[2], r[m]) }))} /><p className="note">Weight moves daily with water and food. Look at the month, not the morning.</p></Card>
      <Records c="measures" title="Entries" noun="measurement" fields={[...M.map(([k, l, t]) => ({ k, label: l, type: t || 'num', min: 1, max: k === 'weight' ? 900 : k === 'fat' ? 70 : 300, unit: k === 'fat' ? '%' : undefined, half: true } as Field)), { k: 'date', label: 'Date', type: 'date', req: true, def: () => d }]} row={r => ({ t: M.filter(([k]) => r[k] !== undefined).map(([k, l, t]) => `${l.replace(' %', '')} ${sv(t, r[k])}${t ? ' ' + unitOf(t) : '%'}`).join(', ') || 'Empty entry', s: when(r) })} empty="Start with weight and waist." /></div>}
  </>
}
