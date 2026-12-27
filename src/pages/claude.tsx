import { useState } from 'react'
import { update, useLocked, useStore } from '../lib/store'
import { Card, Confirm, Switch, toast } from '../ui/kit'
import { badKey, checkKey, connected, context, MODELS, SHARE } from '../lib/claude'
import { PREVIEW } from '../lib/platform'
import type { Ai } from '../lib/types'

export function ClaudeCard() {
  const s = useStore(), locked = useLocked(), on = connected(s), [key, setKey] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  if (PREVIEW) return <Card title="Claude coach"><p className="soft">This preview cannot reach outside services. Connect Claude in the hosted app.</p></Card>
  const connect = async () => {
    const k = key.trim(), bad = badKey(k); if (bad) return setErr(bad)
    setErr(''); setBusy(true); const problem = await checkKey(k); setBusy(false)
    if (problem) return setErr(problem)
    update(s => { s.ai.key = k; s.ai.on = true }); setKey(''); toast('Claude is connected')
  }
  const share = SHARE.filter(([k]) => (k !== 'alcohol' && k !== 'sexual') || s.profile.modules.includes(k)).filter(([k]) => k !== 'money' || s.profile.modules.includes('wealth'))
  return <Card title="Claude coach"><div className="stack">
    {on ? <p className="soft">Connected. Your coach replies with Claude when you are online, and with its own written guidance when you are not.</p>
      : <p className="soft">Optional. Let Claude, Anthropic’s AI, answer in your coach. When it is on, the messages you write there and the records you switch on below go from this device to Anthropic. Everything else stays here.</p>}
    <div><h3>What Claude may see</h3><ul className="list">{share.map(([k, l, h]) => <li key={k} style={{ padding: '10px 0' }}><Switch label={l} hint={h} on={s.ai.share[k]} set={v => update(s => { s.ai.share[k] = v })} /></li>)}</ul>
      <details className="sent"><summary>See exactly what is sent</summary><pre>{context(s)}</pre></details></div>
    {on ? <><label className="field"><span>Model</span><select value={s.ai.model} onChange={e => { const v = e.target.value as Ai['model']; update(s => { s.ai.model = v }) }}>{Object.entries(MODELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <div className="row start wrap"><a className="btn gold" href="#coach">Talk to your coach</a><Confirm label="Disconnect Claude" ask="Remove your API key from this device?" yes="Disconnect" run={() => { update(s => { s.ai.on = false; s.ai.key = '' }); toast('Claude disconnected') }} /></div></>
      : <form className="stack tight" onSubmit={e => { e.preventDefault(); connect() }}><label className="field"><span>Your Anthropic API key</span><input type="password" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="sk-ant-…" value={key} onChange={e => { setKey(e.target.value); setErr('') }} aria-invalid={!!err} /></label>
        {err && <p role="alert" style={{ color: '#f0a088' }}>{err}</p>}<button className="btn gold" disabled={busy}>{busy ? 'Checking…' : 'Connect Claude'}</button>
        <p className="faint small">Create a key at <a className="inline" href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">platform.claude.com</a> and set a spending limit there. It is billed by use, separately from a Claude subscription.</p></form>}
    <p className="note">{locked ? 'Your key is encrypted with your passcode.' : 'Your key is stored on this device. Set a passcode under Privacy to encrypt it.'} It is never included in backups. Anthropic keeps API messages for a limited time under its own terms, and Claude Opus requires 30 days. Claude can be wrong and is not a doctor or therapist.</p>
  </div></Card>
}
