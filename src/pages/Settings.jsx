// Settings.jsx — profile, speech, and data controls.
import { useStore } from '../store.jsx'
import { Btn } from '../components/ui.jsx'
import { Card, PageHead } from '../components/ui.jsx'

function SettingRow({ label, desc, children }) {
  return <div className="setting-row"><div><div className="setting-label">{label}</div><div className="setting-desc">{desc}</div></div>{children}</div>
}
function Toggle({ on, onClick }) { return <button className={'toggle ' + (on ? 'on' : '')} onClick={onClick}><span className="toggle-knob" /></button> }

export function Settings() {
  const { state, actions } = useStore()
  const s = state.settings
  return (
    <div className="screen">
      <PageHead title="Settings" sub="Personalise your learning experience." />
      <div className="settings-list">
        <Card className="setting-group">
          <div className="kicker">Profile</div>
          <label className="field"><span>Display name</span><input value={state.name} onChange={e => actions.set({ name: e.target.value })} /></label>
          <label className="field"><span>Daily goal (actions)</span>
            <select value={state.goalActions} onChange={e => actions.set({ goalActions: +e.target.value })}>
              {[4, 6, 8, 10, 15, 20].map(n => <option key={n} value={n}>{n} actions / day</option>)}
            </select>
          </label>
        </Card>
        <Card className="setting-group">
          <div className="kicker">Speech &amp; sound</div>
          <SettingRow label="Pronunciation voice" desc="Voice used for word audio">
            <select value={s.voice} onChange={e => actions.setSetting('voice', e.target.value)}>
              {['UK English', 'US English', 'Australian English'].map(v => <option key={v}>{v}</option>)}
            </select>
          </SettingRow>
          <SettingRow label="Sound effects" desc="Play sounds on correct answers"><Toggle on={s.sound} onClick={() => actions.setSetting('sound', !s.sound)} /></SettingRow>
        </Card>
        <Card className="setting-group">
          <div className="kicker">Data</div>
          <SettingRow label="Export data" desc="Download your vocabulary and progress as JSON">
            <Btn variant="ghost" size="sm" icon="arrowUpRight" onClick={() => {
              const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
              const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'english-hub-backup.json'; a.click()
            }}>Export</Btn>
          </SettingRow>
          <SettingRow label="Reset all data" desc="Restore demo data and clear your changes">
            <Btn variant="ghost" size="sm" icon="trash" onClick={() => { if (confirm('Reset all data to the demo state?')) actions.reset() }}>Reset</Btn>
          </SettingRow>
        </Card>
      </div>
    </div>
  )
}
