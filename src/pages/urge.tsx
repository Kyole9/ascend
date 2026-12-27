import { useState } from 'react'
import { saveRec, useStore } from '../lib/store'
import { go, Scale, toast } from '../ui/kit'
import { Icon } from '../ui/icons'
import { Breath, Timer } from '../ui/tools'
import { STRATEGIES, TRIGGERS } from '../lib/content'
import { urgePattern } from '../lib/engine'
import { recs } from '../lib/store'

/** One flow for any strong urge: name it, breathe, wait it out with a strategy, then record what helped. */
export function Urge() {
  const s = useStore(), on = s.profile.modules, kinds = [...(on.includes('alcohol') ? [['cravings', 'A drink']] : []), ...(on.includes('sexual') ? [['impulses', 'A sexual urge']] : []), ['anger', 'Anger or stress']] as [string, string][]
  const [step, setStep] = useState(0), [kind, setKind] = useState(kinds.length === 1 ? kinds[0][0] : ''), [start, setStart] = useState(0), [end, setEnd] = useState(0), [rounds, setR] = useState(0), [st, setSt] = useState(''), [tr, setTr] = useState(''), [err, setErr] = useState('')
  const best = kind && kind !== 'anger' ? urgePattern(recs(s, kind))?.best?.[0] : undefined, list = [...STRATEGIES].sort((a, b) => +(b.id === best) - +(a.id === best))
  const next = () => { setErr(''); setStep(step + 1); scrollTo(0, 0) }
  const save = (outcome: string) => {
    if (!tr || !end) return setErr('Choose a trigger and a number first.')
    saveRec(kind, { intensity: start, after: end, trigger: tr, strategy: st, outcome, title: kind === 'anger' ? 'Worked through in the moment' : undefined, kind: kind === 'anger' ? 'Stress' : undefined })
    if (outcome === 'It passed') { toast('You outlasted it. That is the whole skill.'); go('today') }
    else if (outcome === 'Still with me') { toast('Then we go again.'); setStep(1); setStart(end); setEnd(0); setR(0) }
    else if (kind === 'cravings') go('alcohol-lapse')
    else { toast('Noted without judgement. Tomorrow is untouched.'); go(kind === 'impulses' ? 'sexual' : 'stoic-anger') }
  }
  return <main className="flow"><div className="row"><button className="icon" style={{ marginLeft: -12 }} aria-label="Leave" onClick={() => history.length > 1 ? history.back() : go('today')}><Icon n="x" /></button></div>
    {step === 0 && <><div className="stack tight"><h1>You stopped to look at it. Good.</h1><p className="soft">An urge is a feeling asking for an action. You can have the feeling without the action.</p></div>
      <div className="field"><span className="lab">What is here?</span><div className="chips">{kinds.map(([k, l]) => <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>)}</div></div>
      <div className="field"><span className="lab">How strong is it?</span><Scale label="Strength" max={10} value={start} set={setStart} ends={['Faint', 'Overwhelming']} /></div>
      {err && <p role="alert" style={{ color: '#f0a088' }}>{err}</p>}<div className="foot"><button className="btn gold" onClick={() => kind && start ? next() : setErr('Choose what it is and how strong.')}>Breathe</button></div></>}
    {step === 1 && <><div className="stack tight"><h1>Only breathe</h1><p className="soft">Nothing else is needed for the next minute.</p></div><Breath onRound={setR} /><p className="soft" style={{ textAlign: 'center' }}>{rounds ? `${rounds} of 4 breaths` : 'Four slow breaths'}</p><div className="foot"><button className={'btn' + (rounds >= 4 ? ' gold' : '')} style={{ flex: 1 }} onClick={next}>{rounds >= 4 ? 'Continue' : 'Move on'}</button></div></>}
    {step === 2 && <><div className="stack tight"><h1>Outlast it</h1><p className="soft">Choose one thing and give it ten minutes. You can decide again afterwards.</p></div>
      {kind === 'cravings' && s.alcohol.reasons.length > 0 && <div className="card"><p className="soft small">You wrote</p><p className="quote">{s.alcohol.reasons[0]}</p></div>}{kind === 'impulses' && s.sexual.intention && <div className="card"><p className="soft small">You wrote</p><p className="quote">{s.sexual.intention}</p></div>}
      <div className="stack tight">{list.map(x => <button key={x.id} className="chip" aria-pressed={st === x.id} onClick={() => setSt(x.id)}><b>{x.id}</b>{x.id === best && <span className="pill" style={{ marginLeft: 8 }}>Has helped you</span>}{st === x.id && <><br /><span>{x.how}{x.id === 'Call someone' && kind === 'cravings' && s.alcohol.plan.people ? ` Your people: ${s.alcohol.plan.people}` : ''}{x.id === 'Read my reasons' && s.alcohol.reasons.length > 1 ? ` ${s.alcohol.reasons.join('. ')}.` : ''}</span></>}</button>)}</div>
      <div className="card"><Timer minutes={10} onDone={() => toast('Ten minutes. How is it now?')} /></div><div className="foot"><button className="btn gold" onClick={next}>Continue</button></div></>}
    {step === 3 && <><div className="stack tight"><h1>And now?</h1><p className="soft">It began at {start}.</p></div><div className="field"><span className="lab">How strong is it now?</span><Scale label="Strength now" max={10} value={end} set={setEnd} ends={['Faint', 'Overwhelming']} /></div>
      <div className="field"><span className="lab">What set it off?</span><div className="chips">{TRIGGERS.map(x => <button key={x} className="chip" aria-pressed={tr === x} onClick={() => setTr(x)}>{x}</button>)}</div></div>{err && <p role="alert" style={{ color: '#f0a088' }}>{err}</p>}
      <div className="stack tight"><button className="btn gold full" onClick={() => save('It passed')}>It passed</button><button className="btn full" onClick={() => save('Still with me')}>Still with me</button><button className="btn full" onClick={() => save(kind === 'cravings' ? 'I had a drink' : 'I acted on it')}>{kind === 'cravings' ? 'I had a drink' : 'I acted on it'}</button></div></>}
  </main>
}
