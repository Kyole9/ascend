import { get } from './store'
import { toast } from '../ui/kit'
import { today } from './date'
import { count, liveHabits } from './engine'
declare const __SINGLE__: boolean
/** True for the self-contained preview build, which runs inside a sandboxed frame. */
export const PREVIEW = __SINGLE__
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true

/** Hand a generated file to the user: share sheet on touch devices, download elsewhere. */
export async function saveFile(name: string, text: string, mime: string) {
  if (PREVIEW) {
    try {
      const d = await (window as any).claude?.use?.('downloads')
      if (d) { await d.save({ filename: name, data: new Blob([text], { type: mime }) }); return }
    } catch { toast('The file was not saved.'); return }
    toast('Saving files is not available in this preview. Use Copy instead.'); return
  }
  const file = new File([text], name, { type: mime })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }) } catch (e) { if ((e as Error).name !== 'AbortError') toast('The file could not be shared.') }
    return
  }
  const a = document.createElement('a'), u = URL.createObjectURL(file)
  a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10_000)
}
export async function copy(text: string) { try { await navigator.clipboard.writeText(text); toast('Copied') } catch { toast('Copying was blocked by the browser.') } }

export const canNotify = () => !PREVIEW && 'Notification' in window
async function notify(body: string) {
  const o = { body, icon: './icon-192.png', tag: 'ascend' }
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r) await r.showNotification('ASCEND', o); else new Notification('ASCEND', o) } catch { /* not supported while closed */ }
}
/** Reminders due now. Texts never name a habit or pillar, so a lock screen gives nothing away. */
const fired = new Set<string>()
export function startReminders() {
  const tick = () => {
    const s = get(); if (!s.onboarded || !s.settings.notify) return
    const d = new Date(), hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, t = today()
    const say = (k: string, at: string | undefined, skip: boolean, text: string) => {
      if (at !== hm || skip || fired.has(t + k)) return
      fired.add(t + k); toast(text); if (canNotify() && Notification.permission === 'granted') notify(text)
    }
    say('m', s.settings.morning, !!s.checkins[t]?.morning, 'Good morning. Your check-in is ready.')
    say('e', s.settings.evening, !!s.checkins[t]?.evening, 'Time to close the day.')
    liveHabits(s).forEach(h => say(h.id, h.reminder, count(s, h, t) >= (h.period === 'day' ? h.target : 1), s.settings.discreet ? 'Time for one of your practices.' : h.name))
  }
  const i = setInterval(tick, 15_000); tick(); return () => clearInterval(i)
}
/** Repeating calendar alarms: the one kind of reminder that works on iPhone with the app closed and no server. */
export function calendarFile() {
  const s = get(), t = today().replaceAll('-', ''), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '')
  const esc = (x: string) => x.replace(/[\\;,]/g, c => '\\' + c).replace(/\n/g, '\\n')
  const ev = (id: string, at: string, name: string) => {
    const hm = at.replace(':', '')
    return ['BEGIN:VEVENT', `UID:${id}@ascend.local`, `DTSTAMP:${stamp}`, `DTSTART:${t}T${hm}00`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', `SUMMARY:${esc(name)}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(name)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']
  }
  const all = [ev('morning', s.settings.morning, 'Morning check-in'), ev('evening', s.settings.evening, 'Evening reflection'),
    ...liveHabits(s).filter(h => h.reminder).map(h => ev(h.id, h.reminder!, s.settings.discreet ? 'Practice' : h.name))]
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ASCEND//EN', 'CALSCALE:GREGORIAN', ...all.flat(), 'END:VCALENDAR', ''].join('\r\n')
}
export function csv() {
  const s = get(), q = (x: unknown) => { let v = x === undefined || x === null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x); if (/^[=+\-@]/.test(v) && isNaN(+v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v }
  const rows: unknown[][] = [['type', 'date', 'name', 'value', 'details']]
  s.habits.forEach(h => Object.entries(s.logs[h.id] ?? {}).forEach(([d, n]) => rows.push(['habit', d, h.name, n, ''])))
  Object.entries(s.checkins).forEach(([d, c]) => { if (c.morning) rows.push(['morning', d, 'mood', c.morning.mood, c.morning]); if (c.evening) rows.push(['evening', d, 'mood', c.evening.mood, c.evening]) })
  Object.entries(s.sleep).forEach(([d, x]) => rows.push(['sleep', d, 'hours', x.hours, x]))
  Object.entries(s.nutrition).forEach(([d, x]) => rows.push(['nutrition', d, 'water ml', x.water, x]))
  Object.entries(s.records).forEach(([c, l]) => l.forEach(({ id: _i, ts: _t, date, ...r }) => rows.push([c, date, r.title ?? r.name ?? '', '', r])))
  return rows.map(r => r.map(q).join(',')).join('\n')
}
