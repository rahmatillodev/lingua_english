// Vocabulary.jsx
import { useState, useMemo } from 'react'
import { useStore, speak } from '../store.jsx'
import { Icon } from '../components/Icon.jsx'
import { Card, Btn, Chip, Badge, StatusDot, Empty, PageHead } from '../components/ui.jsx'

function VocabModal({ word, onClose, onSave }) {
  const [f, setF] = useState(word || { word: '', uz: '', pos: 'noun', def: '', example: '', status: 'new', tags: [] })
  const set = (k, v) => setF(s => ({ ...s, [k]: v }))
  return (
    <div className="modal-scrim" onClick={onClose}>
      <Card className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{word ? 'Edit word' : 'Add a word'}</h3>
          <button className="icon-btn" onClick={onClose}><Icon name="x" size={18} /></button>
        </div>
        <div className="form-grid">
          <label className="field"><span>English word</span><input value={f.word} onChange={e => set('word', e.target.value)} autoFocus /></label>
          <label className="field"><span>Uzbek meaning</span><input value={f.uz} onChange={e => set('uz', e.target.value)} /></label>
          <label className="field"><span>Part of speech</span>
            <select value={f.pos} onChange={e => set('pos', e.target.value)}>
              {['noun', 'verb', 'adjective', 'adverb', 'phrase', 'interjection'].map(p => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label className="field"><span>Status</span>
            <select value={f.status} onChange={e => set('status', e.target.value)}>
              {['new', 'learning', 'known'].map(p => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label className="field field-full"><span>Definition</span><textarea rows={2} value={f.def} onChange={e => set('def', e.target.value)} /></label>
          <label className="field field-full"><span>Example sentence</span><textarea rows={2} value={f.example} onChange={e => set('example', e.target.value)} /></label>
        </div>
        <div className="modal-foot">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" icon="check" onClick={() => f.word && onSave(f)}>{word ? 'Save changes' : 'Add word'}</Btn>
        </div>
      </Card>
    </div>
  )
}

export function Vocabulary() {
  const { state, actions } = useStore()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)

  const filtered = useMemo(() => state.vocab.filter(v => {
    if (filter !== 'all' && v.status !== filter) return false
    if (q && !(v.word.toLowerCase().includes(q.toLowerCase()) || (v.uz || '').toLowerCase().includes(q.toLowerCase()))) return false
    return true
  }), [state.vocab, q, filter])

  const counts = { all: state.vocab.length, new: 0, learning: 0, known: 0 }
  state.vocab.forEach(v => counts[v.status]++)

  return (
    <div className="screen">
      <PageHead title="Vocabulary Bank" sub={`${state.vocab.length} words · ${counts.learning} in progress · ${counts.known} mastered`}>
        <Btn variant="primary" icon="plus" onClick={() => setAdding(true)}>Add word</Btn>
      </PageHead>

      <div className="vocab-controls">
        <div className="search-field">
          <Icon name="search" size={16} className="muted" />
          <input placeholder="Search words or meanings…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <div className="filter-row">
          {[['all', 'All'], ['new', 'New'], ['learning', 'Learning'], ['known', 'Known']].map(([k, l]) => (
            <Chip key={k} active={filter === k} onClick={() => setFilter(k)}>{l} <span className="chip-count">{counts[k]}</span></Chip>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Empty icon="book" title="No words here yet" sub="Add words manually or save them from the Translator." />
      ) : (
        <div className="vocab-grid">
          {filtered.map(v => (
            <Card key={v.id} className="vocab-card" hover>
              <div className="vocab-card-top">
                <div className="vocab-word-row">
                  <h3 className="vocab-word">{v.word}</h3>
                  <button className="icon-btn" onClick={() => speak(v.word)}><Icon name="volume" size={14} /></button>
                </div>
                <div className="vocab-actions">
                  <button className="icon-btn" onClick={() => setEditing(v)}><Icon name="edit" size={14} /></button>
                  <button className="icon-btn" onClick={() => actions.removeVocab(v.id)}><Icon name="trash" size={14} /></button>
                </div>
              </div>
              <div className="vocab-uz">{v.uz}</div>
              {v.pos && <Badge tone="muted">{v.pos}</Badge>}
              <p className="vocab-def">{v.def}</p>
              {v.example && <p className="vocab-ex">"{v.example}"</p>}
              <div className="vocab-foot">
                <span className="vocab-status"><StatusDot status={v.status} />{v.status}</span>
                <span className="muted-sm">{v.reviews} reviews</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {(adding || editing) && <VocabModal word={editing} onClose={() => { setAdding(false); setEditing(null) }}
        onSave={(w) => { if (editing) actions.updateVocab(editing.id, w); else actions.addVocab(w); setAdding(false); setEditing(null) }} />}
    </div>
  )
}
