// ui.jsx — shared presentational primitives.
import { Icon } from './Icon.jsx'

export function Card({ children, className = '', style, pad = true, hover = false, ...rest }) {
  return <div className={'card ' + (pad ? 'card-pad ' : '') + (hover ? 'card-hover ' : '') + className} style={style} {...rest}>{children}</div>
}

export function Btn({ children, variant = 'default', size = 'md', icon, iconRight, full, ...rest }) {
  return (
    <button className={`btn btn-${variant} btn-${size} ${full ? 'btn-full' : ''}`} {...rest}>
      {icon && <Icon name={icon} size={size === 'sm' ? 15 : 17} />}
      {children && <span>{children}</span>}
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 15 : 17} />}
    </button>
  )
}

export function Chip({ children, active, onClick, icon }) {
  return (
    <button className={'chip ' + (active ? 'chip-active' : '')} onClick={onClick}>
      {icon && <Icon name={icon} size={13} />}{children}
    </button>
  )
}

export function Badge({ children, tone = 'muted' }) {
  return <span className={'badge badge-' + tone}>{children}</span>
}

export function StatusDot({ status }) {
  const map = { new: 'var(--faint)', learning: 'var(--accent)', known: 'var(--good)' }
  return <span className="status-dot" style={{ background: map[status] || 'var(--faint)' }} />
}

export function Progress({ value, max = 100, tone = 'accent', height = 6 }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className="progress" style={{ height }}>
      <div className="progress-fill" style={{ width: pct + '%', background: tone === 'accent' ? 'var(--accent)' : tone }} />
    </div>
  )
}

export function Ring({ value, max = 100, size = 92, stroke = 8, label, sub }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(1, value / max))
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke}
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dashoffset .6s ease' }} />
      </svg>
      <div className="ring-label">
        <div className="ring-value">{label}</div>
        {sub && <div className="ring-sub">{sub}</div>}
      </div>
    </div>
  )
}

export function Empty({ icon, title, sub }) {
  return (
    <div className="empty">
      <div className="empty-ico"><Icon name={icon} size={22} /></div>
      <div className="empty-title">{title}</div>
      {sub && <div className="empty-sub">{sub}</div>}
    </div>
  )
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="page-head">
      <div>
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {children && <div className="page-head-actions">{children}</div>}
    </div>
  )
}

export function Sparkline({ data, w = 120, h = 36, tone = 'var(--accent)' }) {
  const max = Math.max(...data), min = Math.min(...data)
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1)) * w
    const y = h - ((d - min) / (max - min || 1)) * (h - 4) - 2
    return [x, y]
  })
  const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')
  const area = path + ` L${w} ${h} L0 ${h} Z`
  return (
    <svg width={w} height={h} className="spark">
      <path d={area} fill={tone} opacity="0.08" />
      <path d={path} fill="none" stroke={tone} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
