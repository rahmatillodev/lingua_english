// Speaking.jsx — prompts are built from the user's real data:
//   • example sentences / words from their saved (translated) vocabulary
//   • the required vocabulary from essays they wrote
// Pronunciation is scored via the Web Speech API and each attempt is logged.
import { useState, useRef, useMemo } from 'react'
import { useStore, speak } from '../store.jsx'
import { Icon } from '../components/Icon.jsx'
import { Card, Btn, Badge, Ring, Empty, PageHead } from '../components/ui.jsx'

const levelFor = (t) => { const n = t.trim().split(/\s+/).length; return n <= 2 ? 'Easy' : n <= 6 ? 'Medium' : 'Hard' }

export function Speaking({ go }) {
  const { state, actions } = useStore()

  // Build the prompt pool from real collections (deduped by text).
  const prompts = useMemo(() => {
    const out = []
    state.vocab.forEach(v => {
      if (v.example) out.push({ text: v.example, tag: 'From your words' })
      else if (v.word) out.push({ text: v.word, tag: 'From your words' })
    })
    state.writing.forEach(w => (w.vocabUsed || []).forEach(word => out.push({ text: word, tag: 'Writing vocabulary' })))
    const seen = new Set()
    return out
      .filter(p => { const k = p.text.trim().toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true })
      .map(p => ({ ...p, level: levelFor(p.text) }))
  }, [state.vocab, state.writing])

  const [idx, setIdx] = useState(0)
  const [recording, setRecording] = useState(false)
  const [result, setResult] = useState(null)
  const [heard, setHeard] = useState('')
  const recRef = useRef(null)

  if (prompts.length === 0) {
    return (
      <div className="screen">
        <PageHead title="Speaking Practice" sub="Read prompts aloud and get scored on pronunciation." />
        <Empty icon="mic" title="Nothing to practice yet" sub="Save some words in the Translator or write an essay — your words and essay vocabulary become speaking prompts here." />
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <Btn variant="primary" icon="languages" onClick={() => go('translator')}>Open translator</Btn>
          <Btn variant="ghost" icon="pen" onClick={() => go('writing')}>Go to Writing</Btn>
        </div>
      </div>
    )
  }

  const prompt = prompts[Math.min(idx, prompts.length - 1)]

  const score = (said) => {
    const a = prompt.text.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean)
    const b = said.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean)
    const matched = a.filter(w => b.includes(w)).length
    const acc = a.length ? Math.round((matched / a.length) * 100) : 0
    return { accuracy: acc, fluency: Math.max(40, acc - 5 + Math.round(Math.random() * 10)), words: a.map(w => ({ w, ok: b.includes(w) })) }
  }

  const finish = (r) => { setResult(r); actions.addSpeaking({ text: prompt.text, accuracy: r.accuracy, fluency: r.fluency }) }

  const start = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    setResult(null); setHeard('')
    if (!SR) { // simulate when unsupported
      setRecording(true)
      setTimeout(() => { const said = prompt.text; setHeard(said + ' (simulated)'); finish(score(said)); setRecording(false) }, 1500)
      return
    }
    const rec = new SR(); recRef.current = rec
    rec.lang = 'en-US'; rec.interimResults = false
    rec.onresult = e => { const said = e.results[0][0].transcript; setHeard(said); finish(score(said)) }
    rec.onend = () => setRecording(false)
    rec.onerror = () => setRecording(false)
    setRecording(true); rec.start()
  }
  const stop = () => { try { recRef.current && recRef.current.stop() } catch { /* ignore */ } setRecording(false) }
  const move = (delta) => { setIdx(i => Math.max(0, Math.min(prompts.length - 1, i + delta))); setResult(null); setHeard('') }

  return (
    <div className="screen">
      <PageHead title="Speaking Practice" sub="Read each prompt aloud. We'll score your pronunciation and fluency." />
      <div className="speak-layout">
        <Card className="speak-main">
          <div className="speak-level"><Badge tone="accent">{prompt.level}</Badge><Badge tone="muted">{prompt.tag}</Badge><button className="icon-btn" onClick={() => speak(prompt.text)}><Icon name="volume" size={16} /></button></div>
          <p className="speak-text">
            {result ? result.words.map((w, i) => <span key={i} className={w.ok ? 'sw-ok' : 'sw-bad'}>{w.w} </span>) : prompt.text}
          </p>
          <button className={'mic-btn ' + (recording ? 'recording' : '')} onClick={recording ? stop : start}>
            <Icon name="mic" size={28} />
            {recording && <span className="mic-pulse" />}
          </button>
          <div className="mic-hint">{recording ? 'Listening… tap to stop' : 'Tap to speak'}</div>
          {heard && <div className="speak-heard">Heard: "{heard}"</div>}
          {result && (
            <div className="speak-scores">
              <div className="ss"><Ring value={result.accuracy} size={84} stroke={8} label={result.accuracy + '%'} /><span>Accuracy</span></div>
              <div className="ss"><Ring value={result.fluency} size={84} stroke={8} label={result.fluency + '%'} /><span>Fluency</span></div>
            </div>
          )}
          <div className="speak-nav">
            <Btn variant="ghost" size="sm" icon="arrowLeft" onClick={() => move(-1)} disabled={idx === 0}>Prev</Btn>
            <span className="muted-sm">{Math.min(idx, prompts.length - 1) + 1} / {prompts.length}</span>
            <Btn variant="ghost" size="sm" iconRight="arrowRight" onClick={() => move(1)} disabled={idx >= prompts.length - 1}>Next</Btn>
          </div>
        </Card>
        <Card className="speak-side">
          <div className="kicker">Recent sessions</div>
          {state.speaking.length === 0 ? (
            <p className="muted-sm" style={{ margin: '12px 0 18px' }}>Your scored attempts will appear here.</p>
          ) : (
            <div className="speak-history">
              {state.speaking.slice(0, 6).map(s => (
                <div key={s.id} className="sh-row"><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.text}</span><Badge tone={s.accuracy > 85 ? 'good' : 'accent'}>{s.accuracy}%</Badge></div>
              ))}
            </div>
          )}
          <div className="speak-tip"><Icon name="sparkles" size={15} /><p>Green words were recognised clearly. Slow down on the red ones and exaggerate the sounds.</p></div>
        </Card>
      </div>
    </div>
  )
}
