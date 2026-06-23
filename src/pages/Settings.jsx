// Settings.jsx — profile, speech, and data controls.
import { useRef } from 'react'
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
  const fileRef = useRef(null)

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `english-hub-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result)
        if (!data || typeof data !== 'object' || Array.isArray(data) ||
          !('vocab' in data || 'writing' in data || 'events' in data))
          throw new Error('this is not an English Hub backup file.')
        const summary = `${(data.vocab || []).length} words · ${(data.writing || []).length} essays · ${(data.events || []).length} activities`
        if (confirm(`Import this backup?\n\n${summary}\n\nThis will replace all your current data.`)) {
          actions.importData(data)
          alert('Backup imported successfully.')
        }
      } catch (err) {
        alert('Import failed — ' + (err.message || 'the file could not be read.'))
      }
    }
    reader.readAsText(file)
    e.target.value = '' // reset so the same file can be re-imported
  }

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
            <Btn variant="ghost" size="sm" icon="arrowUpRight" onClick={exportData}>Export</Btn>
          </SettingRow>
          <SettingRow label="Import data" desc="Restore from an english-hub-backup.json file">
            <input ref={fileRef} type="file" accept="application/json,.json" onChange={importFile} style={{ display: 'none' }} />
            <Btn variant="ghost" size="sm" icon="arrowRight" onClick={() => fileRef.current?.click()}>Import</Btn>
          </SettingRow>
          <SettingRow label="Reset all data" desc="Restore demo data and clear your changes">
            <Btn variant="ghost" size="sm" icon="trash" onClick={() => { if (confirm('Reset all data to the demo state?')) actions.reset() }}>Reset</Btn>
          </SettingRow>
        </Card>
      </div>
    </div>
  )
}
