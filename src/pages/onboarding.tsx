import { useMemo, useState } from 'react'
import { blank, get, replaceAll, uid, update } from '../lib/store'
import { Fields, go, toForm, validate, Tick, type Field } from '../ui/kit'
import { Icon } from '../ui/icons'
import { EMERGENCY, MODULES, MODULE_IDS, URGENT, WITHDRAWAL } from '../lib/content'
import { focusModules, makeProgramme, PHASES, risk, starterHabits } from '../lib/engine'
import type { Assessment, ModuleId, State } from '../lib/types'
import { today } from '../lib/date'
import { isInstalled, isIOS, PREVIEW } from '../lib/platform'

export const CURRENCIES: [string, string][] = [['GBP', 'GBP £'], ['EUR', 'EUR €'], ['USD', 'USD $'], ['CAD', 'CAD $'], ['AUD', 'AUD $'], ['NZD', 'NZD $'], ['ZAR', 'ZAR R'], ['NGN', 'NGN ₦'], ['GHS', 'GHS ₵'], ['KES', 'KES KSh'], ['INR', 'INR ₹'], ['CHF', 'CHF'], ['AED', 'AED'], ['JMD', 'JMD $']]
export const ASSESS: Field[] = [
  { k: 'daysPerWeek', label: 'How many days a week do you usually drink?', type: 'select', req: true, options: [['0', 'Less than once a week'], ['1', '1 day'], ['2', '2 days'], ['3', '3 days'], ['4', '4 days'], ['5', '5 days'], ['6', '6 days'], ['7', 'Every day']], hint: 'If you have already stopped, answer for your last few months of drinking.' },
  { k: 'drinks', label: 'On a day you drink, how many drinks?', type: 'num', req: true, min: 0, max: 80, unit: 'drinks', hint: 'One drink is roughly a small beer, a small glass of wine or a single large measure of spirits.' },
  { k: 'morning', label: 'Do you ever drink in the morning, or to steady yourself?', type: 'chips', req: true, options: [['never', 'Never'], ['sometimes', 'Sometimes'], ['often', 'Often']] },
  { k: 'withdrawal', label: 'When you have cut down or stopped, have you had any of these?', type: 'multi', options: WITHDRAWAL, hint: 'Choose all that apply. Leave empty if none.' },
  { k: 'seizures', label: 'Have you ever had a seizure or fit when stopping?', type: 'chips', req: true, options: [['no', 'No'], ['yes', 'Yes']] },
  { k: 'detox', label: 'Have you ever needed a medically supervised detox?', type: 'chips', req: true, options: [['no', 'No'], ['yes', 'Yes']] },
  { k: 'now', label: 'Are any of these happening right now?', type: 'multi', options: URGENT, hint: 'Leave empty if none.' },
]
export const toAssessment = (o: any): Assessment => ({ ...o, daysPerWeek: +o.daysPerWeek, seizures: o.seizures === 'yes', detox: o.detox === 'yes', date: today() })
export const fromAssessment = (a: Assessment | null) => a ? { ...a, daysPerWeek: String(a.daysPerWeek), seizures: a.seizures ? 'yes' : 'no', detox: a.detox ? 'yes' : 'no' } : undefined

export function RiskResult({ a }: { a: Assessment }) {
  const r = risk(a)!
  if (r === 'urgent') return <div className="warnbox stack tight" role="alert"><h2>Get medical help now</h2><p>You told us something is happening right now that can be life-threatening.</p><p><b>{EMERGENCY}</b></p><p>Do not wait for it to pass and do not stay alone. Tell them how much you usually drink and when you last drank.</p></div>
  if (r === 'low') return <div className="card stack tight"><h2>No strong warning signs</h2><p className="soft">Your answers do not suggest a high risk of withdrawal. This is a guide, not a diagnosis. If you feel shaky, sweaty, confused or unwell after stopping, get medical help straight away.</p></div>
  return <div className="warnbox stack tight"><h2>{r === 'high' ? 'Please speak to a doctor before you stop' : 'Check with a doctor before you stop'}</h2>
    <p>Your answers suggest your body {r === 'high' ? 'may' : 'might'} have come to depend on alcohol. If so, stopping suddenly can cause dangerous withdrawal, including seizures. With medical support it can be done safely.</p>
    <p>Until you have had advice, do not stop abruptly. ASCEND will not give you a detox or tapering schedule, because that needs someone who can examine you.</p>
    <p><b>Emergency signs:</b> {URGENT.slice(0, 4).join('; ').toLowerCase()}. {EMERGENCY}</p></div>
}
export function InstallHint() {
  if (PREVIEW || isInstalled() || !isIOS()) return null
  return <div className="card stack tight"><h2>Add ASCEND to your Home Screen first</h2><p className="soft">iPhone keeps the installed app’s records separate from Safari’s, so do this before you begin.</p>
    <ol className="stack tight"><li className="row start"><Icon n="share" /><span>Tap Share in Safari’s toolbar</span></li><li className="row start"><Icon n="plus" /><span>Choose “Add to Home Screen”</span></li><li className="row start"><Icon n="core" /><span>Open ASCEND from the new icon</span></li></ol></div>
}

type Step = { id: string; title: string; sub?: string; fields?: Field[] }
export function Onboarding() {
  const [v, setV] = useState<any>(() => {
    const loc = navigator.language || '', cur = loc.endsWith('US') ? 'USD' : /-(IE|DE|FR|ES|IT|NL|BE|PT)$/.test(loc) ? 'EUR' : loc.endsWith('CA') ? 'CAD' : loc.endsWith('AU') ? 'AUD' : loc.endsWith('ZA') ? 'ZAR' : loc.endsWith('NG') ? 'NGN' : loc.endsWith('IN') ? 'INR' : 'GBP'
    return { units: loc.endsWith('US') ? 'imperial' : 'metric', currency: cur, minutes: '30', modules: [], priorities: [], withdrawal: [], now: [], sexgoals: [], values: [], name: '', age: '', career: '', money: '', purpose: '', reasons: '', cost: '', lastDrink: '', drinks: '', intention: '', start: '' }
  })
  const [i, setI] = useState(0), [errs, setErrs] = useState<any>({}), [off, setOff] = useState<Set<number>>(new Set())
  const m: ModuleId[] = v.modules, has = (x: ModuleId) => m.includes(x)
  const a = has('alcohol') && v.morning && v.seizures && v.detox && v.daysPerWeek ? toAssessment({ ...v, drinks: Number(v.drinks) || 0 }) : null
  const r = risk(a)
  const steps: Step[] = [
    { id: 'hi', title: '' },
    { id: 'you', title: 'About you', sub: 'Used only to size your programme.', fields: [
      { k: 'name', label: 'What should we call you?', req: true, ph: 'First name' },
      { k: 'age', label: 'Your age', type: 'num', req: true, int: true, min: 18, max: 110, half: true, check: () => undefined }, { k: 'units', label: 'Units', type: 'select', half: true, req: true, options: [['metric', 'kg, km'], ['imperial', 'lb, miles']] },
      { k: 'fitness', label: 'Current fitness', type: 'chips', req: true, options: [['new', 'Starting out'], ['some', 'Fairly active'], ['fit', 'Training regularly']] },
      { k: 'minutes', label: 'Time you can give each day', type: 'chips', req: true, options: [['15', '15 min'], ['30', '30 min'], ['60', '1 hour'], ['90', '90 min or more']] },
      { k: 'currency', label: 'Currency', type: 'select', req: true, options: CURRENCIES }] },
    { id: 'pillars', title: 'Choose your pillars', sub: 'Only what you want to use. You can switch any of them on or off later.', fields: [
      { k: 'modules', label: 'Which parts of life do you want here?', type: 'multi', req: true, options: MODULE_IDS.map(x => [x, MODULES[x].name]) }] },
    { id: 'focus', title: 'Where to begin', sub: 'Trying to change everything at once usually changes nothing. Choose up to three to focus on for 30 days.', fields: [
      { k: 'priorities', label: 'Your focus', type: 'multi', req: true, options: m.map(x => [x, MODULES[x].name]), check: x => x.length > 3 ? 'Choose three at most.' : undefined }] },
    ...(has('alcohol') ? [
      { id: 'alc', title: 'You and alcohol', sub: 'Confidential, and stored only on this device. Honest answers keep you safe: for some people, stopping suddenly is dangerous.', fields: [
        { k: 'goal', label: 'What would you like?', type: 'chips', req: true, options: [['quit', 'Stop drinking'], ['maintain', 'Stay alcohol-free'], ['reduce', 'Drink less']] } as Field, ...ASSESS] },
      { id: 'risk', title: 'What your answers suggest', fields: r === 'urgent' ? [] : [
        { k: 'start', label: v.goal === 'reduce' ? 'Where are you now?' : 'Have you already stopped?', type: 'chips', req: true, options: v.goal === 'reduce'
          ? [...(r === 'low' ? [['now', 'Start tracking today'] as [string, string]] : []), ['not', r === 'low' ? 'Not yet' : 'I will get advice first']]
          : [['yes', 'Yes, I have stopped'], ...(r === 'low' ? [['now', 'I am starting today'] as [string, string]] : []), ['not', r === 'low' ? 'Not yet' : 'Not yet. I will get advice first']] },
        { k: 'lastDrink', label: 'Date of your last drink', type: 'date', req: true, show: (x: any) => x.start === 'yes' },
        { k: 'cost', label: 'Average cost of one drink', type: 'num', min: 0, max: 10000, unit: v.currency, hint: 'Used to work out what you keep. Leave empty to skip.' },
        { k: 'reasons', label: 'Why does this matter to you?', type: 'area', ph: 'One reason per line. These come back to you in hard moments.' }] as Field[] }] : []),
    ...(has('sexual') ? [{ id: 'sex', title: 'Sexual discipline', sub: 'Desire is normal and healthy. Choose goals that are yours; none is required, and no goal here is a measure of your worth.', fields: [
      { k: 'sexgoals', label: 'What would you like to track?', type: 'multi', options: [['porn', 'Time without pornography'], ['retention', 'Semen retention'], ['mast', 'Masturbation habits']], hint: 'Leave empty to use only the journal and urge tools.' },
      { k: 'intention', label: 'What do you hope this gives you?', type: 'area', ph: 'More presence with my partner, better focus…' }] as Field[] }] : []),
    ...(has('wealth') ? [{ id: 'wealth', title: 'Work and money', fields: [
      { k: 'career', label: 'Your main career goal', ph: 'Earn a certification, change role, launch a business' }, { k: 'money', label: 'Your main financial goal', ph: 'Build a three-month reserve' }] as Field[] }] : []),
    ...(has('spirit') ? [{ id: 'spirit', title: 'Spiritual life', fields: [
      { k: 'faith', label: 'What fits you best?', type: 'chips', req: true, options: [['christian', 'Christian'], ['other', 'Another faith'], ['secular', 'Reflective, not religious']], hint: 'This decides whether you see prayer, Scripture and Bible reading, or a neutral version.' }] as Field[] }] : []),
    { id: 'plan', title: '' },
  ]
  const st = steps[Math.min(i, steps.length - 1)]

  const built = useMemo<State | null>(() => {
    if (st.id !== 'plan') return null
    const s = blank(), t = today()
    s.profile = { name: v.name.trim(), age: +v.age, fitness: v.fitness, minutes: +v.minutes, units: v.units, currency: v.currency, faith: has('spirit') ? v.faith : 'secular', priorities: v.priorities.filter((x: ModuleId) => has(x)), modules: MODULE_IDS.filter(has), career: v.career?.trim() ?? '', money: v.money?.trim() ?? '', purpose: '', values: [] }
    if (a) {
      const start = v.start === 'yes' ? v.lastDrink : v.start === 'now' ? t : ''
      s.alcohol = { ...s.alcohol, goal: v.goal, assessment: a, status: start ? 'active' : 'preparing', start, lastDrink: start, reasons: String(v.reasons).split('\n').map((x: string) => x.trim()).filter(Boolean), baseline: { daysPerWeek: a.daysPerWeek || 0.5, drinks: a.drinks, cost: Number(String(v.cost).replace(',', '.')) || 0 } }
    }
    const g = v.sexgoals
    s.sexual = { ...s.sexual, porn: g.includes('porn'), retention: g.includes('retention'), mast: g.includes('mast'), pornStart: g.includes('porn') ? t : '', retentionStart: g.includes('retention') ? t : '', intention: v.intention }
    if (s.profile.units === 'imperial') s.targets.water = 2000
    s.programme = makeProgramme(s)
    if (s.profile.career) (s.records.goals ??= []).push({ id: uid(), ts: Date.now(), date: t, title: s.profile.career, module: 'wealth', status: 'Active' })
    if (s.profile.money) (s.records.goals ??= []).push({ id: uid(), ts: Date.now() + 1, date: t, title: s.profile.money, module: 'wealth', status: 'Active' })
    return s
  }, [st.id])
  const hs = built ? starterHabits(built) : []

  const move = (n: number) => { setI(n); setErrs({}); scrollTo(0, 0) }
  const next = () => {
    if (st.id === 'plan') {
      const s = built!; s.onboarded = true
      s.habits = hs.filter((_, k) => !off.has(k)).map(h => ({ ...h, id: uid(), created: today() }))
      replaceAll(s); go('today'); navigator.storage?.persist?.().catch(() => {}); return
    }
    const fields = st.fields ?? [], x = validate(fields, { ...toForm(fields), ...v })
    if (st.id === 'you' && x.errs.age && Number(v.age) < 18) x.errs.age = 'ASCEND is for adults (18+).'
    if (!x.ok) { setErrs(x.errs); setTimeout(() => document.querySelector('.err')?.scrollIntoView({ block: 'center' })); return }
    if (st.id === 'pillars') setV((o: any) => ({ ...o, priorities: m.length <= 3 ? m : o.priorities.filter((p: ModuleId) => m.includes(p)) }))
    if (st.id === 'alc') setV((o: any) => ({ ...o, start: o.goal === 'maintain' && !o.start ? 'yes' : o.start === 'now' && r !== 'low' ? '' : o.start }))
    move(i + 1)
  }
  const n = steps.length - 1
  return <main className="flow">
    {i > 0 && <div className="row"><button className="icon" style={{ marginLeft: -12 }} aria-label="Back" onClick={() => move(i - 1)}><Icon n="back" /></button><div className="grow"><div className="bar" role="progressbar" aria-label="Setup" aria-valuemin={0} aria-valuemax={n} aria-valuenow={i}><i style={{ width: `${100 * i / n}%` }} /></div></div></div>}
    {st.id === 'hi' ? <>
      <div className="wordmark">ASCEND</div>
      <svg className="welcome" viewBox="0 0 400 240" aria-hidden="true"><circle cx="262" cy="58" r="17" fill="#c39a4e" /><path d="M0 178L58 120 92 150 150 82 196 132 240 104 300 160 340 138 400 186V240H0Z" fill="#1b1b1c" /><path d="M150 82L122 116 138 124 150 112 164 126 176 111Z" fill="#2c2b29" /><path d="M0 214L70 170 118 196 204 138 262 188 312 168 400 214V240H0Z" fill="#141415" /><path d="M0 214L70 170 118 196 204 138 262 188 312 168 400 214" fill="none" stroke="#b88a3a" strokeWidth="1.5" /></svg>
      <div className="stack tight"><h1>Rule yourself, one day at a time</h1><p className="soft">A private command centre for your body, mind, work and spirit. No account and no server: what you write stays on this device unless you choose to share it.</p></div>
      <InstallHint />
    </> : st.id === 'plan' && built ? <>
      <div className="stack tight"><h1>Your first 30 days, {built.profile.name}</h1><p className="soft">Built around {focusModules(built).map(x => MODULES[x].name.toLowerCase()).join(', ')}, in about {built.profile.minutes} minutes a day.</p></div>
      {a && built.alcohol.status === 'preparing' && r !== 'low' && <p className="warnbox">Your first task is to arrange medical advice before you stop drinking. The counter begins when it is safe to begin.</p>}
      <div><h2>Starting habits</h2><p className="soft small">Untick any that do not fit.</p><ul className="list">{hs.map((h, k) => <li key={h.name} className="item"><Tick on={!off.has(k)} label={h.name} onClick={() => setOff(o => { const x = new Set(o); x.has(k) ? x.delete(k) : x.add(k); return x })} /><span className="grow"><span className="t">{h.name}</span><span className="s">{h.period === 'day' ? 'Every day' : `${h.target} days a ${h.period}`}</span></span></li>)}</ul></div>
      <div><h2>The path</h2><ul className="list">{PHASES.map((p, k) => <li key={p.name} className="item"><span className="grow"><span className="t">{p.name}</span><span className="s">{p.note}</span></span><span className="v faint small">Days {p.from + 1}–{PHASES[k + 1]?.from ?? 30}</span></li>)}</ul></div>
      <div><h2>Day one</h2><ul className="list">{built.programme!.days[0].map(t => <li key={t.id} className="item"><span className="t">{t.text}</span></li>)}</ul></div>
    </> : <>
      <div className="stack tight"><h1>{st.title}</h1>{st.sub && <p className="soft">{st.sub}</p>}</div>
      {st.id === 'risk' && a && <RiskResult a={a} />}
      <Fields fields={st.fields ?? []} v={{ ...toForm(st.fields ?? []), ...v }} set={(k, x) => { setV((o: any) => ({ ...o, [k]: x })); setErrs(({ [k]: _, ...e }: any) => e) }} errs={errs} />
    </>}
    <div className="foot"><button className="btn gold" onClick={next}>{st.id === 'hi' ? 'Begin' : st.id === 'plan' ? 'Enter ASCEND' : r === 'urgent' && st.id === 'risk' ? 'I understand' : 'Continue'}</button></div>
  </main>
}
/** Rebuild the 30-day programme from today, using current priorities. */
export const renew = () => { const p = makeProgramme(get()); update(s => { s.programme = p; delete s.missions[p.start] }) }
