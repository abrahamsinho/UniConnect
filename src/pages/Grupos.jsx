import { useMemo, useState } from 'react'
import { PageHeader } from '../components/Layout'
import Icon from '../components/Icon'
import { Modal, Field, ErrorNote, Empty, fmtDateTime } from '../components/ui'
import { useTable } from '../hooks/useTable'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'

export default function Grupos() {
  const { user } = useAuth()
  const { rows: groups } = useTable('study_groups', { order: 'meets_at' })
  const { rows: members } = useTable('group_members')
  const [subject, setSubject] = useState('')
  const [q, setQ] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState(null)
  const [open, setOpen] = useState(null)

  const subjects = useMemo(() => [...new Set(groups.map((g) => g.subject))].sort(), [groups])
  const visible = groups.filter(
    (g) =>
      (!subject || g.subject === subject) &&
      (!q || `${g.name} ${g.description} ${g.subject}`.toLowerCase().includes(q.toLowerCase())),
  )

  const toggle = async (g, joined) => {
    setError(null)
    try {
      if (joined) await api.removeWhere('group_members', { group_id: g.id, user_id: user.id })
      else await api.insert('group_members', { group_id: g.id, user_id: user.id })
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <>
      <PageHeader title="Mis Grupos" subtitle="Gestiona tus grupos académicos">
        <button className="btn btn-outline" onClick={() => setCreating(true)}>
          <Icon name="plus" size={18} /> Crear grupo
        </button>
      </PageHeader>

      <div className="filters">
        <input className="search" placeholder="Buscar tema…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">Todas las materias</option>
          {subjects.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <ErrorNote error={error} />

      {visible.length === 0 && <Empty>No hay grupos con esos filtros. ¡Crea el primero!</Empty>}
      {visible.length > 0 && (
        <ul className="card rows groups">
          {visible.map((g, i) => {
            const gm = members.filter((m) => m.group_id === g.id)
            const joined = gm.some((m) => m.user_id === user?.id)
            const full = gm.length >= g.capacity
            const past = new Date(g.meets_at) < new Date()
            const expanded = open === g.id
            return (
              <li key={g.id}>
                <span className={`group-tile t${i % 3}`}>
                  <Icon name={['monitor', 'code', 'cube'][i % 3]} size={34} />
                </span>
                <div className="grow">
                  <strong>{g.name}</strong>
                  <small className="muted">
                    {gm.length} integrante{gm.length === 1 ? '' : 's'} · {g.subject}
                  </small>
                  <span className="avatars">
                    {gm.slice(0, 5).map((m) => (
                      <i key={m.user_id}>
                        <Icon name="user" size={14} />
                      </i>
                    ))}
                  </span>
                </div>
                {joined && <span className="pill pill-green">Inscrito</span>}
                <button className="btn btn-outline btn-sm" onClick={() => setOpen(expanded ? null : g.id)} aria-expanded={expanded}>
                  {expanded ? 'Ocultar' : 'Ver detalles'} <Icon name="right" size={14} />
                </button>
                {expanded && (
                  <div className="details">
                    <p className="muted">{g.description}</p>
                    <div className="meta">
                      <span>
                        <Icon name="clock" size={16} /> {fmtDateTime(g.meets_at)}
                      </span>
                      <span>
                        <Icon name="pin" size={16} /> {g.place}
                      </span>
                      <span>
                        <Icon name="users" size={16} /> {gm.length}/{g.capacity} cupos
                      </span>
                      {g.owner_id === user?.id && <span className="pill pill-blue">Tú lo creaste</span>}
                    </div>
                    <button
                      className={`btn btn-sm ${joined ? 'btn-ghost' : 'btn-primary'}`}
                      disabled={(!joined && full) || past}
                      onClick={() => toggle(g, joined)}
                    >
                      {past ? 'Finalizado' : joined ? 'Salir del grupo' : full ? 'Lleno' : 'Unirme'}
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {creating && <GroupForm subjects={subjects} onClose={() => setCreating(false)} userId={user?.id} />}
    </>
  )
}

function GroupForm({ subjects, onClose, userId }) {
  const [f, setF] = useState({ name: '', subject: '', description: '', place: '', meets_at: '', capacity: 8 })
  const [error, setError] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    try {
      const g = await api.insert('study_groups', {
        ...f,
        capacity: Number(f.capacity),
        meets_at: new Date(f.meets_at).toISOString(),
      })
      await api.insert('group_members', { group_id: g.id, user_id: userId })
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal title="Crear grupo de estudio" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="Nombre del grupo">
          <input required value={f.name} onChange={set('name')} placeholder="Repaso para el parcial" />
        </Field>
        <Field label="Materia">
          <input required list="subjects" value={f.subject} onChange={set('subject')} />
          <datalist id="subjects">
            {subjects.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <Field label="Descripción">
          <textarea rows={3} value={f.description} onChange={set('description')} placeholder="¿Qué van a estudiar?" />
        </Field>
        <div className="row">
          <Field label="Lugar">
            <input required value={f.place} onChange={set('place')} placeholder="Biblioteca – sala 2" />
          </Field>
          <Field label="Cupos">
            <input type="number" min={2} max={50} value={f.capacity} onChange={set('capacity')} />
          </Field>
        </div>
        <Field label="Fecha y hora">
          <input required type="datetime-local" value={f.meets_at} onChange={set('meets_at')} />
        </Field>
        <ErrorNote error={error} />
        <div className="row end">
          <button className="btn btn-primary">Crear</button>
        </div>
      </form>
    </Modal>
  )
}
