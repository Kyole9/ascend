import { Fragment, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Icon } from './icons'
import { get, useStore, saveRec, removeRec, recs } from '../lib/store'
import type { Rec } from '../lib/types'
import { fmt, fmtFull, isDate, today } from '../lib/date'

// ---------- routing: plain #name hashes, "page-tab" ----------
const sub = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }
export const useRoute = () => {
  const h = useSyncExternalStore(sub, () => location.hash.slice(1)) || 'today'
  const i = h.indexOf('-')
  return i < 0 ? { page: h, tab: '' } : { page: h.slice(0, i), tab: h.slice(i + 1) }
}
export const go = (r: string) => { location.hash = r }

export function useToday() {
  const [d, set] = useState(today)
  useEffect(() => {
    const f = () => set(today()), t = setInterval(f, 30_000)
    document.addEventListener('visibilitychange', f)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', f) }
  }, [])
  return d
}

// ---------- toasts ----------
interface T { id: number; text: string; undo?: () => void }
let toasts: T[] = []; const ts = new Set<() => void>(); const ping = () => ts.forEach(f => f())
export function toast(text: string, undo?: () => void) {
  const t = { id: Math.random(), text, undo }
  toasts = [...toasts.slice(-1), t]; ping()
  setTimeout(() => { toasts = toasts.filter(x => x !== t); ping() }, undo ? 7000 : 3500)
}
export function Toasts() {
  const l = useSyncExternalStore(f => { ts.add(f); return () => { ts.delete(f) } }, () => toasts)
  return <div className="toasts" role="status" aria-live="polite">{l.map(t => <div className="toast" key={t.id}><span style={{ paddingRight: 10 }}>{t.text}</span>
    {t.undo && <button className="link" onClick={() => { t.undo!(); toasts = toasts.filter(x => x !== t); ping() }}>Undo</button>}</div>)}</div>
}

// ---------- layout ----------
export function Head({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) {
  const r = useRef<HTMLHeadingElement>(null)
  useEffect(() => { document.title = `${title} · ASCEND` }, [title])
  return <div className="top"><div><h1 ref={r} tabIndex={-1}>{title.split(' ').map((w, i) => <Fragment key={i}>{i ? ' ' : ''}<span style={{ whiteSpace: 'nowrap' }}>{w}</span></Fragment>)}</h1>{sub && <p className="soft">{sub}</p>}</div>{right}</div>
}
export const Card = ({ title, right, children, className = '' }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) =>
  <section className={'card ' + className}>{(title || right) && <header><h2>{title}</h2>{right}</header>}{children}</section>
export function Tabs({ page, tabs, cur }: { page: string; tabs: [string, string][]; cur: string }) {
  const r = useRef<HTMLElement>(null)
  useEffect(() => {
    const n = r.current, a = n?.querySelector<HTMLElement>('[aria-current]')
    if (n && a) n.scrollLeft = a.offsetLeft - n.offsetLeft - (n.clientWidth - a.offsetWidth) / 2
  }, [cur])
  return <nav className="tabs" ref={r} aria-label="Sections">{tabs.map(([k, l]) => <a key={k} href={'#' + page + (k ? '-' + k : '')} aria-current={k === cur ? 'page' : undefined}>{l}</a>)}</nav>
}
export const Stats = ({ items }: { items: [string, ReactNode][] }) => <dl className="stats">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
export const Bar = ({ v, label }: { v: number; label: string }) => <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, Math.max(0, v)) * 100)}><i style={{ width: `${Math.min(1, Math.max(0, v)) * 100}%` }} /></div>
export const Tick = ({ on, label, onClick, disabled }: { on: boolean; label: string; onClick: () => void; disabled?: boolean }) =>
  <button type="button" className="tick" role="checkbox" aria-checked={on} aria-label={label} aria-disabled={disabled} onClick={onClick}><span><Icon n="check" /></span></button>
export const Switch = ({ label, hint, on, set }: { label: string; hint?: string; on: boolean; set: (v: boolean) => void }) =>
  <label className="switch"><span>{label}{hint && <small>{hint}</small>}</span><input type="checkbox" role="switch" checked={on} onChange={e => set(e.target.checked)} /></label>

export function Sheet({ title, onClose, dirty, children }: { title: string; onClose: () => void; dirty?: boolean; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null), [ask, setAsk] = useState(false), id = useId()
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); document.documentElement.style.overflow = 'hidden'; return () => { document.documentElement.style.overflow = ''; d.close() } }, [])
  const close = () => dirty ? setAsk(true) : onClose()
  return <dialog ref={r} className="sheet" aria-labelledby={id} onCancel={e => { if (e.target === r.current) { e.preventDefault(); close() } }}
    onClick={e => { if (e.target !== r.current) return; const b = r.current.getBoundingClientRect(); if (e.clientY < b.top || e.clientX < b.left || e.clientX > b.right || e.clientY > b.bottom) close() }}>
    <header><h2 id={id}>{title}</h2><button type="button" className="icon" aria-label="Close" onClick={close}><Icon n="x" /></button></header>
    {ask && <div className="warnbox" role="alert" style={{ marginBottom: 16 }}><p>Leave without saving?</p><div className="row start" style={{ marginTop: 12 }}><button type="button" className="btn danger" onClick={onClose}>Discard</button><button type="button" className="btn" onClick={() => setAsk(false)}>Keep editing</button></div></div>}
    {children}
  </dialog>
}
/** A destructive action that asks once, in place. */
export function Confirm({ label, ask, yes, run }: { label: string; ask: string; yes: string; run: () => void }) {
  const [o, set] = useState(false)
  return o ? <div className="warnbox stack tight"><p>{ask}</p><div className="row start wrap"><button type="button" className="btn danger" onClick={() => { set(false); run() }}>{yes}</button><button type="button" className="btn" onClick={() => set(false)}>Cancel</button></div></div>
    : <button type="button" className="btn danger" onClick={() => set(true)}>{label}</button>
}

// ---------- forms ----------
export interface Field {
  k: string; label: string; type?: 'text' | 'area' | 'num' | 'date' | 'time' | 'select' | 'chips' | 'multi' | 'scale' | 'switch' | 'weight' | 'dist' | 'len'
  options?: readonly string[] | [string, string][]; req?: boolean; min?: number; max?: number; int?: boolean; unit?: string; hint?: string; ph?: string; def?: any; half?: boolean
  ends?: [string, string]; future?: boolean; show?: (v: any) => boolean; check?: (v: any, all: any) => string | undefined
}
const FACTOR: Record<string, [number, string, string]> = { weight: [2.20462, 'kg', 'lb'], dist: [0.621371, 'km', 'mi'], len: [0.393701, 'cm', 'in'] }
const imp = () => get().profile.units === 'imperial'
export const unitOf = (t: string) => FACTOR[t][imp() ? 2 : 1]
export const show = (t: string, v: number, dp = 1) => +(imp() ? v * FACTOR[t][0] : v).toFixed(dp)
export const store = (t: string, v: number) => imp() ? v / FACTOR[t][0] : v
const isNum = (f: Field) => f.type === 'num' || !!FACTOR[f.type ?? '']
const opts = (f: Field) => (f.options ?? []).map(o => typeof o === 'string' ? [o, o] : o) as [string, string][]

export function toForm(fields: Field[], init: any = {}) {
  const v: any = {}
  for (const f of fields) {
    const x = (f.type === 'date' ? init[f.k] || undefined : init[f.k]) ?? (typeof f.def === 'function' ? f.def() : f.def)
    v[f.k] = isNum(f) ? (x === undefined || x === null || x === '' ? '' : String(FACTOR[f.type!] ? show(f.type!, x) : x)) : x ?? (f.type === 'multi' ? [] : f.type === 'switch' ? false : f.type === 'scale' ? 0 : '')
  }
  return v
}
export function validate(fields: Field[], v: any) {
  const errs: Record<string, string> = {}, out: any = {}
  for (const f of fields) {
    if (f.show && !f.show(v)) continue
    let x = v[f.k]
    const empty = x === '' || x === undefined || (Array.isArray(x) && !x.length) || (f.type === 'scale' && !x) || (typeof x === 'string' && !x.trim())
    if (empty) { if (f.req) errs[f.k] = f.type === 'chips' || f.type === 'multi' || f.type === 'scale' || f.type === 'select' ? 'Choose an answer.' : 'This is needed.'; out[f.k] = isNum(f) ? undefined : f.type === 'multi' ? [] : f.type === 'scale' ? 0 : typeof x === 'string' ? '' : x; continue }
    if (isNum(f)) {
      const n = Number(String(x).replace(',', '.'))
      if (!isFinite(n)) { errs[f.k] = 'Enter a number.'; continue }
      if (f.min !== undefined && n < f.min) { errs[f.k] = `Must be ${f.min} or more.`; continue }
      if (f.max !== undefined && n > f.max) { errs[f.k] = `Must be ${f.max.toLocaleString('en-GB')} or less.`; continue }
      if (f.int && !Number.isInteger(n)) { errs[f.k] = 'Use a whole number.'; continue }
      x = FACTOR[f.type!] ? store(f.type!, n) : n
    } else if (f.type === 'date') {
      if (!isDate(x)) { errs[f.k] = 'Enter a date.'; continue }
      if (!f.future && x > today()) { errs[f.k] = 'That date is in the future.'; continue }
    } else if (typeof x === 'string') x = x.trim()
    const e = f.check?.(x, v); if (e) errs[f.k] = e
    out[f.k] = x
  }
  return { errs, out, ok: !Object.keys(errs).length }
}
export function Scale({ label, max, value, set, ends, min = 1, id }: { label: string; min?: number; max: number; value: number; set: (n: number) => void; ends?: [string, string]; id?: string }) {
  const key = (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!d) return
    e.preventDefault(); const n = Math.min(max, Math.max(min, (value || min - (d > 0 ? 1 : 0)) + d)); set(n)
    ;(e.currentTarget.children[n - min] as HTMLElement)?.focus()
  }
  return <div><div className="scale" role="radiogroup" aria-label={label} id={id} onKeyDown={key}>{Array.from({ length: max - min + 1 }, (_, i) => i + min).map(n =>
    <button type="button" key={n} role="radio" aria-checked={value === n} tabIndex={value === n || (!value && n === min) ? 0 : -1} onClick={() => set(n)}>{n}</button>)}</div>
    {ends && <div className="ends"><span>{ends[0]}</span><span>{ends[1]}</span></div>}</div>
}
export function FieldInput({ f, v, set, err }: { f: Field; v: any; set: (x: any) => void; err?: string }) {
  const id = useId(), d = [f.hint && id + 'h', err && id + 'e'].filter(Boolean).join(' ') || undefined
  const a = { id, 'aria-describedby': d, 'aria-invalid': err ? true : undefined }
  const t = f.type ?? 'text'
  if (t === 'switch') return <Switch label={f.label} hint={f.hint} on={!!v} set={set} />
  const group = t === 'chips' || t === 'multi' || t === 'scale'
  const unit = FACTOR[t] ? unitOf(t) : f.unit
  return <div className="field">
    {group ? <span className="lab" id={id + 'l'}>{f.label}</span> : <label htmlFor={id}>{f.label}{!f.req && t !== 'date' && <span className="faint" style={{ fontWeight: 400 }}> (optional)</span>}</label>}
    {f.hint && <span className="hint" id={id + 'h'}>{f.hint}</span>}
    {t === 'area' ? <textarea {...a} value={v} placeholder={f.ph} onChange={e => set(e.target.value)} />
      : t === 'select' ? <select {...a} value={v} onChange={e => set(e.target.value)}><option value="" disabled>Choose…</option>{opts(f).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        : t === 'chips' ? <div className="chips" role="group" aria-labelledby={id + 'l'}>{opts(f).map(([k, l]) => <button type="button" className="chip" key={k} aria-pressed={v === k} onClick={() => set(v === k && !f.req ? '' : k)}>{l}</button>)}</div>
          : t === 'multi' ? <div className="chips" role="group" aria-labelledby={id + 'l'}>{opts(f).map(([k, l]) => <button type="button" className="chip" key={k} aria-pressed={v.includes(k)} onClick={() => set(v.includes(k) ? v.filter((x: string) => x !== k) : [...v, k])}>{l}</button>)}</div>
            : t === 'scale' ? <Scale label={f.label} min={f.min ?? 1} max={f.max ?? 5} value={v} set={set} ends={f.ends} />
              : unit ? <div className="unit"><input {...a} inputMode="decimal" value={v} placeholder={f.ph} onChange={e => set(e.target.value)} /><span>{unit}</span></div>
                : <input {...a} type={t === 'date' ? 'date' : t === 'time' ? 'time' : 'text'} inputMode={t === 'num' ? 'decimal' : undefined} max={t === 'date' && !f.future ? today() : undefined} value={v} placeholder={f.ph} autoComplete="off" onChange={e => set(e.target.value)} />}
    {err && <span className="err" id={id + 'e'}>{err}</span>}
  </div>
}
export function Fields({ fields, v, set, errs }: { fields: Field[]; v: any; set: (k: string, x: any) => void; errs: Record<string, string> }) {
  const out: ReactNode[] = [], vis = fields.filter(f => !f.show || f.show(v))
  for (let i = 0; i < vis.length; i++) {
    const F = (f: Field) => <FieldInput key={f.k} f={f} v={v[f.k]} set={x => set(f.k, x)} err={errs[f.k]} />
    if (vis[i].half && vis[i + 1]?.half) { out.push(<div className="pair" key={vis[i].k}>{F(vis[i])}{F(vis[i + 1])}</div>); i++ } else out.push(F(vis[i]))
  }
  return <>{out}</>
}
export function useForm(fields: Field[], init?: any) {
  const [v, setV] = useState(() => toForm(fields, init)), [errs, setErrs] = useState<Record<string, string>>({}), [dirty, setDirty] = useState(false)
  const set = (k: string, x: any) => { setV((o: any) => ({ ...o, [k]: x })); setDirty(true); if (errs[k]) setErrs(({ [k]: _, ...r }) => r) }
  const submit = () => { const r = validate(fields, v); setErrs(r.errs); if (!r.ok) setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid=true],.err')?.scrollIntoView({ block: 'center' })); return r.ok ? r.out : null }
  const reset = (i?: any) => { setV(toForm(fields, i)); setErrs({}); setDirty(false) }
  return { v, set, errs, submit, dirty, reset }
}
/** Form inside a card. */
export function InlineForm({ fields, init, label = 'Save', onSave, keep }: { fields: Field[]; init?: any; label?: string; onSave: (o: any) => void; keep?: boolean }) {
  const f = useForm(fields, init)
  return <form className="stack" noValidate onSubmit={e => { e.preventDefault(); const o = f.submit(); if (o) { onSave(o); f.reset(keep ? o : undefined) } }}>
    <Fields fields={fields} v={f.v} set={f.set} errs={f.errs} /><button className="btn gold full">{label}</button></form>
}

export function RecSheet({ c, fields, title, rec, init, onClose, onSaved, extra }: { c: string; fields: Field[]; title: string; rec?: Rec | null; init?: any; onClose: () => void; onSaved?: (r: any, isNew: boolean) => void; extra?: ReactNode }) {
  const all: Field[] = fields.some(f => f.k === 'date') ? fields : [...fields, { k: 'date', label: 'Date', type: 'date', req: true, def: today }]
  const f = useForm(all, rec ?? init)
  return <Sheet title={title} onClose={onClose} dirty={f.dirty}>
    <form className="stack" noValidate onSubmit={e => { e.preventDefault(); const o = f.submit(); if (!o) return; saveRec(c, { ...o, ...(rec ? { id: rec.id } : { ...(init?.fixed ?? {}) }) }); onClose(); toast('Saved'); onSaved?.(o, !rec) }}>
      <Fields fields={all} v={f.v} set={f.set} errs={f.errs} />{extra}
      <button className="btn gold full">Save</button>
      {rec && <button type="button" className="btn danger full" onClick={() => { const undo = removeRec(c, rec.id); onClose(); toast('Deleted', undo) }}>Delete</button>}
    </form>
  </Sheet>
}
/** A titled collection: add, edit, delete, search once it is long. Tapping a row opens it for editing. */
export function Records({ c, title, noun, fields, row, empty, filter, sort, init, limit = 6, onSaved, children, addLabel, before }: {
  c: string; title: string; noun: string; fields: Field[]; row: (r: Rec) => { t: ReactNode; s?: ReactNode; v?: ReactNode; lead?: ReactNode; bar?: number }; empty: string
  filter?: (r: Rec) => boolean; sort?: (a: Rec, b: Rec) => number; init?: any; limit?: number; onSaved?: (r: any, isNew: boolean) => void; children?: ReactNode; addLabel?: string; before?: () => boolean
}) {
  const s = useStore(), [ed, setEd] = useState<Rec | 'new' | null>(null), [n, setN] = useState(limit), [q, setQ] = useState('')
  const all = recs(s, c).filter(filter ?? (() => true)).sort(sort ?? ((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts))
  const l = q ? all.filter(r => JSON.stringify(Object.values(r)).toLowerCase().includes(q.toLowerCase())) : all
  return <Card title={title} right={<button className="link" onClick={() => { if (!before || before()) setEd('new') }}><Icon n="plus" />{addLabel ?? 'Add'}</button>}>
    {children}
    {all.length > 8 && <input type="search" aria-label={`Search ${title.toLowerCase()}`} placeholder="Search" value={q} onChange={e => setQ(e.target.value)} style={{ marginBottom: 6 }} />}
    {l.length ? <ul className="list">{l.slice(0, n).map(r => { const x = row(r); return <li key={r.id}><div className="row" style={{ gap: 4 }}>{x.lead}<button className="item" onClick={() => setEd(r)}><span className="grow"><span className="t">{x.t}</span>{x.s && <span className="s">{x.s}</span>}</span>{x.v !== undefined && <span className="v">{x.v}</span>}</button></div>{x.bar !== undefined && <div style={{ paddingBottom: 14 }}><Bar v={x.bar} label="Progress" /></div>}</li> })}</ul>
      : <p className="empty">{q ? 'Nothing matches.' : empty}</p>}
    {l.length > n && <button className="link" onClick={() => setN(n + 20)}>Show more ({l.length - n})</button>}
    {ed && <RecSheet c={c} fields={fields} title={ed === 'new' ? `New ${noun}` : `Edit ${noun}`} rec={ed === 'new' ? null : ed} init={init} onClose={() => setEd(null)} onSaved={onSaved} />}
  </Card>
}
export const when = (r: { date: string }) => r.date === today() ? 'Today' : r.date.slice(0, 4) === today().slice(0, 4) ? fmt(r.date) : fmtFull(r.date)
export const cash = (n: number, dp?: number) => { const c = get().profile.currency; try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: c, maximumFractionDigits: dp ?? (Number.isInteger(n) ? 0 : 2), minimumFractionDigits: dp ?? (Number.isInteger(n) ? 0 : 2) }).format(n) } catch { return n.toFixed(0) + ' ' + c } }
export const plural = (n: number, w: string) => `${n.toLocaleString('en-GB')} ${w}${n === 1 ? '' : 's'}`
