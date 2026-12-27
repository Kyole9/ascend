import { useEffect, useRef, useState } from 'react'
import { get, lock, unlock, useBoot, useLocked, useProblem, useStore, wipe } from './lib/store'
import { Confirm, Head, Toasts, useRoute } from './ui/kit'
import { Icon } from './ui/icons'
import { MODULES, MODULE_IDS } from './lib/content'
import { startReminders } from './lib/platform'
import type { ModuleId } from './lib/types'
import { Onboarding } from './pages/onboarding'
import { Today } from './pages/today'
import { Habits } from './pages/habits'
import { Mind } from './pages/mind'
import { Body } from './pages/body'
import { Alcohol } from './pages/alcohol'
import { Desire } from './pages/desire'
import { Wealth } from './pages/wealth'
import { Create } from './pages/create'
import { Spirit } from './pages/spirit'
import { Urge } from './pages/urge'
import { Coach } from './pages/coach'
import { Progress } from './pages/progress'
import { Preferences } from './pages/prefs'

const NAV = [['today', 'Today'], ['habits', 'Habits'], ['pillars', 'Pillars'], ['coach', 'Coach'], ['progress', 'Progress']] as const
function Pillars() {
  const s = useStore(), on = MODULE_IDS.filter(m => s.profile.modules.includes(m))
  return <><Head title="Pillars" sub="You do not have to work on all of them." /><div className="card">{on.map(m => <a key={m} className="pillar" href={'#' + m}><Icon n={m} /><div className="grow"><h2>{MODULES[m].name}</h2><p className="soft">{MODULES[m].blurb}</p></div><span className="faint"><Icon n="next" /></span></a>)}</div>
    {on.length < MODULE_IDS.length && <a className="link" href="#preferences">Turn on another pillar</a>}</>
}
function Lock() {
  const [v, setV] = useState(''), [err, setErr] = useState(''), [busy, setB] = useState(false)
  return <main className="flow" style={{ justifyContent: 'center' }}><div className="wordmark">ASCEND</div><form className="stack" onSubmit={async e => { e.preventDefault(); setB(true); if (!await unlock(v)) { setErr('That passcode did not open your records.'); setB(false); setV('') } }}>
    <div className="field"><label htmlFor="pass">Passcode</label><input id="pass" type="password" autoComplete="current-password" autoFocus value={v} onChange={e => { setV(e.target.value); setErr('') }} aria-invalid={!!err} />{err && <span className="err" role="alert">{err}</span>}</div><button className="btn gold full" disabled={busy || !v}>{busy ? 'Opening…' : 'Unlock'}</button></form>
    <Confirm label="Forgotten your passcode?" ask="Encrypted records cannot be recovered without it. You can delete them and start again, then restore a backup if you have one." yes="Delete and start again" run={wipe} /></main>
}
export function App() {
  const s = useStore(), boot = useBoot(), problem = useProblem(), enc = useLocked(), { page, tab } = useRoute(), first = useRef(true)
  useEffect(() => { scrollTo(0, 0); if (first.current) { first.current = false; return } document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }) }, [page])
  useEffect(startReminders, [])
  useEffect(() => {
    if (!enc) return
    let at = 0
    const f = () => { const m = get().settings.lockMinutes; if (document.hidden) at = Date.now(); else if (m && at && Date.now() - at > m * 60_000) lock() }
    document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f)
  }, [enc])
  if (boot === 'locked') return <Lock />
  if (!s.onboarded) return <><Onboarding /><Toasts /></>
  if (page === 'urge') return <><Urge /><Toasts /></>
  const mods = MODULE_IDS.filter(m => s.profile.modules.includes(m)), isMod = (MODULE_IDS as string[]).includes(page), cur = isMod ? 'pillars' : page
  const view = page === 'habits' ? <Habits /> : page === 'pillars' ? <Pillars /> : page === 'coach' ? <Coach /> : page === 'progress' ? <Progress tab={tab} /> : page === 'preferences' ? <Preferences />
    : page === 'stoic' ? <Mind tab={tab} /> : page === 'physical' ? <Body tab={tab} /> : page === 'alcohol' ? <Alcohol tab={tab} /> : page === 'sexual' ? <Desire tab={tab} /> : page === 'wealth' ? <Wealth tab={tab} /> : page === 'creative' ? <Create tab={tab} /> : page === 'spirit' ? <Spirit tab={tab} /> : <Today />
  const link = (k: string, l: string, i = k) => <a key={k} href={'#' + k} aria-current={(page === k || (k === 'today' && !['habits', 'pillars', 'coach', 'progress', 'preferences'].includes(page) && !isMod)) ? 'page' : undefined}><Icon n={i} />{l}</a>
  return <><div className="shell"><main className="page" key={page}>{problem && <p className="warnbox" role="alert" style={{ marginBottom: 16 }}>{problem}</p>}{view}</main></div>
    <nav className="side" aria-label="Main"><span className="brand">ASCEND</span>{link('today', 'Today')}{link('habits', 'Habits')}{link('coach', 'Coach')}{link('progress', 'Progress')}<hr />{mods.map(m => link(m, MODULES[m as ModuleId].name))}<div className="end">{link('preferences', 'Preferences', 'gear')}</div></nav>
    <nav className="tabbar" aria-label="Main">{NAV.map(([k, l]) => <a key={k} href={'#' + k} aria-current={cur === k ? 'page' : undefined}><Icon n={k} />{l}</a>)}</nav><Toasts /></>
}
