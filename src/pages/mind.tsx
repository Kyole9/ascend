import { useState } from 'react'
import { recs, saveRec, useStore } from '../lib/store'
import { Card, go, Head, InlineForm, plural, Records, Stats, Tabs, toast, useToday, when, type Field } from '../ui/kit'
import { Timer } from '../ui/tools'
import { PROMPTS, STOIC, TRIGGERS } from '../lib/content'
import { addDays, monthStart } from '../lib/date'
import { pick } from './today'
import { Chart } from '../ui/charts'

const CONTROL: Field[] = [{ k: 'title', label: 'What is on your mind?', type: 'area', req: true }, { k: 'mine', label: 'What part is up to you?', type: 'area', req: true, ph: 'My effort, my words, when I ask for help' }, { k: 'not', label: 'What part is not?', type: 'area', req: true, ph: 'Their opinion, the outcome, the past' }, { k: 'step', label: 'One action from the first list', req: true }]
const NEG: Field[] = [{ k: 'title', label: 'What could go wrong, or be lost?', type: 'area', req: true }, { k: 'meet', label: 'If it happened, how would you meet it?', type: 'area', req: true }, { k: 'prevent', label: 'What could you do now to make it less likely?', type: 'area' }, { k: 'value', label: 'What does this make you value today?', type: 'area' }]
const ANGER: Field[] = [
  { k: 'kind', label: 'What did you feel?', type: 'chips', req: true, options: ['Anger', 'Stress', 'Anxiety', 'Frustration', 'Hurt'] }, { k: 'intensity', label: 'How strong?', type: 'scale', max: 10, req: true, ends: ['Mild', 'Overwhelming'] },
  { k: 'title', label: 'What happened? Facts only.', type: 'area', req: true }, { k: 'story', label: 'What did you tell yourself about it?', type: 'area' }, { k: 'trigger', label: 'What was behind it?', type: 'chips', options: TRIGGERS }, { k: 'other', label: 'How might a calm friend describe it?', type: 'area' }, { k: 'did', label: 'What did you do, or what will you do?', type: 'area' }]
export function Mind({ tab }: { tab: string }) {
  const s = useStore(), d = useToday(), q = pick(STOIC, d), [min, setMin] = useState(5)
  const med = recs(s, 'meditation'), mTotal = med.reduce((a, r) => a + r.minutes, 0)
  const log = (m: number) => { saveRec('meditation', { minutes: m, title: `${m} minutes` }); toast(`${plural(m, 'minute')} logged`) }
  return <><Head title="Stoic mindset" sub="Meet the world with judgement, not reflex." />
    <Tabs page="stoic" cur={tab} tabs={[['', 'Reflect'], ['meditate', 'Meditate'], ['control', 'Control'], ['gratitude', 'Gratitude'], ['negative', 'Rehearse'], ['anger', 'Anger and stress']]} />
    {tab === '' && <div className="cols"><Card><blockquote className="quote" style={{ fontSize: 28 }}>{q.text}</blockquote><p className="faint small" style={{ margin: '14px 0 18px' }}>After {q.who}, {q.ref}. A plain-English rendering, not a published translation.</p>
      <InlineForm fields={[{ k: 'text', label: q.ask, type: 'area', req: true }]} label="Save reflection" onSave={o => { saveRec('stoic', { title: q.ask, text: o.text, ref: `${q.who}, ${q.ref}` }); toast('Reflection saved') }} /></Card>
      <Records c="stoic" title="Reflections" noun="reflection" addLabel="Free entry" fields={[{ k: 'title', label: 'Question or title', req: true, def: () => pick(PROMPTS, d) }, { k: 'text', label: 'Your thoughts', type: 'area', req: true }]} row={r => ({ t: r.title, s: `${when(r)} · ${r.text}` })} empty="Your answers gather here. Reread them in a month." /></div>}
    {tab === 'meditate' && <div className="cols"><Card title="Sit"><p className="soft">Sit upright. Follow the breath. When the mind leaves, notice, and come back. The coming back is the exercise.</p>
      <div className="chips" style={{ margin: '16px 0' }} role="group" aria-label="Minutes">{[3, 5, 10, 15, 20, 30].map(n => <button key={n} className="chip" aria-pressed={min === n} onClick={() => setMin(n)}>{n} min</button>)}</div>
      <Timer key={min} minutes={min} onDone={() => log(min)} onStop={log} /></Card>
      <div className="stack"><Card title="Practice"><Stats items={[['Sessions', med.length], ['Minutes', mTotal], ['This month', med.filter(r => r.date >= monthStart(d)).reduce((a, r) => a + r.minutes, 0)]]} /></Card>
        <Records c="meditation" title="Sessions" noun="session" fields={[{ k: 'minutes', label: 'Minutes', type: 'num', req: true, min: 1, max: 600, int: true }, { k: 'text', label: 'Anything you noticed', type: 'area' }]} row={r => ({ t: plural(r.minutes, 'minute'), s: [when(r), r.text].filter(Boolean).join(' · ') })} empty="Finish a sit and it is logged here." /></div></div>}
    {tab === 'control' && <div className="cols"><Card title="Yours, and not yours"><p className="soft" style={{ marginBottom: 16 }}>Epictetus began his handbook here. Put your energy only where it can act.</p><InlineForm fields={CONTROL} label="Save" onSave={o => { saveRec('control', o); toast('Sorted. Now take the step.') }} /></Card>
      <Records c="control" title="Past exercises" noun="exercise" fields={CONTROL} row={r => ({ t: r.title, s: `${when(r)} · Step: ${r.step}` })} empty="Nothing yet." /></div>}
    {tab === 'gratitude' && <div className="cols"><Card title="Three good things"><InlineForm fields={[{ k: 'title', label: 'First', req: true }, { k: 'b', label: 'Second' }, { k: 'c', label: 'Third' }, { k: 'why', label: 'Why did one of them happen?', type: 'area' }]} label="Save" onSave={o => { saveRec('gratitude', o); toast('Saved') }} /></Card>
      <Records c="gratitude" title="Gratitude journal" noun="entry" fields={[{ k: 'title', label: 'First', req: true }, { k: 'b', label: 'Second' }, { k: 'c', label: 'Third' }, { k: 'why', label: 'Why did one of them happen?', type: 'area' }]} row={r => ({ t: [r.title, r.b, r.c].filter(Boolean).join(', '), s: when(r) })} empty="Begin with something small and specific." /></div>}
    {tab === 'negative' && <div className="cols"><Card title="Rehearse the loss"><p className="soft" style={{ marginBottom: 16 }}>Picture briefly that something you rely on is gone. The aim is readiness and gratitude, not dread. If you are already low or anxious, choose gratitude instead today.</p><InlineForm fields={NEG} label="Save" onSave={o => { saveRec('premeditatio', o); toast('Saved. Now return to what you have.') }} /></Card>
      <Records c="premeditatio" title="Past rehearsals" noun="rehearsal" fields={NEG} row={r => ({ t: r.title, s: `${when(r)} · ${r.meet}` })} empty="Nothing yet." /></div>}
    {tab === 'anger' && <div className="cols"><div className="stack"><Card title="In the heat of it"><p className="soft">Say nothing yet. Three slow breaths first. The rest can wait.</p><button className="btn gold full" style={{ marginTop: 14 }} onClick={() => go('urge')}>Breathe with me</button></Card>
      <Card title="Intensity over time"><Chart name="Intensity" min={0} max={10} pts={recs(s, 'anger').filter(r => r.date > addDays(d, -90)).sort((a, b) => a.date.localeCompare(b.date) || a.ts - b.ts).map(r => ({ x: when(r), y: r.intensity }))} /></Card></div>
      <Records c="anger" title="Emotion log" noun="entry" fields={ANGER} row={r => ({ t: r.title, s: [when(r), r.kind, r.trigger].filter(Boolean).join(' · '), v: `${r.intensity}/10` })} empty="Afterwards, write what happened. Patterns show within a few entries." /></div>}
  </>
}
