import { useState } from 'react'
import { PageHeader } from '../components/Layout'
import Icon from '../components/Icon'
import { Modal, Field, ErrorNote, Empty, fmtDateTime } from '../components/ui'
import { useTable } from '../hooks/useTable'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { ALERT_CATEGORIES } from '../config'

const TONES = { academico: 'pill-blue', cultural: 'pill-purple', deportivo: 'pill-green', bienestar: 'pill-amber', urgente: 'pill-red' }

export default function Alertas() {
  const { isStaff } = useAuth()
  const { rows: alerts } = useTable('alerts', { order: 'starts_at' })
  const { rows: places } = useTable('places', { order: 'name' })
  const [cat, setCat] = useState('')
  const [creating, setCreating] = useState(false)
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported')
  const placeName = (id) => places.find((p) => p.id === id)?.name

  const cutoff = Date.now() - 6 * 3600000
  const upcoming = alerts.filter((a) => new Date(a.starts_at) >= cutoff && (!cat || a.category === cat))

  return (
    <>
      <PageHeader title="Mis Alertas" subtitle="Mantente informado sobre novedades importantes">
        {perm === 'default' && (
          <button className="btn btn-ghost" onClick={async () => setPerm(await Notification.requestPermission())}>
            <Icon name="bell" size={18} /> Activar notificaciones
          </button>
        )}
        {isStaff && (
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <Icon name="plus" size={18} /> Publicar alerta
          </button>
        )}
      </PageHeader>

      <div className="card">
        <div className="tabs line">
          <button className={`tab ${!cat ? 'on' : ''}`} onClick={() => setCat('')}>
            Todas
          </button>
          {Object.entries(ALERT_CATEGORIES).map(([k, v]) => (
            <button key={k} className={`tab ${cat === k ? 'on' : ''}`} onClick={() => setCat(k)}>
              {v}
            </button>
          ))}
        </div>

        {upcoming.length === 0 && <Empty>No hay alertas próximas.</Empty>}
        <ul className="rows">
          {upcoming.map((a) => (
            <li key={a.id}>
              <span className={`dot dot-alert-${a.category}`} />
              <div className="grow">
                <strong>{a.title}</strong>
                <small>
                  {fmtDateTime(a.starts_at)}
                  {placeName(a.place_id) && ` · ${placeName(a.place_id)}`}
                </small>
                <small className="muted">{a.body}</small>
              </div>
              <span className={`pill ${TONES[a.category]}`}>{ALERT_CATEGORIES[a.category]}</span>
              {isStaff && (
                <button className="icon-btn" aria-label="Eliminar" onClick={() => api.remove('alerts', a.id)}>
                  <Icon name="x" size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      {creating && <AlertForm places={places} onClose={() => setCreating(false)} />}
    </>
  )
}

function AlertForm({ places, onClose }) {
  const [f, setF] = useState({ title: '', body: '', category: 'academico', starts_at: '', place_id: '' })
  const [error, setError] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    try {
      await api.insert('alerts', { ...f, place_id: f.place_id || null, starts_at: new Date(f.starts_at).toISOString() })
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <Modal title="Publicar alerta" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="Título">
          <input required value={f.title} onChange={set('title')} />
        </Field>
        <Field label="Mensaje">
          <textarea required rows={3} value={f.body} onChange={set('body')} />
        </Field>
        <div className="row">
          <Field label="Categoría">
            <select value={f.category} onChange={set('category')}>
              {Object.entries(ALERT_CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Lugar (opcional)">
            <select value={f.place_id} onChange={set('place_id')}>
              <option value="">—</option>
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Fecha y hora">
          <input required type="datetime-local" value={f.starts_at} onChange={set('starts_at')} />
        </Field>
        <ErrorNote error={error} />
        <div className="row end">
          <button className="btn btn-primary">Publicar</button>
        </div>
      </form>
    </Modal>
  )
}
