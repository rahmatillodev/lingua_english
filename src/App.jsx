// App.jsx — shell, navigation, command palette, theme, appearance panel.
import { useState, useEffect } from 'react'
import { StoreProvider, useStore, computeStreak } from './store.jsx'
import { Icon } from './components/Icon.jsx'
import { useTweaks, TweaksPanel, TweakSection, TweakColor, TweakRadio, TweakSelect } from './components/Tweaks.jsx'
import { Dashboard } from './pages/Dashboard.jsx'
import { Translator } from './pages/Translator.jsx'
import { Writing } from './pages/Writing.jsx'
import { Vocabulary } from './pages/Vocabulary.jsx'
import { Flashcards } from './pages/Flashcards.jsx'
import { Speaking } from './pages/Speaking.jsx'
import { Grammar } from './pages/Grammar.jsx'
import { ProgressPage } from './pages/Progress.jsx'
import { Settings } from './pages/Settings.jsx'

const NAV = [
  { k: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { k: 'translator', label: 'Translator', icon: 'languages' },
  { k: 'writing', label: 'Writing', icon: 'pen' },
  { k: 'vocabulary', label: 'Vocabulary', icon: 'book' },
  { k: 'flashcards', label: 'Flashcards', icon: 'cards' },
  { k: 'speaking', label: 'Speaking', icon: 'mic' },
  { k: 'grammar', label: 'Grammar', icon: 'grammar' },
  { k: 'progress', label: 'Progress', icon: 'chart' },
  { k: 'settings', label: 'Settings', icon: 'settings' },
]
const SCREENS = {
  dashboard: (p) => <Dashboard {...p} />,
  translator: (p) => <Translator {...p} />,
  writing: (p) => <Writing {...p} />,
  vocabulary: (p) => <Vocabulary {...p} />,
  flashcards: (p) => <Flashcards {...p} />,
  speaking: (p) => <Speaking {...p} />,
  grammar: (p) => <Grammar {...p} />,
  progress: (p) => <ProgressPage {...p} />,
  settings: (p) => <Settings {...p} />,
}

const TWEAK_DEFAULTS = {
  accent: '#1f8a5b',
  theme: 'light',
  font: 'Hanken Grotesk',
  dashLayout: 'overview',
  density: 'regular',
}

const ACCENTS = ['#1f8a5b', '#2a6fdb', '#b4632a', '#6b6b6b', '#7a5ae0']

function CommandPalette({ onClose, go }) {
  const [q, setQ] = useState('')
  const items = NAV.filter(n => n.label.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="cmd-scrim" onClick={onClose}>
      <div className="cmd" onClick={e => e.stopPropagation()}>
        <div className="cmd-input"><Icon name="search" size={18} className="muted" /><input autoFocus placeholder="Jump to…" value={q} onChange={e => setQ(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && items[0]) { go(items[0].k); onClose() } if (e.key === 'Escape') onClose() }} /><span className="kbd">esc</span></div>
        <div className="cmd-list">
          {items.map(n => (
            <button key={n.k} className="cmd-item" onClick={() => { go(n.k); onClose() }}>
              <Icon name={n.icon} size={16} /><span>{n.label}</span><Icon name="arrowRight" size={14} className="cmd-arrow" />
            </button>
          ))}
          {!items.length && <div className="cmd-empty">No results</div>}
        </div>
      </div>
    </div>
  )
}

function Shell() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS)
  const { state } = useStore()
  const [route, setRoute] = useState('dashboard')
  const [cmd, setCmd] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [tweaksOpen, setTweaksOpen] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = t.theme
    root.style.setProperty('--accent', t.accent)
    root.style.setProperty('--ui-font', `'${t.font}', system-ui, sans-serif`)
    root.dataset.density = t.density
  }, [t.theme, t.accent, t.font, t.density])

  useEffect(() => {
    const h = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd(c => !c) }
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [])

  const go = (k) => { setRoute(k); setNavOpen(false); window.scrollTo(0, 0); const m = document.querySelector('.main'); if (m) m.scrollTop = 0 }
  const cur = NAV.find(n => n.k === route)
  const streak = computeStreak(state.events)

  return (
    <div className={'app ' + (navOpen ? 'nav-open' : '')}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Icon name="brain" size={20} /></div>
          <div className="brand-text"><div className="brand-name">Lingua</div><div className="brand-sub">English Hub</div></div>
        </div>
        <nav className="nav">
          {NAV.map(n => (
            <button key={n.k} className={'nav-item ' + (route === n.k ? 'active' : '')} onClick={() => go(n.k)}>
              <Icon name={n.icon} size={18} /><span>{n.label}</span>
              {n.k === 'flashcards' && (() => { const due = state.vocab.filter(v => new Date(v.due) <= new Date()).length; return due ? <span className="nav-badge">{due}</span> : null })()}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="user-chip">
            <div className="avatar">{(state.name || '?')[0]}</div>
            <div className="user-info"><div className="user-name">{state.name || 'Learner'}</div><div className="user-plan">{streak > 0 ? `${streak}-day streak` : 'New learner'}</div></div>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="hamburger" onClick={() => setNavOpen(o => !o)}><Icon name={navOpen ? 'x' : 'list'} size={20} /></button>
          <div className="crumb"><Icon name={cur.icon} size={15} /><span>{cur.label}</span></div>
          <div className="topbar-actions">
            <button className="search-trigger" onClick={() => setCmd(true)}>
              <Icon name="search" size={15} /><span>Search</span><span className="kbd">⌘K</span>
            </button>
            <div className="streak-pill"><Icon name="flame" size={14} /><span>{streak}</span></div>
            <button className="icon-btn" title="Appearance" onClick={() => setTweaksOpen(o => !o)}><Icon name="sliders" size={17} /></button>
            <button className="icon-btn theme-btn" onClick={() => setTweak('theme', t.theme === 'light' ? 'dark' : 'light')}>
              <Icon name={t.theme === 'light' ? 'moon' : 'sun'} size={17} />
            </button>
          </div>
        </header>
        <main className="content" key={route}>
          {SCREENS[route]({ go, layout: t.dashLayout })}
        </main>
      </div>

      {cmd && <CommandPalette onClose={() => setCmd(false)} go={go} />}
      {navOpen && <div className="nav-scrim" onClick={() => setNavOpen(false)} />}

      <TweaksPanel open={tweaksOpen} onClose={() => setTweaksOpen(false)}>
        <TweakSection label="Appearance" />
        <TweakColor label="Accent" value={t.accent} options={ACCENTS} onChange={v => setTweak('accent', v)} />
        <TweakRadio label="Theme" value={t.theme} options={['light', 'dark']} onChange={v => setTweak('theme', v)} />
        <TweakSelect label="UI font" value={t.font} options={['Hanken Grotesk', 'Geist', 'Schibsted Grotesk', 'Bricolage Grotesque']} onChange={v => setTweak('font', v)} />
        <TweakRadio label="Density" value={t.density} options={['compact', 'regular', 'comfy']} onChange={v => setTweak('density', v)} />
        <TweakSection label="Dashboard" />
        <TweakRadio label="Layout" value={t.dashLayout} options={['overview', 'focus']} onChange={v => setTweak('dashLayout', v)} />
      </TweaksPanel>
    </div>
  )
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>
}
