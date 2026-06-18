// Translator.jsx — wired to the real Gemini translate() API (work/ project),
// with the offline DICT as a graceful fallback when the key/network is absent.
import { useState } from 'react'
import { useStore, speak, DICT } from '../store.jsx'
import { translate } from '../api/gemini.js'
import { Icon } from '../components/Icon.jsx'
import { Card, Btn, Chip, Badge, Empty, PageHead } from '../components/ui.jsx'

// dir: 'en-uz' or 'uz-en'. Returns {translation, pos, def, example, synonyms}.
async function aiTranslate(text, dir) {
  try {
    const r = await translate(text, dir)
    return {
      translation: r.translation,
      pos: r.wordType || '',
      def: r.explanation || '',
      example: r.examples?.[0]?.en || '',
      synonyms: Array.isArray(r.synonyms) ? r.synonyms : [],
    }
  } catch (e) {
    // Fallback: offline dictionary (English words only).
    const key = text.trim().toLowerCase()
    if (dir === 'en-uz' && DICT[key]) {
      const d = DICT[key]
      return { translation: d.uz, pos: d.pos, def: d.def, example: d.ex, synonyms: d.syn }
    }
    return {
      translation: '— (translation unavailable)',
      pos: '',
      def: e?.message || 'Live AI translation is unavailable right now. Common words still work offline.',
      example: '',
      synonyms: [],
    }
  }
}

export function Translator() {
  const { state, actions } = useStore()
  const [dir, setDir] = useState('en-uz')
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  const run = async (q) => {
    const query = (q != null ? q : text).trim()
    if (!query) return
    setText(query); setLoading(true); setResult(null); setSaved(false)
    const r = await aiTranslate(query, dir)
    setResult(r); setLoading(false)
    if (r.translation && !r.translation.startsWith('—')) actions.addTranslation({ from: query, to: r.translation })
  }
  const swap = () => { setDir(d => d === 'en-uz' ? 'uz-en' : 'en-uz'); setResult(null) }
  const save = () => {
    if (!result) return
    actions.addVocab({ word: text.trim(), uz: result.translation, pos: result.pos || 'noun', def: result.def || '', example: result.example || '', tags: ['translator'], status: 'new' })
    setSaved(true)
  }
  const samples = dir === 'en-uz' ? ['resilience', 'I am looking forward to it', 'eloquent', 'meticulous'] : ['rahmat', 'doʻstlik', 'men kitob oʻqiyapman']
  const isWord = text.trim().split(/\s+/).length <= 2 && text.trim()

  return (
    <div className="screen">
      <PageHead title="Translator" sub="English ↔ Uzbek, powered by AI. Save any word straight to your vocabulary bank." />
      <div className="trans-layout">
        <div className="trans-main">
          <Card pad={false} className="trans-box">
            <div className="trans-dir">
              <span className={'lang ' + (dir === 'en-uz' ? 'active' : '')}>{dir === 'en-uz' ? 'English' : 'Uzbek'}</span>
              <button className="swap-btn" onClick={swap}><Icon name="swap" size={16} /></button>
              <span className={'lang ' + (dir === 'uz-en' ? 'active' : '')}>{dir === 'en-uz' ? 'Uzbek' : 'English'}</span>
            </div>
            <textarea className="trans-input" placeholder={dir === 'en-uz' ? 'Type an English word, phrase, or sentence…' : 'Oʻzbekcha soʻz yoki gap kiriting…'}
              value={text} onChange={e => setText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) run() }} rows={3} />
            <div className="trans-actions">
              <div className="samples">
                {samples.map(s => <Chip key={s} onClick={() => run(s)}>{s}</Chip>)}
              </div>
              <Btn variant="primary" icon="sparkles" onClick={() => run()} disabled={loading}>{loading ? 'Translating…' : 'Translate'}</Btn>
            </div>
          </Card>

          {loading && <Card className="trans-result"><div className="skeleton-lines"><div className="sk sk-lg" /><div className="sk sk-sm" /><div className="sk" /></div></Card>}

          {result && !loading && (
            <Card className="trans-result">
              <div className="result-head">
                <div>
                  <div className="result-trans">{result.translation}
                    <button className="icon-btn" onClick={() => speak(dir === 'en-uz' ? text : result.translation)} title="Pronounce"><Icon name="volume" size={16} /></button>
                  </div>
                  <div className="result-source">{text}</div>
                </div>
                {isWord && (
                  <Btn variant={saved ? 'good' : 'default'} size="sm" icon={saved ? 'check' : 'plus'} onClick={save} disabled={saved}>
                    {saved ? 'Saved' : 'Save word'}
                  </Btn>
                )}
              </div>
              {(result.pos || result.def) && (
                <div className="result-detail">
                  {result.pos && <Badge tone="accent">{result.pos}</Badge>}
                  {result.def && <p className="result-def">{result.def}</p>}
                  {result.example && <p className="result-ex">"{result.example}"</p>}
                  {result.synonyms && result.synonyms.length > 0 && (
                    <div className="result-syn">
                      <span className="muted-sm">Synonyms</span>
                      {result.synonyms.map((s, i) => <span key={i} className="syn-pill" onClick={() => run(s)}>{s}</span>)}
                    </div>
                  )}
                </div>
              )}
            </Card>
          )}

          {!result && !loading && (
            <Empty icon="languages" title="Translate anything" sub="Words come with meaning, part of speech, examples and synonyms — ready to save." />
          )}
        </div>

        <Card className="trans-history">
          <div className="card-row">
            <div className="kicker">History</div>
            <Icon name="clock" size={15} className="muted" />
          </div>
          <div className="history-list">
            {state.translations.map(t => (
              <button key={t.id} className="history-item" onClick={() => { setText(t.from) }}>
                <div className="history-from">{t.from}</div>
                <div className="history-to">{t.to}</div>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
