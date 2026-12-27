import { useEffect, useRef, useState } from 'react'

function useWidth() {
  const r = useRef<HTMLDivElement>(null), [w, set] = useState(320)
  useEffect(() => { const o = new ResizeObserver(e => set(Math.max(200, e[0].contentRect.width))); o.observe(r.current!); return () => o.disconnect() }, [])
  return [r, w] as const
}
function nice(lo: number, hi: number, whole: boolean) {
  if (hi <= lo) hi = lo + 1
  const raw = (hi - lo) / 3, p = 10 ** Math.floor(Math.log10(raw)), st = whole ? Math.max(1, [1, 2, 3, 5, 10].map(x => x * p).find(x => x >= raw)!) : [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= raw)!
  const a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st
  return { a, b, ticks: Array.from({ length: Math.round((b - a) / st) + 1 }, (_, i) => +(a + i * st).toFixed(6)) }
}
export interface Pt { x: string; y: number | null }
const n0 = (v: number) => v >= 10000 ? (v / 1000).toLocaleString('en-GB', { maximumFractionDigits: 1 }) + 'K' : v.toLocaleString('en-GB', { maximumFractionDigits: 1 })
const Table = ({ pts, name, f }: { pts: Pt[]; name: string; f: (n: number) => string }) => <details className="tbl"><summary>View as table</summary><div className="scroll"><table><thead><tr><th scope="col">Period</th><th scope="col">{name}</th></tr></thead><tbody>{pts.map((p, i) => <tr key={i}><td>{p.x}</td><td>{p.y === null ? '–' : f(p.y)}</td></tr>)}</tbody></table></div></details>

/** Single-series line (area=wash) or column chart, with crosshair tooltip, keyboard reading and a table view. */
export function Chart({ pts, name, kind = 'line', h = 170, min, max, f = n0, target, targetName = 'Target' }: { pts: Pt[]; name: string; kind?: 'line' | 'bar'; h?: number; min?: number; max?: number; f?: (n: number) => string; target?: number; targetName?: string }) {
  const [r, w] = useWidth(), [at, setAt] = useState<number | null>(null)
  const ys = pts.map(p => p.y).filter((y): y is number => y !== null)
  if (!ys.length) return <div ref={r}><p className="empty">Nothing recorded yet.</p></div>
  const all = target !== undefined ? [...ys, target] : ys
  const lo0 = Math.min(...all), hi0 = Math.max(...all), padY = (hi0 - lo0) * 0.12 || 1
  const s = nice(min ?? (kind === 'bar' ? Math.min(0, lo0) : lo0 - padY), max ?? hi0 + (kind === 'line' && max === undefined ? padY : 0), max !== 100 && ys.every(Number.isInteger))
  const lab = s.ticks.map(f), L = Math.max(...lab.map(x => x.length)) * 7 + 10, R = 12, T = 16, B = 24, iw = w - L - R, ih = h - T - B
  const slot = iw / pts.length
  const X = (i: number) => kind === 'bar' || pts.length === 1 ? L + slot * (i + 0.5) : L + iw * i / (pts.length - 1)
  const Y = (v: number) => T + ih * (1 - (v - s.a) / (s.b - s.a))
  const known = pts.map((p, i) => ({ ...p, i })).filter(p => p.y !== null) as { x: string; y: number; i: number }[]
  const path = known.map((p, k) => `${k ? 'L' : 'M'}${X(p.i)} ${Y(p.y)}`).join('')
  const last = known.at(-1)!, every = Math.max(1, Math.ceil(pts.length / Math.floor(iw / (Math.max(...pts.map(p => p.x.length)) * 6.5 + 14)))), bw = Math.min(24, Math.max(2, slot - 2))
  const move = (e: React.PointerEvent) => { const x = e.clientX - r.current!.getBoundingClientRect().left; setAt(Math.max(0, Math.min(pts.length - 1, kind === 'bar' ? Math.floor((x - L) / slot) : Math.round((x - L) / iw * (pts.length - 1))))) }
  const key = (e: React.KeyboardEvent) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); setAt(a => Math.max(0, Math.min(pts.length - 1, (a ?? pts.length - (d > 0 ? 2 : 0)) + d))) } }
  const p = at !== null ? pts[at] : null
  return <figure><div className="chart" ref={r} tabIndex={0} role="group" aria-label={`${name} chart. Latest ${f(last.y)}, ${last.x}. Use arrow keys to read values.`} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)}>
    <svg height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {s.ticks.map((t, i) => <g key={t}><line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} stroke="#2a2a2b" /><text x={L - 8} y={Y(t) + 4} textAnchor="end">{lab[i]}</text></g>)}
      {pts.map((q, i) => (pts.length - 1 - i) % every === 0 && <text key={i} x={X(i)} y={h - 5} textAnchor={kind === 'line' && i === pts.length - 1 && pts.length > 1 ? 'end' : kind === 'line' && i === 0 && pts.length > 1 ? 'start' : 'middle'}>{q.x}</text>)}
      {kind === 'bar' ? known.map(q => { const y0 = Y(Math.max(0, s.a)), y1 = Y(q.y), hh = Math.abs(y0 - y1), rr = Math.min(4, bw / 2, hh), x = X(q.i) - bw / 2, up = y1 <= y0, dir = up ? 1 : -1
        return hh > 0.5 && <path key={q.i} d={`M${x} ${y0}V${y1 + rr * dir}Q${x} ${y1} ${x + rr} ${y1}H${x + bw - rr}Q${x + bw} ${y1} ${x + bw} ${y1 + rr * dir}V${y0}Z`} fill={at === q.i ? '#d2ad6b' : '#b88a3a'} /> })
        : <>{known.length > 1 && <path d={`${path}L${X(last.i)} ${Y(s.a)}L${X(known[0].i)} ${Y(s.a)}Z`} fill="#b88a3a" opacity=".1" />}<path d={path} fill="none" stroke="#b88a3a" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {known.length < 14 ? known.map(q => <circle key={q.i} cx={X(q.i)} cy={Y(q.y)} r="4" fill="#b88a3a" stroke="#161616" strokeWidth="2" />) : <circle cx={X(last.i)} cy={Y(last.y)} r="4.5" fill="#b88a3a" stroke="#161616" strokeWidth="2" />}</>}
      {target !== undefined && <g><line x1={L} x2={w - R} y1={Y(target)} y2={Y(target)} stroke="#b3ada1" strokeWidth="1.5" strokeDasharray="6 4" /><text x={L + 4} y={Y(target) - 5}>{targetName} {f(target)}</text></g>}
      {at === null && kind === 'line' && <text className="val" x={Math.min(X(last.i), w - R)} y={Math.max(12, Y(last.y) - 11)} textAnchor="end">{f(last.y)}</text>}
      {p && kind === 'line' && <><line x1={X(at!)} x2={X(at!)} y1={T} y2={h - B} stroke="#57534c" />{p.y !== null && <circle cx={X(at!)} cy={Y(p.y)} r="5" fill="#d2ad6b" stroke="#161616" strokeWidth="2" />}</>}
    </svg>
    {p && <div className="tip" style={X(at!) > w / 2 ? { right: w - X(at!) + 10 } : { left: X(at!) + 10 }}><b>{p.y === null ? 'No record' : f(p.y)}</b>{p.x}</div>}
  </div><Table pts={pts} name={name} f={f} /></figure>
}
/** Ranked horizontal bars. */
export const HBars = ({ items, f = n0 }: { items: { k: string; v: number }[]; f?: (n: number) => string }) => { const m = Math.max(...items.map(i => i.v), 1e-9); return <div className="stack tight">{items.map(i => <div className="hbar" key={i.k}><div className="row"><span>{i.k}</span><span className="num soft">{f(i.v)}</span></div><div className="bar" aria-hidden="true"><i style={{ width: `${100 * i.v / m}%` }} /></div></div>)}</div> }

/** Heatmap, one square per day, Monday at the top. v is 0–1, or null when nothing was due. */
export function Heat({ days, label }: { days: { d: string; v: number | null; t: string }[]; label: string }) {
  const [sel, set] = useState<string>('')
  return <div><div className="heat" role="img" aria-label={label} onPointerLeave={() => set('')}>{days.map(x => <i key={x.d} title={x.t} onPointerEnter={() => set(x.t)} onPointerDown={() => set(x.t)} style={x.d ? { background: x.v === null ? '#1b1b1c' : x.v === 0 ? '#29292a' : `color-mix(in oklab, #c9a052 ${25 + 75 * x.v}%, #29292a)` } : { visibility: 'hidden' }} />)}</div>
    <p className="faint small" style={{ marginTop: 8, minHeight: 21 }}>{sel || 'Lighter gold means more of the day kept.'}</p></div>
}

/** The dashboard's ridge line: finished days as terrain (three-day average), with today as a separate point so an unfinished day never looks like a fall. */
export function Ridge({ vals, label }: { vals: (number | null)[]; label: string }) {
  const [r, w] = useWidth(), h = r.current?.clientHeight || 170
  const raw = vals.slice(0, -1).map(x => x ?? 0), v = raw.map((_, i) => { const w = raw.slice(Math.max(0, i - 1), i + 2); return w.reduce((a, b) => a + b) / w.length }), base = h - 8, X = (i: number) => (w - 30) * i / v.length, Y = (x: number) => base - 14 - (h - 62) * x / 100
  // Midpoint smoothing keeps the outline natural without overshooting a real value.
  const pts = v.map((x, i) => [X(i), Y(x)]), line = pts.map(([x, y], i) => i ? `C${(pts[i - 1][0] + x) / 2} ${pts[i - 1][1]} ${(pts[i - 1][0] + x) / 2} ${y} ${x} ${y}` : `M${x} ${y}`).join('')
  const [lx, ly] = pts.at(-1)!, ex = X(v.length), ey = Y(vals.at(-1) ?? 0)
  return <div ref={r} className="ridge" role="img" aria-label={label}><svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
    <path d={`${line}L${lx} ${h}L0 ${h}Z`} fill="#1a1a1b" />
    <path d={`${line}L${lx} ${h}L0 ${h}Z`} fill="#121213" transform={`translate(0 ${h * 0.16})`} />
    <line x1={ex} x2={ex} y1={ey} y2={h} stroke="#57534c" /><line x1={lx} y1={ly} x2={ex} y2={ey} stroke="#7c5a33" strokeDasharray="2 5" strokeLinecap="round" /><path d={line} fill="none" stroke="#b88a3a" strokeWidth="2" strokeLinecap="round" />
    <circle cx={ex} cy={ey} r="5.5" fill="#d2ad6b" stroke="#0e0e0f" strokeWidth="3" />
  </svg></div>
}
