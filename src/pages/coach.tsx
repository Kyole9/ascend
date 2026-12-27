import { useEffect, useRef, useState } from 'react'
import { update, useStore } from '../lib/store'
import { Card, Head, toast, useToday } from '../ui/kit'
import { answer, safety, type Reply } from '../lib/coach'
import { chat, connected, context, SYSTEM, type Turn } from '../lib/claude'
import { PREVIEW } from '../lib/platform'
import { avgScore, insights, report, reviewText, type Insight } from '../lib/engine'
import { addDays, diff, weekStart } from '../lib/date'
import { Lines } from './alcohol'
import { STOIC } from '../lib/content'
import { pick } from './today'

type Msg = { me: string } | { r: Reply; note?: string } | { ai: string }
const ASK = ['I have a craving', 'I am angry', 'I feel anxious', 'I had a lapse', 'What should I focus on?', 'Review my week', 'I can’t get started', 'Give me a reflection']
const KIND: Record<Insight['kind'], string> = { progress: 'Going well', attention: 'Needs attention', pattern: 'Pattern', suggestion: 'Suggestion' }
export function Coach() {
  const s = useStore(), d = useToday(), [log, setLog] = useState<Msg[]>([]), [q, setQ] = useState(''), end = useRef<HTMLDivElement>(null)
  const live = connected(s) && !PREVIEW, [busy, setBusy] = useState(false), stop = useRef<AbortController | null>(null), turns = useRef<Turn[]>([]), system = useRef('')
  useEffect(() => () => stop.current?.abort(), [])
  const local = (t: string, r: Reply) => { turns.current.push({ role: 'user', content: t }, { role: 'assistant', content: r.text.join('\n\n') }) }
  const ask = async (raw: string) => {
    const t = raw.trim(); if (!t || busy) return
    setQ(''); const safe = safety(s, t)
    if (!live || safe) { const r = safe ?? answer(s, t); local(t, r); setLog(l => [...l, { me: t }, { r }]); return }
    // Fixed for the whole conversation: earlier replies are only valid with the instructions they were given.
    system.current ||= `${SYSTEM}\n\n<records>\n${context(s)}\n</records>`
    const c = stop.current = new AbortController(); let text = ''
    const last = (m: Msg) => setLog(l => [...l.slice(0, -1), m])
    setLog(l => [...l, { me: t }, { ai: '' }]); setBusy(true)
    const out = await chat(s.ai, system.current, [...turns.current, { role: 'user', content: t }], d => { if (!c.signal.aborted) { text += d; last({ ai: text }) } }, c.signal)
    if (stop.current !== c) return
    if ('turn' in out) turns.current.push({ role: 'user', content: t }, out.turn)
    else if ('problem' in out) { const r = answer(s, t); local(t, r); last({ r, note: `${out.problem} This is ASCEND’s own guidance instead.` }) }
    else if (text.trim()) turns.current.push({ role: 'user', content: t }, { role: 'assistant', content: text.trim() })
    else setLog(l => l.slice(0, -1))
    setBusy(false)
  }
  const fresh = () => { stop.current?.abort(); stop.current = null; turns.current = []; system.current = ''; setBusy(false); setLog([]) }
  useEffect(() => {
    const e = end.current; if (!e || !log.length) return
    // Follow a growing reply only while the reader is already at the bottom of it.
    if (!busy || !('ai' in log.at(-1)!) || (log.at(-1) as { ai: string }).ai === '') e.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    else if (e.getBoundingClientRect().top < innerHeight + 60) e.scrollIntoView({ block: 'nearest' })
  }, [log])
  const ins = insights(s), ws = weekStart(d), early = diff(ws, d) < 2 && s.created < ws, st = early ? addDays(ws, -7) : ws, en = early ? addDays(ws, -1) : d
  const has = avgScore(s, st, en) !== null, x = pick(STOIC, addDays(d, 11))
  return <><Head title="Your coach" sub={live ? 'Answered by Claude. Your messages and the records you chose are sent to Anthropic.' : 'Reads your records on this device. Nothing is sent anywhere.'} />
    <div className="cols"><div className="stack"><Card title="Talk it through" right={log.length ? <button className="link" onClick={fresh}>Start again</button> : live || PREVIEW ? undefined : <a className="link" href="#preferences">Add Claude</a>}><div className="stack tight">{log.length === 0 && <p className="soft">Tell me what is happening, or choose a prompt. {live ? 'I can see only what you allowed in Preferences.' : 'I follow written rules and your own data.'} I am not a therapist or a doctor, and I will say so when you need one.</p>}
      {log.map((m, i) => 'me' in m ? <div className="msg me" key={i}>{m.me}</div> : 'ai' in m ? <div className="msg" key={i} aria-busy={busy && i === log.length - 1}>{m.ai ? m.ai.split(/\n{2,}/).map((t, k) => <p key={k} style={{ whiteSpace: 'pre-line' }}>{t}</p>) : <p className="faint" role="status">Thinking…</p>}</div> : <div className={'msg' + (m.r.urgent ? ' warnbox' : '')} key={i} role={m.r.urgent ? 'alert' : undefined} style={m.r.lines ? { maxWidth: '100%', width: '100%' } : undefined}>{m.note && <p className="faint small">{m.note}</p>}{m.r.text.map((t, k) => <p key={k}>{t}</p>)}{m.r.lines && <Lines />}{m.r.links && m.r.links.length > 0 && <div className="row start wrap" style={{ gap: 8 }}>{m.r.links.map(l => <a key={l.route + l.label} className="btn" href={'#' + l.route}>{l.label}</a>)}</div>}</div>)}
      <div ref={end} /><form className="ask" onSubmit={e => { e.preventDefault(); ask(q) }}><input aria-label="Message to your coach" placeholder="What is on your mind?" value={q} onChange={e => setQ(e.target.value)} />{busy ? <button type="button" className="btn" onClick={() => stop.current?.abort()}>Stop</button> : <button className="btn gold">Send</button>}</form>
      <div className="chips">{ASK.filter(a => a !== 'I have a craving' || s.profile.modules.some(m => m === 'alcohol' || m === 'sexual')).map(a => <button key={a} className="chip" disabled={busy} onClick={() => ask(a)}>{a}</button>)}</div></div></Card>
      <Card title="A thought to carry"><blockquote className="quote">{x.text}</blockquote><p className="faint small" style={{ marginTop: 10 }}>After {x.who}, {x.ref}</p></Card></div>
      <div className="stack"><Card title="What your records show"><ul className="list">{ins.map(i => <li key={i.id} style={{ padding: '14px 0' }}><span className="pill">{KIND[i.kind]}</span><h3 style={{ marginTop: 8 }}>{i.title}</h3><p className="soft" style={{ marginTop: 3 }}>{i.body}</p><div className="row start wrap" style={{ marginTop: 4 }}>{i.act && <button className="btn" onClick={() => { update(i.act!.run); toast('Changed') }}>{i.act.label}</button>}{i.route && <a className="link" href={'#' + i.route}>Open</a>}</div></li>)}</ul></Card>
        <Card title={early ? 'Last week, in brief' : 'This week, in brief'} right={<a className="link" href="#progress-week">Full review</a>}>{has ? <div className="stack tight">{reviewText(s, report(s, st, en), report(s, addDays(st, -7), addDays(st, -1)), 'week').map((t, i) => <p key={i} className="soft">{t}</p>)}</div> : <p className="empty">Your first review writes itself once you have logged a day.</p>}</Card></div></div>
  </>
}
