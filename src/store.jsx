// store.jsx — real, localStorage-only data model.
// Nothing is seeded: every screen derives from what the user actually does.
// A single append-only `events` log is the source of truth for streak, heatmap,
// recent activity, daily-goal progress and achievements.
/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from 'react'

const STORE_KEY = 'elh_store_v3'

// ── date helpers ────────────────────────────────────────────────────────────
export function todayKey(d = new Date()) { return d.toISOString().slice(0, 10) }
export function dayKey(iso) { return new Date(iso).toISOString().slice(0, 10) }

// Consecutive active days ending today (or yesterday, so a streak survives until
// the day is over).
export function computeStreak(events) {
  const days = new Set(events.map(e => dayKey(e.date)))
  const d = new Date()
  if (!days.has(todayKey(d))) {
    d.setDate(d.getDate() - 1)
    if (!days.has(todayKey(d))) return 0
  }
  let streak = 0
  while (days.has(todayKey(d))) { streak++; d.setDate(d.getDate() - 1) }
  return streak
}

// Longest run of consecutive active days in the whole history.
export function computeBestStreak(events) {
  const days = [...new Set(events.map(e => dayKey(e.date)))].sort()
  let best = 0, run = 0, prev = null
  for (const k of days) {
    if (prev) {
      const diff = Math.round((new Date(k) - new Date(prev)) / 86400000)
      run = diff === 1 ? run + 1 : 1
    } else run = 1
    best = Math.max(best, run); prev = k
  }
  return best
}

// 119 days (17 weeks) of activity buckets (0-4) for the calendar heatmap.
export function buildHeatmap(events, span = 119) {
  const counts = {}
  events.forEach(e => { const k = dayKey(e.date); counts[k] = (counts[k] || 0) + 1 })
  const out = []
  for (let i = span - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i)
    const k = todayKey(d); const c = counts[k] || 0
    const v = c === 0 ? 0 : c < 2 ? 1 : c < 4 ? 2 : c < 6 ? 3 : 4
    out.push({ date: k, v })
  }
  return out
}

// Cumulative count of `dates` at the end of each of the last `weeks` weeks.
export function weeklySeries(dates, weeks = 8) {
  const ds = [...dates].filter(Boolean).map(x => new Date(x))
  const now = new Date(); const out = []
  for (let w = weeks - 1; w >= 0; w--) {
    const end = new Date(now); end.setDate(end.getDate() - w * 7)
    out.push(ds.filter(d => d <= end).length)
  }
  return out
}

export function eventsToday(events) {
  const k = todayKey()
  return events.filter(e => dayKey(e.date) === k)
}

// Offline fallback dictionary so the Translator still works without a key/network.
export const DICT = {
  hello: { uz: 'salom', pos: 'interjection', def: 'used as a greeting.', ex: 'Hello, how are you?', syn: ['hi', 'greetings'] },
  book: { uz: 'kitob', pos: 'noun', def: 'a set of printed pages bound together for reading.', ex: 'I read a book every week.', syn: ['volume', 'text'] },
  learn: { uz: 'oʻrganmoq', pos: 'verb', def: 'to gain knowledge or skill by study or experience.', ex: 'I want to learn English.', syn: ['study', 'grasp'] },
  beautiful: { uz: 'chiroyli, goʻzal', pos: 'adjective', def: 'pleasing the senses or mind aesthetically.', ex: 'What a beautiful morning!', syn: ['lovely', 'gorgeous'] },
  water: { uz: 'suv', pos: 'noun', def: 'a clear liquid essential for life.', ex: 'Please drink more water.', syn: ['H2O', 'liquid'] },
  friend: { uz: 'doʻst', pos: 'noun', def: 'a person you know well and like.', ex: 'She is my best friend.', syn: ['companion', 'pal'] },
  work: { uz: 'ish, ishlamoq', pos: 'noun / verb', def: 'activity involving effort done to achieve a result.', ex: 'I work from home.', syn: ['labor', 'job'] },
  fast: { uz: 'tez', pos: 'adjective', def: 'moving or able to move at high speed.', ex: 'He is a fast learner.', syn: ['quick', 'rapid'] },
}

// Curated writing prompts (practice content, not user data). Their `must` words
// become "required vocabulary" that the Speaking screen reuses.
export const WRITING_TOPICS = [
  { level: 'Beginner', topic: 'Describe your daily morning routine', req: ['Use at least 120 words', 'Use the present simple tense', 'Include 3 time expressions'], must: ['usually', 'after', 'before'] },
  { level: 'Intermediate', topic: 'Should students be allowed to use phones in class?', req: ['Use at least 180 words', 'Give two arguments and a conclusion', 'Use linking words'], must: ['however', 'therefore', 'although'] },
  { level: 'Advanced', topic: 'Technology has made us less patient. Do you agree?', req: ['Use at least 250 words', 'Take a clear position', 'Use sophisticated vocabulary'], must: ['arguably', 'consequently', 'nuanced'] },
]

function defaultStore() {
  return {
    name: 'Learner',
    vocab: [],          // words saved from the Translator or added manually
    writing: [],        // submitted essays with scores
    translations: [],   // translation history
    mistakes: [],       // writing mistakes -> personalized Grammar
    speaking: [],        // speaking attempts
    events: [],         // append-only activity log (source of truth)
    goalActions: 8,     // daily activity goal
    settings: { voice: 'UK English', sound: true },
  }
}

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [state, setState] = useState(() => {
    try { const raw = localStorage.getItem(STORE_KEY); if (raw) return { ...defaultStore(), ...JSON.parse(raw) } } catch { /* ignore */ }
    return defaultStore()
  })
  useEffect(() => { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)) } catch { /* ignore */ } }, [state])

  const ev = (s, type, label) =>
    [{ id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type, label, date: new Date().toISOString() }, ...s.events].slice(0, 500)

  const actions = {
    addVocab(w) {
      setState(s => ({
        ...s,
        vocab: [{ ...w, id: 'v' + Date.now(), added: new Date().toISOString(), reviews: 0, due: new Date().toISOString(), status: w.status || 'new' }, ...s.vocab],
        events: ev(s, 'save', `Saved “${w.word}”`),
      }))
    },
    removeVocab(id) { setState(s => ({ ...s, vocab: s.vocab.filter(v => v.id !== id) })) },
    updateVocab(id, patch) { setState(s => ({ ...s, vocab: s.vocab.map(v => v.id === id ? { ...v, ...patch } : v) })) },
    addTranslation(t) {
      setState(s => ({
        ...s,
        translations: [{ ...t, id: 't' + Date.now(), date: new Date().toISOString() }, ...s.translations].slice(0, 60),
        events: ev(s, 'translate', `Translated “${t.from}”`),
      }))
    },
    addWriting(w, mistakes = []) {
      setState(s => {
        const id = 'w' + Date.now(); const date = new Date().toISOString()
        const tagged = (mistakes || []).map((m, i) => ({ ...m, id: 'm' + Date.now() + '_' + i, topic: w.topic, date }))
        return {
          ...s,
          writing: [{ ...w, id, date }, ...s.writing].slice(0, 100),
          mistakes: [...tagged, ...s.mistakes].slice(0, 200),
          events: ev(s, 'write', `Wrote “${w.topic}” · ${w.score}`),
        }
      })
    },
    addSpeaking(rec) {
      setState(s => ({
        ...s,
        speaking: [{ ...rec, id: 's' + Date.now(), date: new Date().toISOString() }, ...s.speaking].slice(0, 60),
        events: ev(s, 'speak', `Spoke · ${rec.accuracy}%`),
      }))
    },
    reviewWord(id, known) {
      setState(s => ({ ...s, vocab: s.vocab.map(v => v.id === id ? { ...v, reviews: v.reviews + 1, status: known ? (v.reviews >= 3 ? 'known' : 'learning') : 'learning', due: futureDay(known ? 3 : 1) } : v) }))
    },
    logReview(n) { setState(s => ({ ...s, events: ev(s, 'review', `Reviewed ${n} ${n === 1 ? 'card' : 'cards'}`) })) },
    set(patch) { setState(s => ({ ...s, ...patch })) },
    setSetting(k, v) { setState(s => ({ ...s, settings: { ...s.settings, [k]: v } })) },
    // Replace the whole store from an imported backup, filling any missing keys
    // with defaults and merging settings so older/partial files stay valid.
    importData(data) {
      setState(() => {
        const base = defaultStore()
        return { ...base, ...data, settings: { ...base.settings, ...(data.settings || {}) } }
      })
    },
    reset() { setState(defaultStore()) },
  }
  return <StoreContext.Provider value={{ state, actions }}>{children}</StoreContext.Provider>
}

function futureDay(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString() }

export function useStore() { return useContext(StoreContext) }

// Speak text using the Web Speech API (graceful no-op if unsupported).
export function speak(text, lang = 'en-US') {
  try {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang; u.rate = 0.95
    speechSynthesis.cancel(); speechSynthesis.speak(u)
  } catch { /* ignore */ }
}
