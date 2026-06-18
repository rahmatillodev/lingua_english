// Progress.jsx — analytics computed entirely from real activity + collections.
// (Exported as ProgressPage to avoid clashing with the Progress bar primitive.)
import { useStore, computeStreak, computeBestStreak, buildHeatmap, weeklySeries } from '../store.jsx'
import { Icon } from '../components/Icon.jsx'
import { Card, Badge, Progress, Sparkline, Empty } from '../components/ui.jsx'

function BarChart({ data, max, labels, tone = 'var(--accent)', unit = '' }) {
  const m = max || Math.max(...data, 1)
  return (
    <div className="bars">
      {data.map((d, i) => (
        <div key={i} className="bar-col">
          <div className="bar-track">
            <div className="bar-fill" style={{ height: (d / m * 100) + '%', background: tone }}>
              <span className="bar-val">{d}{unit}</span>
            </div>
          </div>
          <span className="bar-label">{labels[i]}</span>
        </div>
      ))}
    </div>
  )
}

function FullHeatmap({ data }) {
  const weeks = []
  for (let i = 0; i < data.length; i += 7) weeks.push(data.slice(i, i + 7))
  const months = []
  weeks.forEach((wk, i) => {
    const mo = new Date(wk[0].date).toLocaleDateString('en-US', { month: 'short' })
    if (!months.length || months[months.length - 1].label !== mo) months.push({ label: mo, at: i })
  })
  return (
    <div className="full-heat-wrap">
      <div className="full-heat-months">{months.map((m, i) => <span key={i} style={{ gridColumnStart: m.at + 1 }}>{m.label}</span>)}</div>
      <div className="full-heat">
        {weeks.map((wk, i) => (
          <div key={i} className="heat-col">{wk.map((d, j) => <div key={j} className={'heat-cell heat-' + d.v} title={`${d.date}: ${d.v} ${d.v === 1 ? 'activity' : 'activities'}`} />)}</div>
        ))}
      </div>
    </div>
  )
}

export function ProgressPage() {
  const { state } = useStore()
  const { vocab, writing, speaking, mistakes, events } = state

  const streak = computeStreak(events)
  const best = computeBestStreak(events)
  const known = vocab.filter(v => v.status === 'known').length
  const reviewsTotal = vocab.reduce((a, v) => a + (v.reviews || 0), 0)
  const avgScore = writing.length ? Math.round(writing.reduce((a, w) => a + w.score, 0) / writing.length) : 0
  const avgSpeak = speaking.length ? Math.round(speaking.reduce((a, s) => a + s.accuracy, 0) / speaking.length) : 0

  const scoreTrend = [...writing].reverse().map(w => w.score)
  const vocabGrowth = weeklySeries(vocab.map(v => v.added))

  // Skill breakdown — only skills we actually have signal for.
  const grammarScore = writing.length ? Math.max(0, Math.round(100 - (mistakes.length / writing.length) * 12)) : 0
  const skills = [
    ['Vocabulary', vocab.length ? Math.round((known / vocab.length) * 100) : 0],
    ['Writing', avgScore],
    ['Grammar', grammarScore],
    ['Speaking', avgSpeak],
  ]

  const achievements = [
    { icon: 'flame', label: '7-day streak', done: best >= 7 },
    { icon: 'book', label: '50 words saved', done: vocab.length >= 50 },
    { icon: 'pen', label: 'First essay 80+', done: writing.some(w => w.score >= 80) },
    { icon: 'cards', label: '100 reviews', done: reviewsTotal >= 100 },
    { icon: 'mic', label: 'Speaking 90%+', done: speaking.some(s => s.accuracy >= 90) },
    { icon: 'trophy', label: '30-day streak', done: best >= 30 },
  ]

  if (events.length === 0) {
    return (
      <div className="screen">
        <div className="page-head"><div><h1 className="page-title">Progress Analytics</h1><p className="page-sub">Track how your English is improving over time.</p></div></div>
        <Empty icon="chart" title="No progress to show yet" sub="Start translating, writing, and reviewing — your streaks, charts and achievements build up from everything you do." />
      </div>
    )
  }

  return (
    <div className="screen">
      <div className="page-head"><div><h1 className="page-title">Progress Analytics</h1><p className="page-sub">Track how your English is improving over time.</p></div></div>
      <div className="prog-stats">
        {[['Day streak', streak, 'flame'], ['Words learned', vocab.length, 'book'], ['Essays written', writing.length, 'pen'], ['Avg. score', avgScore || '—', 'chart']].map(([l, v, ic], i) => (
          <Card key={i} className="prog-stat">
            <span className="prog-stat-ico"><Icon name={ic} size={16} /></span>
            <div className="prog-stat-val">{v}</div>
            <div className="prog-stat-label">{l}</div>
          </Card>
        ))}
      </div>

      <Card className="prog-heat-card">
        <div className="card-row"><div className="kicker">Activity calendar</div><span className="muted-sm">{streak}-day active streak · best {best}</span></div>
        <FullHeatmap data={buildHeatmap(events)} />
        <div className="heat-legend"><span className="muted-sm">Less</span>{[0, 1, 2, 3, 4].map(v => <div key={v} className={'heat-cell heat-' + v} />)}<span className="muted-sm">More</span></div>
      </Card>

      <div className="prog-charts">
        <Card>
          <div className="kicker">Writing score trend</div>
          {scoreTrend.length >= 1 ? (
            <>
              <div className="chart-big"><Sparkline data={scoreTrend.length > 1 ? scoreTrend : [scoreTrend[0], scoreTrend[0]]} w={420} h={120} /></div>
              <div className="chart-foot"><span className="muted-sm">Last {scoreTrend.length} {scoreTrend.length === 1 ? 'essay' : 'essays'}</span>{scoreTrend.length > 1 && <Badge tone={scoreTrend[scoreTrend.length - 1] - scoreTrend[0] >= 0 ? 'good' : 'warn'}>{scoreTrend[scoreTrend.length - 1] - scoreTrend[0] >= 0 ? '+' : ''}{scoreTrend[scoreTrend.length - 1] - scoreTrend[0]} pts</Badge>}</div>
            </>
          ) : <p className="muted-sm" style={{ marginTop: 12 }}>Write an essay to see your score trend.</p>}
        </Card>
        <Card>
          <div className="kicker">Vocabulary growth</div>
          <BarChart data={vocabGrowth} labels={['Wk1', 'Wk2', 'Wk3', 'Wk4', 'Wk5', 'Wk6', 'Wk7', 'Now']} />
        </Card>
      </div>

      <Card>
        <div className="kicker">Skill breakdown</div>
        <div className="skills-grid">
          {skills.map(([l, v]) => (
            <div key={l} className="skill-item">
              <div className="skill-top"><span>{l}</span><strong>{v}%</strong></div>
              <Progress value={v} />
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="kicker">Achievements</div>
        <div className="achv-grid">
          {achievements.map((a, i) => (
            <div key={i} className={'achv ' + (a.done ? 'achv-on' : 'achv-off')}>
              <span className="achv-ico"><Icon name={a.icon} size={20} /></span>
              <span className="achv-label">{a.label}</span>
              {a.done && <span className="achv-check"><Icon name="check" size={12} /></span>}
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
