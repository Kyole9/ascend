import { useEffect, useRef, useState } from 'react'
import { update, useStore } from '../lib/store'
import { Card, Head, toast, useToday } from '../ui/kit'
import { answer, type Reply } from '../lib/coach'
import { avgScore, insights, report, reviewText, type Insight } from '../lib/engine'
import { addDays, diff, weekStart } from '../lib/date'
import { Lines } from './alcohol'
import { STOIC } from '../lib/content'
import { pick } from './today'

type Msg = { me: string } | { r: Reply }
const ASK = ['I have a craving', 'I am angry', 'I feel anxious', 'I had a lapse', 'What should I focus on?', 'Review my week', 'I can’t get started', 'Give me a reflection']
const KIND: Record<Insight['kind'], string> = { progress: 'Going well', attention: 'Needs attention', pattern: 'Pattern', suggestion: 'Suggestion' }
export function Coach() {
  const s = useStore(), d = useToday(), [log, setLog] = useState<Msg[]>([]), [q, setQ] = useState(''), end = useRef<HTMLDivElement>(null)
  const ask = (t: string) => { if (!t.trim()) return; setLog(l => [...l, { me: t.trim() }, { r: answer(s, t) }]); setQ('') }
  useEffect(() => { if (log.length) end.current?.scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, [log.length])
  const ins = insights(s), ws = weekStart(d), early = diff(ws, d) < 2 && s.created < ws, st = early ? addDays(ws, -7) : ws, en = early ? addDays(ws, -1) : d
  const has = avgScore(s, st, en) !== null, x = pick(STOIC, addDays(d, 11))
  return <><Head title="Your coach" sub="Reads your records on this device. Nothing is sent anywhere." />
    <div className="cols"><div className="stack"><Card title="Talk it through"><div className="stack tight">{log.length === 0 && <p className="soft">Tell me what is happening, or choose a prompt. I follow written rules and your own data. I am not a therapist or a doctor, and I will say so when you need one.</p>}
      {log.map((m, i) => 'me' in m ? <div className="msg me" key={i}>{m.me}</div> : <div className={'msg' + (m.r.urgent ? ' warnbox' : '')} key={i} role={m.r.urgent ? 'alert' : undefined} style={m.r.lines ? { maxWidth: '100%', width: '100%' } : undefined}>{m.r.text.map((t, k) => <p key={k}>{t}</p>)}{m.r.lines && <Lines />}{m.r.links && m.r.links.length > 0 && <div className="row start wrap" style={{ gap: 8 }}>{m.r.links.map(l => <a key={l.route + l.label} className="btn" href={'#' + l.route}>{l.label}</a>)}</div>}</div>)}
      <div ref={end} /><form className="ask" onSubmit={e => { e.preventDefault(); ask(q) }}><input aria-label="Message to your coach" placeholder="What is on your mind?" value={q} onChange={e => setQ(e.target.value)} /><button className="btn gold">Send</button></form>
      <div className="chips">{ASK.filter(a => a !== 'I have a craving' || s.profile.modules.some(m => m === 'alcohol' || m === 'sexual')).map(a => <button key={a} className="chip" onClick={() => ask(a)}>{a}</button>)}</div></div></Card>
      <Card title="A thought to carry"><blockquote className="quote">{x.text}</blockquote><p className="faint small" style={{ marginTop: 10 }}>After {x.who}, {x.ref}</p></Card></div>
      <div className="stack"><Card title="What your records show"><ul className="list">{ins.map(i => <li key={i.id} style={{ padding: '14px 0' }}><span className="pill">{KIND[i.kind]}</span><h3 style={{ marginTop: 8 }}>{i.title}</h3><p className="soft" style={{ marginTop: 3 }}>{i.body}</p><div className="row start wrap" style={{ marginTop: 4 }}>{i.act && <button className="btn" onClick={() => { update(i.act!.run); toast('Changed') }}>{i.act.label}</button>}{i.route && <a className="link" href={'#' + i.route}>Open</a>}</div></li>)}</ul></Card>
        <Card title={early ? 'Last week, in brief' : 'This week, in brief'} right={<a className="link" href="#progress-week">Full review</a>}>{has ? <div className="stack tight">{reviewText(s, report(s, st, en), report(s, addDays(st, -7), addDays(st, -1)), 'week').map((t, i) => <p key={i} className="soft">{t}</p>)}</div> : <p className="empty">Your first review writes itself once you have logged a day.</p>}</Card></div></div>
  </>
}
