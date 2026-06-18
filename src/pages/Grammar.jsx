// Grammar.jsx — personalized from the user's real writing mistakes.
// Each mistake category (verb tense, article, spelling, …) becomes a lesson card
// listing the actual wrong → right corrections and explanations from your essays.
import { useState } from 'react'
import { useStore, speak } from '../store.jsx'
import { Icon } from '../components/Icon.jsx'
import { Card, Btn, Chip, Badge, Empty, PageHead } from '../components/ui.jsx'

const titleCase = (s) => s.replace(/\b\w/g, c => c.toUpperCase())

export function Grammar({ go }) {
  const { state } = useStore()
  const mistakes = state.mistakes
  const [cat, setCat] = useState('All')
  const [open, setOpen] = useState(null)

  // Group mistakes by category.
  const groups = {}
  mistakes.forEach(m => { const t = m.type || 'general'; (groups[t] = groups[t] || []).push(m) })
  const types = Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length)
  const cats = ['All', ...types]
  const shown = (cat === 'All' ? types : types.filter(t => t === cat))

  if (mistakes.length === 0) {
    return (
      <div className="screen">
        <PageHead title="Grammar" sub="Your personal grammar notes, built from your writing." />
        <Empty icon="grammar" title="No grammar notes yet" sub="Write something in the Writing tab and submit it for feedback. Every mistake the tutor finds becomes a personalized lesson here." />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Btn variant="primary" icon="pen" onClick={() => go('writing')}>Go to Writing</Btn>
        </div>
      </div>
    )
  }

  const openId = open ?? shown[0]

  return (
    <div className="screen">
      <PageHead title="Grammar" sub={`${mistakes.length} ${mistakes.length === 1 ? 'note' : 'notes'} from your writing · ${types.length} ${types.length === 1 ? 'category' : 'categories'}`} />
      <div className="filter-row" style={{ marginBottom: 18 }}>
        {cats.map(c => <Chip key={c} active={cat === c} onClick={() => { setCat(c); setOpen(null) }}>{c === 'All' ? 'All' : titleCase(c)} {c !== 'All' && <span className="chip-count">{groups[c].length}</span>}</Chip>)}
      </div>
      <div className="grammar-list">
        {shown.map(t => {
          const items = groups[t]
          const isOpen = openId === t
          return (
            <Card key={t} className={'grammar-item ' + (isOpen ? 'open' : '')} pad={false}>
              <button className="grammar-head" onClick={() => setOpen(o => o === t ? '__none' : t)}>
                <div className="grammar-head-main">
                  <div className="grammar-title-row"><h3>{titleCase(t)}</h3><Badge tone="warn">{items.length}×</Badge></div>
                  <div className="grammar-prog"><span className="muted-sm">{items.length} {items.length === 1 ? 'correction' : 'corrections'} to review</span></div>
                </div>
                <Icon name="chevronDown" size={18} className={'chev ' + (isOpen ? 'rot' : '')} />
              </button>
              {isOpen && (
                <div className="grammar-body">
                  <div className="fb-corrections" style={{ width: '100%' }}>
                    {items.map((m, i) => (
                      <div key={m.id || i} className="correction">
                        <div className="corr-line">
                          <span className="corr-wrong">{m.original}</span>
                          <Icon name="arrowRight" size={14} />
                          <span className="corr-right">{m.correction}</span>
                          <button className="icon-btn" title="Pronounce correction" onClick={() => speak(m.correction)}><Icon name="volume" size={14} /></button>
                        </div>
                        {m.explanation && <p className="corr-why">{m.explanation}</p>}
                        {m.topic && <p className="corr-why" style={{ opacity: .7 }}>From: “{m.topic}”</p>}
                      </div>
                    ))}
                  </div>
                  <Btn variant="primary" size="sm" icon="pen" onClick={() => go('writing')}>Practice in Writing</Btn>
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
