import Icon from './Icon'

export function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <Icon name="x" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>
}

export function ErrorNote({ error }) {
  return error ? <div className="error-note">{error}</div> : null
}

const STATUS_TONES = {
  esperando: 'amber', llamado: 'blue', atendido: 'green', cancelado: 'gray', ausente: 'red',
  abierto: 'amber', en_revision: 'blue', en_progreso: 'purple', resuelto: 'green', rechazado: 'gray',
}
export function StatusPill({ status, label }) {
  return <span className={`pill pill-${STATUS_TONES[status] || 'gray'}`}>{label ?? status}</span>
}

/** Gráfico de barras simple en SVG (sin librerías). */
export function BarChart({ data, unit = '', height = 180, highlight }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="bars" style={{ height }}>
      {data.map((d) => (
        <div key={d.label} className="bar-col" title={`${d.label}: ${d.value.toFixed?.(1) ?? d.value}${unit}`}>
          <div className="bar-track">
            <div className={`bar ${highlight?.(d) ? 'bar-hi' : ''}`} style={{ height: `${(d.value / max) * 100}%` }}>
              <span className="bar-val">{Number.isInteger(d.value) ? d.value : d.value.toFixed(1)}</span>
            </div>
          </div>
          <span className="bar-label">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

export const fmtDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(iso).toLocaleDateString('es-CO', opts)
export const fmtTime = (iso) => new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
export const fmtDateTime = (iso) => `${fmtDate(iso)} · ${fmtTime(iso)}`
export const timeAgo = (iso) => {
  const m = Math.round((Date.now() - new Date(iso)) / 60000)
  if (m < 1) return 'ahora'
  if (m < 60) return `hace ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `hace ${h} h`
  return `hace ${Math.round(h / 24)} d`
}
