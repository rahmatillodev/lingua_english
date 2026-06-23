// Writing.jsx — wired to the real Gemini checkWriting() + generateTopic() APIs.
import { useState } from 'react'
import { useStore, WRITING_TOPICS } from '../store.jsx'
import { checkWriting, generateTopic } from '../api/gemini.js'
import { Icon } from '../components/Icon.jsx'
import { Card, Btn, Badge, Progress, Ring, PageHead, Sparkline } from '../components/ui.jsx'

// Maps the Gemini feedback shape onto the design's feedback shape:
//   {score 0-100, grammar/vocab/coherence 0-10, summary, corrections[], suggestions[]}
async function aiFeedback(topic, essay) {
  try {
    const r = await checkWriting({ topic, userText: essay })
    const grammar = (r.scores?.grammar ?? 3) * 2
    const vocab = (r.scores?.vocabulary ?? 3) * 2
    const coherence = (r.scores?.ideas ?? 3) * 2
    const score = Math.round(((grammar + vocab + coherence) / 30) * 100)
    const mistakes = (r.errors || []).map(e => ({ original: e.original, correction: e.correction, explanation: e.explanation, type: e.type || 'general' }))
    const corrections = mistakes.slice(0, 4).map(e => ({ wrong: e.original, right: e.correction, why: e.explanation }))
    const types = [...new Set(mistakes.map(e => e.type))].slice(0, 3)
    const suggestions = types.length
      ? types.map(t => `Watch your ${t} — review the corrections above.`)
      : ['Vary your sentence openings.', 'Replace plain words like "good" and "very" with stronger ones.']
    return { score, grammar, vocab, coherence, summary: r.overallComment || 'Nice work!', corrections, suggestions, mistakes }
  } catch (e) {
    // Fallback heuristic when the AI is unavailable.
    const words = essay.trim().split(/\s+/).filter(Boolean).length
    const score = Math.min(95, 55 + Math.min(30, Math.round(words / 8)))
    return {
      score, grammar: 6, vocab: 6, coherence: 7,
      summary: e?.message ? `Offline feedback (${e.message})` : 'Solid effort! Connect AI for detailed, sentence-level feedback.',
      corrections: [{ wrong: 'i think', right: 'I think', why: 'Always capitalise the pronoun "I".' }],
      suggestions: ['Add a clear topic sentence to each paragraph.', 'Try replacing "good" and "very" with stronger adjectives.'],
      mistakes: [{ original: 'i think', correction: 'I think', explanation: 'Always capitalise the pronoun "I".', type: 'capitalization' }],
    }
  }
}

export function Writing() {
  const { state, actions } = useStore()
  const [view, setView] = useState('pick') // pick | write | feedback
  const [topic, setTopic] = useState(null)
  const [essay, setEssay] = useState('')
  const [fb, setFb] = useState(null)
  const [loading, setLoading] = useState(false)
  const [genLoading, setGenLoading] = useState(false)

  const words = essay.trim().split(/\s+/).filter(Boolean).length
  const usedMust = topic ? topic.must.filter(m => essay.toLowerCase().includes(m.toLowerCase())) : []

  const start = (t) => { setTopic(t); setEssay(''); setFb(null); setView('write') }

  // Generate a fresh topic with the AI, mapped onto the design's topic shape.
  const generate = async () => {
    setGenLoading(true)
    try {
      const t = await generateTopic('Intermediate')
      const must = (t.requiredWords || []).map(w => w.en).filter(Boolean).slice(0, 5)
      start({ level: 'AI', topic: t.topic, req: [t.instructions].filter(Boolean), must })
    } catch (e) {
      alert(e?.message || 'Could not generate a topic right now.')
    } finally {
      setGenLoading(false)
    }
  }

  const submit = async () => {
    setLoading(true); setView('feedback')
    const r = await aiFeedback(topic.topic, essay)
    setFb(r); setLoading(false)
    actions.addWriting(
      {
        topic: topic.topic, level: topic.level, words, score: r.score,
        grammar: r.grammar, vocab: r.vocab, coherence: r.coherence,
        vocabUsed: topic.must || [],
        // Persist the full feedback + essay so it can be re-opened later.
        essay, summary: r.summary, corrections: r.corrections || [], suggestions: r.suggestions || [],
        req: topic.req || [],
      },
      r.mistakes,
    )
  }

  // Re-open a previously scored essay (read-only feedback view).
  const review = (w) => {
    setTopic({ topic: w.topic, level: w.level, must: w.vocabUsed || [], req: w.req || [] })
    setEssay(w.essay || '')
    setFb({
      score: w.score, grammar: w.grammar, vocab: w.vocab, coherence: w.coherence,
      summary: w.summary || 'No saved summary for this essay.',
      corrections: w.corrections || [], suggestions: w.suggestions || [],
    })
    setLoading(false)
    setView('feedback')
  }

  if (view === 'pick') {
    return (
      <div className="screen">
        <PageHead title="Writing Practice" sub="Pick a prompt, write, and get instant AI feedback on grammar, vocabulary and flow.">
          <Btn variant="primary" icon="sparkles" disabled={genLoading} onClick={generate}>{genLoading ? 'Generating…' : 'New AI topic'}</Btn>
        </PageHead>
        <div className="topics-grid">
          {WRITING_TOPICS.map((t, i) => (
            <Card key={i} className="topic-card" hover>
              <Badge tone={t.level === 'Beginner' ? 'good' : t.level === 'Advanced' ? 'warn' : 'accent'}>{t.level}</Badge>
              <h3 className="topic-title">{t.topic}</h3>
              <ul className="topic-req">{t.req.map((r, j) => <li key={j}><Icon name="check" size={13} />{r}</li>)}</ul>
              <div className="topic-must">
                <span className="muted-sm">Use these:</span>
                {t.must.map(m => <span key={m} className="must-pill">{m}</span>)}
              </div>
              <Btn variant="primary" full icon="pen" onClick={() => start(t)}>Start writing</Btn>
            </Card>
          ))}
        </div>
        <div className="writing-history">
          <div className="kicker">Past essays</div>
          {state.writing.length === 0 && <p className="muted-sm" style={{ marginTop: 10 }}>No essays yet. Pick a topic above, write, and your scored essays will collect here.</p>}
          {state.writing.length > 0 && <p className="muted-sm" style={{ marginTop: 6 }}>Tap any essay to review its feedback again.</p>}
          <div className="wh-list">
            {state.writing.map(w => (
              <Card key={w.id} className="wh-item" hover role="button" tabIndex={0} title="Review this essay's feedback"
                onClick={() => review(w)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); review(w) } }}>
                <div className="wh-score" style={{ '--s': w.score }}>{w.score}</div>
                <div className="wh-main">
                  <div className="wh-topic">{w.topic}</div>
                  <div className="wh-meta">{w.level} · {w.words} words · {new Date(w.date).toLocaleDateString()}</div>
                </div>
                <Sparkline data={[w.grammar, w.vocab, w.coherence].map(x => x * 10)} w={70} h={28} />
                <Icon name="arrowRight" size={16} className="wh-go" />
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (view === 'write') {
    return (
      <div className="screen">
        <PageHead title="Writing Practice">
          <Btn variant="ghost" size="sm" icon="arrowLeft" onClick={() => setView('pick')}>Topics</Btn>
        </PageHead>
        <div className="write-layout">
          <Card className="write-editor">
            <div className="write-prompt">
              <Badge tone="accent">{topic.level}</Badge>
              <h3>{topic.topic}</h3>
            </div>
            <textarea className="essay-input" placeholder="Start writing your essay here…" value={essay} onChange={e => setEssay(e.target.value)} autoFocus />
            <div className="write-foot">
              <div className="wc"><strong>{words}</strong> words</div>
              <Btn variant="primary" icon="sparkles" disabled={words < 20} onClick={submit}>Get feedback</Btn>
            </div>
          </Card>
          <Card className="write-side">
            <div className="kicker">Requirements</div>
            <ul className="side-req">{topic.req.map((r, j) => <li key={j}><Icon name="check" size={13} />{r}</li>)}</ul>
            <div className="kicker" style={{ marginTop: 18 }}>Required vocabulary</div>
            <div className="must-track">
              {topic.must.map(m => {
                const used = essay.toLowerCase().includes(m.toLowerCase())
                return <div key={m} className={'must-row ' + (used ? 'used' : '')}><span className="must-check">{used && <Icon name="check" size={12} />}</span>{m}</div>
              })}
            </div>
            <div className="must-progress"><span className="muted-sm">{usedMust.length}/{topic.must.length} used</span><Progress value={usedMust.length} max={topic.must.length || 1} /></div>
          </Card>
        </div>
      </div>
    )
  }

  // feedback
  return (
    <div className="screen">
      <PageHead title="Writing Feedback">
        <Btn variant="ghost" size="sm" icon="arrowLeft" onClick={() => setView('pick')}>Done</Btn>
      </PageHead>
      {loading || !fb ? (
        <Card className="fb-loading"><div className="ai-pulse"><Icon name="sparkles" size={22} /></div><p>Analysing your writing…</p></Card>
      ) : (
        <div className="fb-layout">
          <div className="fb-main">
            <Card className="fb-score-card">
              <div className="fb-score-big" style={{ '--s': fb.score }}>
                <Ring value={fb.score} size={130} stroke={11} label={fb.score} sub="/ 100" />
              </div>
              <div className="fb-bars">
                {[['Grammar', fb.grammar], ['Vocabulary', fb.vocab], ['Coherence', fb.coherence]].map(([l, v]) => (
                  <div key={l} className="fb-bar">
                    <div className="fb-bar-top"><span>{l}</span><strong>{v}/10</strong></div>
                    <Progress value={v} max={10} />
                  </div>
                ))}
                <p className="fb-summary">{fb.summary}</p>
              </div>
            </Card>
            {fb.corrections && fb.corrections.length > 0 && (
              <Card className="fb-corrections">
                <div className="kicker">Corrections</div>
                {fb.corrections.map((c, i) => (
                  <div key={i} className="correction">
                    <div className="corr-line"><span className="corr-wrong">{c.wrong}</span><Icon name="arrowRight" size={14} /><span className="corr-right">{c.right}</span></div>
                    {c.why && <p className="corr-why">{c.why}</p>}
                  </div>
                ))}
              </Card>
            )}
          </div>
          <Card className="fb-suggestions">
            <div className="kicker">Suggestions</div>
            <ul className="sugg-list">{(fb.suggestions || []).map((s, i) => <li key={i}><span className="sugg-num">{i + 1}</span>{s}</li>)}</ul>
            <Btn variant="primary" full icon="pen" onClick={() => start(topic)}>Rewrite this essay</Btn>
            <Btn variant="ghost" full icon="list" onClick={() => setView('pick')}>Try another topic</Btn>
          </Card>
        </div>
      )}
    </div>
  )
}
