import { useState } from 'react'
import { PageHeader } from '../components/Layout'
import Icon from '../components/Icon'
import { Modal, Field, ErrorNote, Empty, StatusPill, timeAgo } from '../components/ui'
import { useTable } from '../hooks/useTable'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { REPORT_AUTOMATON, actionsFrom, ACTION_LABELS } from '../lib/automata'
import { REPORT_CATEGORIES } from '../config'

const STATES = Object.keys(REPORT_AUTOMATON.labels)
const SHORTCUTS = [
  { category: 'electrico', icon: 'bolt', title: 'Daños eléctricos' },
  { category: 'tecnologia', icon: 'monitor', title: 'Tecnología y red' },
  { category: 'agua', icon: 'drop', title: 'Agua y baños' },
]

export default function Reportes() {
  const { user, isStaff } = useAuth()
  const { rows: reports } = useTable('reports', { order: 'created_at', ascending: false })
  const { rows: places } = useTable('places', { order: 'name' })
  const [filter, setFilter] = useState('activos')
  const [creating, setCreating] = useState(null) // categoría inicial del nuevo reporte
  const [error, setError] = useState(null)
  const placeName = (id) => places.find((p) => p.id === id)?.name ?? 'Sin ubicación'

  const visible = reports.filter((r) =>
    filter === 'activos'
      ? !REPORT_AUTOMATON.final.includes(r.status)
      : filter === 'mios'
        ? r.user_id === user?.id
        : true,
  )

  const doAction = async (r, action) => {
    setError(null)
    try {
      await api.rpc('report_action', { p_report_id: r.id, p_action: action })
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <>
      <PageHeader title="Reportes" subtitle="¿Algo dañado en el campus? Repórtalo y sigue su arreglo">
        <button className="btn btn-outline" onClick={() => setCreating('otro')}>
          <Icon name="plus" size={18} /> Otro reporte
        </button>
      </PageHeader>

      <div className="grid grid-cards">
        {SHORTCUTS.map((x) => (
          <article key={x.category} className="card service">
            <Icon name={x.icon} size={40} className="service-icon" />
            <h3>{x.title}</h3>
            <button className="btn btn-primary btn-block" onClick={() => setCreating(x.category)}>
              Reportar
            </button>
          </article>
        ))}
      </div>

      <div className="pipeline">
        {STATES.map((s) => (
          <div key={s} className="pipeline-step">
            <strong>{reports.filter((r) => r.status === s).length}</strong>
            <StatusPill status={s} label={REPORT_AUTOMATON.labels[s]} />
          </div>
        ))}
      </div>

      <section className="card">
      <div className="tabs line">
        {[
          ['activos', 'Activos'],
          ['mios', 'Mis reportes'],
          ['todos', 'Todos'],
        ].map(([k, l]) => (
          <button key={k} className={`tab ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>
            {l}
          </button>
        ))}
      </div>
      <ErrorNote error={error} />

      {visible.length === 0 && <Empty>No hay reportes en esta vista.</Empty>}
      <ul className="rows">
        {visible.map((r) => (
          <li key={r.id} className="report">
            <div className="report-top">
              <div className="grow">
                <span className="eyebrow">
                  {REPORT_CATEGORIES[r.category]} · {placeName(r.place_id)}
                </span>
                <h3>{r.title}</h3>
                <p className="muted">{r.description}</p>
              </div>
              <StatusPill status={r.status} label={REPORT_AUTOMATON.labels[r.status]} />
            </div>
            <div className="row between wrap">
              <small className="muted">
                {timeAgo(r.created_at)} {r.user_id === user?.id && '· reportado por ti'}
              </small>
              {isStaff && (
                <div className="row wrap">
                  {actionsFrom(REPORT_AUTOMATON, r.status).map((a) => (
                    <button key={a} className="btn btn-ghost btn-sm" onClick={() => doAction(r, a)}>
                      {ACTION_LABELS[a]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
      </section>

      {creating && <ReportForm places={places} category={creating} onClose={() => setCreating(null)} />}
    </>
  )
}

function ReportForm({ places, category, onClose }) {
  const [f, setF] = useState({ title: '', description: '', category, place_id: places[0]?.id ?? '' })
  const [error, setError] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    try {
      await api.insert('reports', f)
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <Modal title="Nuevo reporte" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="¿Qué pasa?">
          <input required value={f.title} onChange={set('title')} placeholder="Proyector dañado" />
        </Field>
        <div className="row">
          <Field label="Categoría">
            <select value={f.category} onChange={set('category')}>
              {Object.entries(REPORT_CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Lugar">
            <select value={f.place_id} onChange={set('place_id')}>
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Detalles">
          <textarea required rows={4} value={f.description} onChange={set('description')} placeholder="Salón, piso, desde cuándo…" />
        </Field>
        <ErrorNote error={error} />
        <div className="row end">
          <button className="btn btn-primary">Enviar reporte</button>
        </div>
      </form>
    </Modal>
  )
}
