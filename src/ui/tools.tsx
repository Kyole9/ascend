import { useEffect, useRef, useState } from 'react'
import { Icon } from './icons'

let ac: AudioContext | null = null
export const prime = () => { try { ac ??= new AudioContext(); ac.resume() } catch { /* silent */ } }
export function bell() {
  if (!ac) return
  const t = ac.currentTime
  for (const [f, g] of [[432, 0.22], [864, 0.07], [1293, 0.03]]) { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.02); a.gain.exponentialRampToValueAtTime(0.0001, t + 4); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + 4) }
}
const mm = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/** Countdown kept against the clock, so locking the phone does not slow it. */
export function Timer({ minutes, onDone, onStop }: { minutes: number; onDone: () => void; onStop?: (min: number) => void }) {
  const [end, setEnd] = useState<number | null>(null), [left, setLeft] = useState(minutes * 60), fired = useRef(false), cb = useRef(onDone); cb.current = onDone
  useEffect(() => { if (end === null) setLeft(minutes * 60) }, [minutes])
  useEffect(() => {
    if (end === null) return
    let wl: any; (navigator as any).wakeLock?.request('screen').then((w: any) => { wl = w }, () => {})
    const f = () => { const l = Math.max(0, Math.round((end - Date.now()) / 1000)); setLeft(l); if (!l && !fired.current) { fired.current = true; bell(); setEnd(null); cb.current() } }
    const i = setInterval(f, 250); document.addEventListener('visibilitychange', f); return () => { clearInterval(i); document.removeEventListener('visibilitychange', f); wl?.release?.() }
  }, [end])
  const start = () => { prime(); fired.current = false; const l = left || minutes * 60; if (l === minutes * 60) bell(); setLeft(l); setEnd(Date.now() + l * 1000) }
  const done = minutes * 60 - left
  return <div style={{ textAlign: 'center' }} className="stack tight"><div className="big num" role="timer" style={{ padding: '10px 0' }}>{mm(left)}</div>
    <div className="row" style={{ justifyContent: 'center' }}>{end === null ? <button className="btn gold" onClick={start}><Icon n="play" />{done > 0 && left > 0 ? 'Resume' : 'Start'}</button> : <button className="btn" onClick={() => setEnd(null)}><Icon n="pause" />Pause</button>}
      {end === null && done > 0 && left > 0 && <button className="btn" onClick={() => { const m = Math.floor(done / 60); setLeft(minutes * 60); if (m >= 1) onStop?.(m) }}>{done >= 60 && onStop ? 'End and log' : 'Reset'}</button>}</div></div>
}
const PH = [['Breathe in', 4], ['Hold', 4], ['Breathe out', 6]] as const
export function Breath({ onRound }: { onRound?: (n: number) => void }) {
  const [open, setOpen] = useState(false), [p, setP] = useState(0), [c, setC] = useState<number>(PH[0][1]), rounds = useRef(0)
  useEffect(() => { const t = setTimeout(() => setOpen(true), 50); return () => clearTimeout(t) }, [])
  useEffect(() => {
    const t = setTimeout(() => { if (c > 1) setC(c - 1); else { const n = (p + 1) % 3; if (!n) onRound?.(++rounds.current); setP(n); setC(PH[n][1]) } }, 1000)
    return () => clearTimeout(t)
  }, [p, c])
  return <div className="breath" style={{ '--s': p === 2 || !open ? 0.45 : 1, '--t': PH[p][1] + 's' } as React.CSSProperties}><div className="mid">{PH[p][0]}</div><div className="soft num">{c}</div></div>
}
