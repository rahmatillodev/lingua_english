// Flashcards.jsx
import { useState, useMemo } from 'react'
import { useStore, speak } from '../store.jsx'
import { Icon } from '../components/Icon.jsx'
import { Card, Btn, Badge, Progress, Ring, PageHead, Empty } from '../components/ui.jsx'

export function Flashcards({ go }) {
  const { state, actions } = useStore()
  const due = useMemo(() => state.vocab.filter(v => new Date(v.due) <= new Date()), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [deck, setDeck] = useState(due.length ? due : state.vocab.slice(0, 8))
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [dirn, setDirn] = useState('en-uz')
  const [done, setDone] = useState([])
  const [finished, setFinished] = useState(deck.length === 0)

  const card = deck[i]
  const progress = deck.length ? (i / deck.length) * 100 : 0

  if (!state.vocab.length) {
    return (
      <div className="screen">
        <PageHead title="Flashcards" sub="Spaced repetition — cards you struggle with come back sooner." />
        <Empty icon="cards" title="No cards to review yet" sub="Save words from the Translator (or add them in the Vocabulary bank) and they'll appear here as flashcards." />
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <Btn variant="primary" icon="languages" onClick={() => go('translator')}>Open translator</Btn>
          <Btn variant="ghost" icon="book" onClick={() => go('vocabulary')}>Vocabulary bank</Btn>
        </div>
      </div>
    )
  }

  const answer = (known) => {
    if (!card) return
    actions.reviewWord(card.id, known)
    const rec = { word: card.word, known }
    const next = i + 1
    setDone(d => [...d, rec])
    if (next >= deck.length) { setFinished(true); actions.logReview(next) }
    else { setI(next); setFlipped(false) }
  }
  const restart = () => {
    const reshuffled = [...state.vocab].sort(() => Math.random() - 0.5).slice(0, 8)
    setDeck(reshuffled); setI(0); setFlipped(false); setDone([]); setFinished(false)
  }
  const shuffle = () => { setDeck(d => [...d].sort(() => Math.random() - 0.5)); setI(0); setFlipped(false) }

  if (finished) {
    const knownCount = done.filter(d => d.known).length
    return (
      <div className="screen">
        <PageHead title="Flashcards" />
        <div className="fc-summary">
          <Card className="fc-summary-card">
            <div className="summary-ring"><Ring value={knownCount} max={done.length || 1} size={120} stroke={10} label={done.length ? Math.round(knownCount / done.length * 100) + '%' : '—'} sub="recalled" /></div>
            <h2>Session complete</h2>
            <p className="muted">You reviewed <strong>{done.length}</strong> {done.length === 1 ? 'card' : 'cards'} · knew <strong>{knownCount}</strong>, learning <strong>{done.length - knownCount}</strong>.</p>
            <div className="summary-list">
              {done.map((d, k) => (
                <div key={k} className="summary-row">
                  <span>{d.word}</span>
                  <Badge tone={d.known ? 'good' : 'accent'}>{d.known ? 'Known' : 'Review again'}</Badge>
                </div>
              ))}
            </div>
            <div className="summary-cta">
              <Btn variant="primary" icon="rotate" onClick={restart}>New session</Btn>
              <Btn variant="ghost" icon="book" onClick={() => go('vocabulary')}>Vocabulary bank</Btn>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="screen">
      <PageHead title="Flashcards" sub="Spaced repetition — cards you struggle with come back sooner.">
        <div className="fc-tools">
          <div className="seg">
            <button className={dirn === 'en-uz' ? 'on' : ''} onClick={() => { setDirn('en-uz'); setFlipped(false) }}>EN → UZ</button>
            <button className={dirn === 'uz-en' ? 'on' : ''} onClick={() => { setDirn('uz-en'); setFlipped(false) }}>UZ → EN</button>
          </div>
          <Btn variant="ghost" size="sm" icon="rotate" onClick={shuffle}>Shuffle</Btn>
        </div>
      </PageHead>

      <div className="fc-stage">
        <div className="fc-progress">
          <span className="muted-sm">{i + 1} / {deck.length}</span>
          <Progress value={progress} />
        </div>

        <div className="flashcard" onClick={() => setFlipped(f => !f)}>
          <div className={'flashcard-inner ' + (flipped ? 'flipped' : '')}>
            <div className="fc-face fc-front">
              <span className="fc-tag">{dirn === 'en-uz' ? 'English' : 'Uzbek'}</span>
              <div className="fc-word">{dirn === 'en-uz' ? card.word : card.uz}</div>
              {dirn === 'en-uz' && card.pos && <span className="fc-pos">{card.pos}</span>}
              <button className="icon-btn fc-audio" onClick={(e) => { e.stopPropagation(); speak(card.word) }}><Icon name="volume" size={18} /></button>
              <span className="fc-hint">Click to reveal</span>
            </div>
            <div className="fc-face fc-back">
              <span className="fc-tag">{dirn === 'en-uz' ? 'Uzbek' : 'English'}</span>
              <div className="fc-word">{dirn === 'en-uz' ? card.uz : card.word}</div>
              {card.def && <p className="fc-def">{card.def}</p>}
              {card.example && <p className="fc-ex">"{card.example}"</p>}
            </div>
          </div>
        </div>

        <div className="fc-controls">
          {!flipped ? (
            <Btn variant="primary" size="lg" full icon="rotate" onClick={() => setFlipped(true)}>Show answer</Btn>
          ) : (
            <div className="fc-judge">
              <button className="judge-btn judge-no" onClick={() => answer(false)}><Icon name="rotate" size={18} /><span>Still learning</span></button>
              <button className="judge-btn judge-yes" onClick={() => answer(true)}><Icon name="check" size={18} /><span>I knew it</span></button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
