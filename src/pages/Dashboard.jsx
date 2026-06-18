// Dashboard.jsx — all figures derive from the real activity log + collections.
import { useStore, computeStreak, computeBestStreak, buildHeatmap, weeklySeries, eventsToday, dayKey, todayKey } from '../store.jsx'
import { Icon } from '../components/Icon.jsx'
import { Card, Btn, Ring, Sparkline } from '../components/ui.jsx'

function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening' }

const EVENT_ICON = { translate: 'languages', save: 'bookmark', write: 'pen', speak: 'mic', review: 'cards' }
const EVENT_TONE = { translate: 'accent', save: 'muted', write: 'accent', speak: 'good', review: 'good' }

function timeAgo(iso) {
  const s = (Date.now() - new Date(iso)) / 1000
  if (s < 60) return 'just now'
  const m = s / 60; if (m < 60) return Math.floor(m) + 'm ago'
  const h = m / 60; if (h < 24) return Math.floor(h) + 'h ago'
  const d = h / 24; if (d < 7) return Math.floor(d) + 'd ago'
  return new Date(iso).toLocaleDateString()
}

function MiniHeatmap({ data }) {
  const weeks = []
  for (let i = 0; i < data.length; i += 7) weeks.push(data.slice(i, i + 7))
  return (
    <div className="mini-heat">
      {weeks.map((wk, i) => (
        <div key={i} className="mini-heat-col">
          {wk.map((d, j) => <div key={j} className={'heat-cell heat-' + d.v} title={d.date} />)}
        </div>
      ))}
    </div>
  )
}

function StatCard({ icon, label, value, sub, spark, go, k }) {
  return (
    <button className="stat-card" onClick={() => go(k)}>
      <div className="stat-top">
        <span className="stat-ico"><Icon name={icon} size={16} /></span>
        <Icon name="arrowUpRight" size={15} className="stat-arrow" />
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-sub">{sub}</div>
      <div className="stat-spark"><Sparkline data={spark} w={150} h={30} /></div>
    </button>
  )
}

export function Dashboard({ go, layout }) {
  const { state } = useStore()
  const { vocab, writing, translations, events } = state
  const learning = vocab.filter(v => v.status === 'learning').length
  const known = vocab.filter(v => v.status === 'known').length
  const due = vocab.filter(v => new Date(v.due) <= new Date()).length
  const avgScore = writing.length ? Math.round(writing.reduce((a, w) => a + w.score, 0) / writing.length) : 0

  const streak = computeStreak(events)
  const bestStreak = computeBestStreak(events)
  const heatmap = buildHeatmap(events)
  const today = eventsToday(events)
  const todayCount = today.length
  const goal = state.goalActions
  const remaining = Math.max(0, goal - todayCount)
  const todayTypes = new Set(today.map(e => e.type))
  const activeDays = new Set(events.map(e => dayKey(e.date)))

  // Last 7 calendar days (Mon-anchored visual), active if the log has that day.
  const week = []
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); week.push({ letter: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()], on: activeDays.has(todayKey(d)), today: i === 0 }) }

  const tools = [
    { k: 'translator', icon: 'languages', label: 'Translator', desc: 'EN ↔ UZ' },
    { k: 'flashcards', icon: 'cards', label: 'Flashcards', desc: due ? due + ' due' : 'Review' },
    { k: 'writing', icon: 'pen', label: 'Writing', desc: 'New topic' },
    { k: 'speaking', icon: 'mic', label: 'Speaking', desc: 'Practice' },
  ]
  const scoreSpark = writing.length >= 2 ? writing.slice(0, 8).reverse().map(w => w.score) : [avgScore || 0, avgScore || 0]
  const focus = layout === 'focus'

  return (
    <div className="screen">
      <div className="dash-hero">
        <div>
          <div className="hero-eyebrow">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          <h1 className="hero-title">{greeting()}, {state.name || 'Learner'}.</h1>
          <p className="hero-sub">
            {remaining > 0
              ? <>You're <strong>{remaining} {remaining === 1 ? 'action' : 'actions'}</strong> from today's goal. </>
              : <>Today's goal is <strong>complete</strong> 🎉 </>}
            {due > 0 ? `${due} ${due === 1 ? 'word is' : 'words are'} ready to review.` : vocab.length ? 'All caught up on reviews.' : 'Translate a word to get started.'}
          </p>
          <div className="hero-cta">
            <Btn variant="primary" icon="zap" onClick={() => go(vocab.length ? 'flashcards' : 'translator')}>{vocab.length ? 'Start daily review' : 'Translate a word'}</Btn>
            <Btn variant="ghost" icon="languages" onClick={() => go('translator')}>Open translator</Btn>
          </div>
        </div>
        <Card className="streak-card">
          <div className="streak-flame"><Icon name="flame" size={26} /></div>
          <div className="streak-num">{streak}</div>
          <div className="streak-label">day streak</div>
          <div className="streak-week">
            {week.map((d, i) => (
              <div key={i} className={'streak-day ' + (d.today ? 'today' : d.on ? 'on' : '')}>{d.letter}</div>
            ))}
          </div>
          <div className="streak-best">Best: {bestStreak} {bestStreak === 1 ? 'day' : 'days'}</div>
        </Card>
      </div>

      <div className={'dash-grid ' + (focus ? 'dash-focus' : '')}>
        <Card className="goal-card">
          <div className="card-row">
            <div>
              <div className="kicker">Daily goal</div>
              <div className="goal-big">{todayCount}<span className="goal-unit">/{goal} actions</span></div>
            </div>
            <Ring value={todayCount} max={goal} label={Math.round(Math.min(1, todayCount / goal) * 100) + '%'} />
          </div>
          <div className="goal-tasks">
            {[['Translate a word', todayTypes.has('translate') || todayTypes.has('save')], ['Review flashcards', todayTypes.has('review')], ['Write something', todayTypes.has('write')]].map(([t, done], i) => (
              <div key={i} className={'goal-task ' + (done ? 'done' : '')}>
                <span className="goal-check">{done && <Icon name="check" size={12} />}</span>{t}
              </div>
            ))}
          </div>
        </Card>

        <div className="stat-row">
          <StatCard go={go} k="vocabulary" icon="book" label="Vocabulary" value={vocab.length} sub={`${learning} learning · ${known} known`} spark={weeklySeries(vocab.map(v => v.added))} />
          <StatCard go={go} k="writing" icon="pen" label="Avg. writing score" value={avgScore || '—'} sub={`${writing.length} ${writing.length === 1 ? 'essay' : 'essays'} written`} spark={scoreSpark} />
          <StatCard go={go} k="translator" icon="languages" label="Translations" value={translations.length} sub="all time" spark={weeklySeries(translations.map(t => t.date))} />
          <StatCard go={go} k="progress" icon="flame" label="Words mastered" value={known} sub="all time" spark={weeklySeries(vocab.filter(v => v.status === 'known').map(v => v.added))} />
        </div>

        <Card className="tools-card">
          <div className="kicker">Quick access</div>
          <div className="tools-grid">
            {tools.map(t => (
              <button key={t.k} className="tool-btn" onClick={() => go(t.k)}>
                <span className="tool-ico"><Icon name={t.icon} size={20} /></span>
                <span className="tool-label">{t.label}</span>
                <span className="tool-desc">{t.desc}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card className="activity-card">
          <div className="card-row">
            <div className="kicker">Recent activity</div>
            <button className="link-btn" onClick={() => go('progress')}>View all<Icon name="chevronRight" size={14} /></button>
          </div>
          {events.length === 0 ? (
            <p className="muted-sm" style={{ padding: '16px 0' }}>No activity yet — translate a word, write an essay, or review flashcards and it'll show up here.</p>
          ) : (
            <div className="activity-list">
              {events.slice(0, 5).map((e) => (
                <div key={e.id} className="activity-item">
                  <span className={'activity-ico tone-' + (EVENT_TONE[e.type] || 'muted')}><Icon name={EVENT_ICON[e.type] || 'sparkles'} size={15} /></span>
                  <span className="activity-text">{e.label}</span>
                  <span className="activity-meta">{timeAgo(e.date)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="heat-card">
          <div className="card-row">
            <div className="kicker">Learning activity</div>
            <span className="muted-sm">Last 17 weeks</span>
          </div>
          <MiniHeatmap data={heatmap} />
          <div className="heat-legend">
            <span className="muted-sm">Less</span>
            {[0, 1, 2, 3, 4].map(v => <div key={v} className={'heat-cell heat-' + v} />)}
            <span className="muted-sm">More</span>
          </div>
        </Card>
      </div>
    </div>
  )
}
