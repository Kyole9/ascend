/** All dates are local calendar days as YYYY-MM-DD strings; arithmetic goes through UTC so DST never shifts a day. */
const p = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
export const today = () => iso(new Date())
const utc = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) }
const fromUtc = (n: number) => new Date(n).toISOString().slice(0, 10)
export const addDays = (s: string, n: number) => fromUtc(utc(s) + n * 864e5)
/** Whole days from a to b (positive when b is later). */
export const diff = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 864e5)
/** Monday = 0 … Sunday = 6 */
export const weekday = (s: string) => (new Date(utc(s)).getUTCDay() + 6) % 7
export const weekStart = (s: string) => addDays(s, -weekday(s))
export const monthStart = (s: string) => s.slice(0, 7) + '-01'
export const monthDays = (s: string) => new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7), 0)).getUTCDate()
export const monthEnd = (s: string) => s.slice(0, 8) + p(monthDays(s))
export const range = (from: string, to: string) => { const out: string[] = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(d); return out }
const f = (s: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }).format(utc(s))
export const fmt = (s: string) => f(s, { day: 'numeric', month: 'short' })
export const fmtLong = (s: string) => f(s, { weekday: 'long', day: 'numeric', month: 'long' })
export const fmtFull = (s: string) => f(s, { day: 'numeric', month: 'short', year: 'numeric' })
export const fmtMonth = (s: string) => f(s, { month: 'long', year: 'numeric' })
export const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const WDL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(utc(s)) && fromUtc(utc(s)) === s
