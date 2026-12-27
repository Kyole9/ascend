import type { ModuleId, State } from './types'
import { STOIC, EMERGENCY, MODULES } from './content'
import { insights, liveHabits, rate, report, reviewText, risk, sober, urgePattern } from './engine'
import { addDays, today, weekStart, diff } from './date'
import { recs } from './store'

export interface Reply { text: string[]; links?: { label: string; route: string }[]; urgent?: boolean; lines?: boolean }
const has = (q: string, ...w: string[]) => w.some(x => new RegExp(`\\b(${x})`, 'i').test(q))

/** Emergencies and withdrawal. Always checked first and answered on the device, whether or not Claude is connected. */
export function safety(s: State, q: string): Reply | null {
  const r = risk(s.alcohol.assessment)
  if (has(q, 'suicid', 'kill myself', 'end my life', 'end it all', 'self.?harm', 'hurt myself', 'want to die', 'don.?t want to live', 'no reason to live', 'better off dead')) return {
    urgent: true, lines: true, text: ['I am glad you said it. This app cannot keep you safe, but a person can, and you deserve one right now.', `If you might act on this, or are in danger: ${EMERGENCY[0].toLowerCase()}${EMERGENCY.slice(1)}`, 'If you are not in immediate danger, call or text one of these lines, or tell someone near you: “I am not okay and I need you to stay with me.”'],
  }
  if (has(q, 'seizure', 'hallucinat', 'seeing things', 'hearing things', 'severe shak', 'shaking badly', 'can.?t stop shaking', 'confused and', 'delirium', 'chest pain', 'convuls')) return {
    urgent: true, text: ['Those can be signs of dangerous alcohol withdrawal or another emergency.', EMERGENCY, 'Do not wait to see if it passes, and do not stay alone.'], links: [{ label: 'Withdrawal warning signs', route: 'alcohol-safety' }],
  }
  if (has(q, 'detox', 'taper', 'withdrawal', 'cold turkey', '(?<!protein )shakes', 'how (do|can|should) i (stop|quit) drinking', 'quit drinking', 'stop drinking')) return {
    text: ['If you drink heavily or most days, stopping suddenly can be dangerous. Speak with a doctor or an alcohol service before you stop. They can make it safe, and often easier.', 'I cannot give you a detox or tapering schedule. That needs someone who can examine you.', r === 'high' || r === 'urgent' ? 'Your own assessment pointed to a higher withdrawal risk, so please make that call first.' : 'Your assessment is a guide, not a diagnosis. If anything feels wrong after stopping, get medical help.'],
    links: [{ label: 'Safety and support', route: 'alcohol-safety' }], lines: true,
  }
  return null
}
/** Rule-based and entirely on the device. */
export function answer(s: State, q: string): Reply {
  const safe = safety(s, q); if (safe) return safe
  const t = today(), so = sober(s), r = risk(s.alcohol.assessment)
  if (has(q, 'lapse', 'relapse', 'slipped', 'i drank', 'had a drink', 'gave in', 'messed up', 'failed', 'watched porn')) return {
    text: ['Thank you for being honest about it. One day does not undo the others.', so && so.free > 0 ? `You have had ${so.free} alcohol-free days since you began. They still count.` : 'What you have learned so far still counts.', 'Two useful questions: what was happening in the hour before? And what is one thing you would change about that hour?', ...(so && (r === 'high' || r === 'moderate') ? ['If you have been drinking heavily again for several days, talk to a doctor before stopping suddenly.'] : [])],
    links: s.profile.modules.includes('alcohol') ? [{ label: 'Record and reflect', route: 'alcohol' }, { label: 'Update my plan', route: 'alcohol-plan' }] : [{ label: 'Write it down', route: 'stoic' }],
  }
  if (has(q, 'crav', 'urge', 'tempt', 'want (a|to) drink', 'need a drink', 'horny', 'porn')) {
    const sx = has(q, 'horny', 'porn', 'sex'), p = urgePattern(recs(s, sx ? 'impulses' : 'cravings'))
    return {
      text: ['Good that you stopped here first. You do not have to decide anything for the next ten minutes.', p?.best ? `“${p.best[0]}” has helped you before. Start there.` : 'Change one thing now: stand up, leave the room, drink some water.', ...(!sx && s.alcohol.reasons[0] ? [`You wrote that you are doing this for: “${s.alcohol.reasons[0]}”.`] : [])],
      links: [{ label: 'Work through it with me', route: 'urge' }],
    }
  }
  if (has(q, 'angry', 'anger', 'furious', 'rage', 'annoyed', 'irritat', 'argument')) return {
    text: ['Win some time before you speak. Breathe out slowly, longer than you breathe in, six times.', 'Then ask: what did I expect here, and was that in my control? Anger often guards something softer: hurt, fear or tiredness.', 'Seneca’s advice was simply delay. You can always be angry tomorrow, with better words.'], links: [{ label: 'Breathing', route: 'urge' }, { label: 'Log what happened', route: 'stoic-anger' }],
  }
  if (has(q, 'anxi', 'stress', 'worr', 'overwhelm', 'panic', 'nervous')) return {
    text: ['Put both feet on the floor and lengthen your exhale for one minute.', 'Then sort it: which part of this is yours to act on today, and which part is not? Take one small action on the first. Let the second wait.', 'If this feeling is there most days or is getting in the way of life, a doctor or therapist can help more than an app can.'], links: [{ label: 'Sort it', route: 'stoic-control' }, { label: 'Meditate', route: 'stoic-meditate' }],
  }
  if (has(q, 'sad', 'lonely', 'depress', 'hopeless', 'empty', 'low\\b', 'down\\b')) return {
    text: ['That sounds heavy. You do not have to improve anything tonight.', 'Three things that tend to help a little: daylight, food, and one honest message to someone who knows you.', 'If this has lasted two weeks or more, please speak to a doctor. That is a sensible step, not a dramatic one.'], links: [{ label: 'Write about it', route: 'stoic' }], lines: true,
  }
  if (has(q, 'week', 'review', 'how am i', 'how did i', 'progress', 'doing')) {
    const ws = weekStart(t), end = diff(ws, t) < 2 ? addDays(ws, -1) : t, st = diff(ws, t) < 2 ? addDays(ws, -7) : ws
    return { text: reviewText(s, report(s, st, end), report(s, addDays(st, -7), addDays(st, -1)), 'week'), links: [{ label: 'Open weekly review', route: 'progress-week' }] }
  }
  if (has(q, 'focus', 'improve', 'weak', 'what should', 'next', 'help me', 'suggest', 'better', 'stuck', 'habit')) {
    const i = insights(s).filter(x => x.kind !== 'progress').slice(0, 2)
    const low = liveHabits(s).map(h => ({ h, r: rate(s, h, addDays(t, -14), addDays(t, -1)) })).filter(x => x.r !== null).sort((a, b) => a.r! - b.r!)[0]
    return { text: i.length ? i.map(x => `${x.title}. ${x.body}`) : [low ? `Nothing urgent stands out. If you want one thing to work on, choose “${low.h.name}”.` : 'Keep your check-ins going for a few days and I will have something specific to say.'], links: i.filter(x => x.route).map(x => ({ label: `Open ${MODULES[x.route!.split('-')[0] as ModuleId]?.name.toLowerCase() ?? x.route!.split('-')[0]}`, route: x.route! })) }
  }
  if (has(q, 'motivat', 'tired', 'lazy', 'can.?t be bothered', 'procrast', 'discipline')) return {
    text: ['Motivation usually arrives after you begin. Choose the smallest honest version of today’s task and do two minutes of it.', 'If you are tired rather than reluctant, rest is the disciplined choice. Decide which it is.'], links: [{ label: 'Today’s mission', route: 'today' }],
  }
  if (has(q, 'stoic', 'reflect', 'wisdom', 'quote', 'passage', 'marcus', 'seneca', 'epictetus')) {
    const x = STOIC[Math.floor(Math.random() * STOIC.length)]
    return { text: [x.text, `After ${x.who}, ${x.ref}.`, x.ask], links: [{ label: 'Write an answer', route: 'stoic' }] }
  }
  return { text: ['I work from your records and a set of written guidance, so I understand some questions better than others.', 'Try one of the prompts below, or use words such as craving, angry, anxious, lapse, focus or week.'] }
}
