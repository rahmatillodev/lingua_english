// Tweaks.jsx — self-contained "Appearance" panel + form controls.
// Adapted from the Claude Design tweaks scaffold: the host postMessage protocol
// is removed and values persist to localStorage instead, so this is a real,
// in-app settings surface toggled from the topbar.
/* eslint-disable react-refresh/only-export-components */
import { useState, useEffect, useCallback } from 'react'

const TWEAKS_KEY = 'elh_tweaks_v1'

// Single source of truth for appearance values, persisted to localStorage.
export function useTweaks(defaults) {
  const [values, setValues] = useState(() => {
    try { const raw = localStorage.getItem(TWEAKS_KEY); if (raw) return { ...defaults, ...JSON.parse(raw) } } catch { /* ignore */ }
    return defaults
  })
  useEffect(() => { try { localStorage.setItem(TWEAKS_KEY, JSON.stringify(values)) } catch { /* ignore */ } }, [values])
  // Accept setTweak('key', value) or setTweak({ key: value, ... }).
  const setTweak = useCallback((keyOrEdits, val) => {
    const edits = typeof keyOrEdits === 'object' && keyOrEdits !== null ? keyOrEdits : { [keyOrEdits]: val }
    setValues((prev) => ({ ...prev, ...edits }))
  }, [])
  return [values, setTweak]
}

const TWEAKS_STYLE = `
  .twk-panel{position:fixed;right:16px;bottom:16px;z-index:120;width:280px;
    max-height:calc(100vh - 32px);display:flex;flex-direction:column;
    background:var(--surface);color:var(--text);
    border:1px solid var(--border-2);border-radius:14px;box-shadow:var(--shadow-lg);
    font:11.5px/1.4 var(--ui-font);overflow:hidden}
  .twk-hd{display:flex;align-items:center;justify-content:space-between;
    padding:12px 10px 12px 14px;border-bottom:1px solid var(--border);user-select:none}
  .twk-hd b{font-size:12.5px;font-weight:700;letter-spacing:.01em}
  .twk-x{appearance:none;border:0;background:transparent;color:var(--muted);
    width:24px;height:24px;border-radius:6px;cursor:pointer;font-size:13px;line-height:1}
  .twk-x:hover{background:var(--surface-2);color:var(--text)}
  .twk-body{padding:12px 14px 16px;display:flex;flex-direction:column;gap:11px;
    overflow-y:auto;overflow-x:hidden;min-height:0}
  .twk-row{display:flex;flex-direction:column;gap:6px}
  .twk-row-h{flex-direction:row;align-items:center;justify-content:space-between;gap:10px}
  .twk-lbl{display:flex;justify-content:space-between;align-items:baseline;color:var(--muted)}
  .twk-lbl>span:first-child{font-weight:600;font-size:11.5px}
  .twk-val{color:var(--faint);font-variant-numeric:tabular-nums}
  .twk-sect{font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;
    color:var(--faint);padding:8px 0 0}
  .twk-sect:first-child{padding-top:0}
  .twk-field{appearance:none;box-sizing:border-box;width:100%;height:28px;padding:0 8px;
    border:1px solid var(--border);border-radius:7px;background:var(--surface-2);
    color:inherit;font:inherit;outline:none}
  .twk-field:focus{border-color:var(--accent)}
  .twk-seg{display:flex;padding:2px;border-radius:8px;background:var(--surface-3);gap:2px}
  .twk-seg button{flex:1;border:0;background:transparent;color:var(--muted);font:inherit;
    font-weight:600;min-height:24px;border-radius:6px;cursor:pointer;padding:4px 6px;text-transform:capitalize}
  .twk-seg button[data-on="1"]{background:var(--surface);color:var(--text);box-shadow:var(--shadow)}
  .twk-chips{display:flex;gap:6px}
  .twk-chip{position:relative;appearance:none;flex:1;height:30px;padding:0;border:0;border-radius:7px;
    overflow:hidden;cursor:pointer;box-shadow:0 0 0 1px var(--border)}
  .twk-chip[data-on="1"]{box-shadow:0 0 0 2px var(--text)}
  .twk-chip svg{position:absolute;top:50%;left:50%;width:14px;height:14px;transform:translate(-50%,-50%);
    filter:drop-shadow(0 1px 1px rgba(0,0,0,.35))}
`

export function TweaksPanel({ open, onClose, title = 'Appearance', children }) {
  if (!open) return null
  return (
    <>
      <style>{TWEAKS_STYLE}</style>
      <div className="twk-panel">
        <div className="twk-hd">
          <b>{title}</b>
          <button className="twk-x" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div className="twk-body">{children}</div>
      </div>
    </>
  )
}

export function TweakSection({ label }) {
  return <div className="twk-sect">{label}</div>
}

function TweakRow({ label, value, children }) {
  return (
    <div className="twk-row">
      <div className="twk-lbl"><span>{label}</span>{value != null && <span className="twk-val">{value}</span>}</div>
      {children}
    </div>
  )
}

export function TweakRadio({ label, value, options, onChange }) {
  return (
    <TweakRow label={label}>
      <div className="twk-seg" role="radiogroup">
        {options.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={o === value}
            data-on={o === value ? '1' : '0'} onClick={() => onChange(o)}>{o}</button>
        ))}
      </div>
    </TweakRow>
  )
}

export function TweakSelect({ label, value, options, onChange }) {
  return (
    <TweakRow label={label}>
      <select className="twk-field" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </TweakRow>
  )
}

function isLight(hex) {
  const h = String(hex).replace('#', '')
  const x = h.length === 3 ? h.replace(/./g, (c) => c + c) : h.padEnd(6, '0')
  const n = parseInt(x.slice(0, 6), 16)
  if (Number.isNaN(n)) return true
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return r * 299 + g * 587 + b * 114 > 148000
}

export function TweakColor({ label, value, options, onChange }) {
  const cur = String(value).toLowerCase()
  return (
    <TweakRow label={label}>
      <div className="twk-chips" role="radiogroup">
        {options.map((o) => {
          const on = String(o).toLowerCase() === cur
          return (
            <button key={o} type="button" role="radio" aria-checked={on} data-on={on ? '1' : '0'}
              title={o} style={{ background: o }} onClick={() => onChange(o)}>
              {on && (
                <svg viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M3 7.2 5.8 10 11 4.2" fill="none" strokeWidth="2.2" strokeLinecap="round"
                    strokeLinejoin="round" stroke={isLight(o) ? 'rgba(0,0,0,.8)' : '#fff'} />
                </svg>
              )}
            </button>
          )
        })}
      </div>
    </TweakRow>
  )
}
