import { useState } from 'react'
import { PageHeader } from '../components/Layout'
import Icon from '../components/Icon'
import { Modal, Field, ErrorNote, Empty, fmtDateTime } from '../components/ui'
import { useTable } from '../hooks/useTable'
import { api } from '../lib/api'
import { DAYS, DAYS_SHORT, EVENT_TYPES } from '../config'

const HOURS = Array.from({ length: 15 }, (_, i) => 6 + i) // 6:00 a 20:00
const COLORS = ['#2f5d8a', '#7a4fa0', '#c2483d', '#d98b1f', '#2e8a6a', '#4a6b2f', '#5b6b7a']
const toMin = (t) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

const weekOf = (offset) => {
  const monday = new Date()
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + offset * 7)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })
}

export default function Horario() {
  const { rows: courses } = useTable('courses', { order: 'start_time' })
  const { rows: events } = useTable('events', { order: 'date' })
  const [modal, setModal] = useState(null) // 'course' | 'event' | course object
  const [subject, setSubject] = useState('')
  const [offset, setOffset] = useState(0)
  const week = weekOf(offset)
  const todayStr = new Date().toDateString()
  const upcoming = events.filter((e) => new Date(e.date) >= new Date(Date.now() - 86400000))
  const subjects = [...new Map(courses.map((c) => [c.name, c])).values()]
  const shown = courses.filter((c) => !subject || c.name === subject)

  return (
    <>
      <PageHeader title="Horario Académico" subtitle="Consulta tus clases y organiza tu semana">
        <select className="pill-select" value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Ver por materia">
          <option value="">Ver por materia</option>
          {subjects.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
        <button className="btn btn-ghost" onClick={() => setModal('event')}>
          <Icon name="calendar" size={18} /> Fecha
        </button>
        <button className="btn btn-primary" onClick={() => setModal('course')}>
          <Icon name="plus" size={18} /> Clase
        </button>
      </PageHeader>

      <div className="split">
        <div className="card timetable-wrap">
          <div className="timetable">
            <div className="tt-corner">
              <button className="icon-btn" onClick={() => setOffset(offset - 1)} aria-label="Semana anterior">
                <Icon name="left" size={18} />
              </button>
              <button className="icon-btn" onClick={() => setOffset(offset + 1)} aria-label="Semana siguiente">
                <Icon name="right" size={18} />
              </button>
            </div>
            {week.map((date) => (
              <div key={date.getDay()} className={`tt-day ${date.toDateString() === todayStr ? 'is-today' : ''}`}>
                <span>{DAYS_SHORT[date.getDay()]}</span>
                <strong>{date.getDate()}</strong>
              </div>
            ))}
            <div className="tt-hours">
              {HOURS.map((h) => (
                <div key={h} className="tt-hour">
                  {h}:00
                </div>
              ))}
            </div>
            {week.map((date) => (
              <div key={date.getDay()} className={`tt-col ${date.toDateString() === todayStr ? 'is-today' : ''}`}>
                {shown
                  .filter((c) => c.day === date.getDay())
                  .map((c) => {
                    const top = ((toMin(c.start_time) - 360) / (HOURS.length * 60)) * 100
                    const h = ((toMin(c.end_time) - toMin(c.start_time)) / (HOURS.length * 60)) * 100
                    return (
                      <button
                        key={c.id}
                        className="tt-block"
                        style={{ top: `${top}%`, height: `${h}%`, '--c': c.color }}
                        onClick={() => setModal(c)}
                      >
                        <strong>{c.name}</strong>
                        <small>
                          {c.start_time.slice(0, 5)}–{c.end_time.slice(0, 5)} · {c.room}
                        </small>
                      </button>
                    )
                  })}
              </div>
            ))}
          </div>
        </div>

        <aside className="stack">
          <section className="card">
            <h3>Mis materias</h3>
            {subjects.length === 0 && <p className="muted small">Aún no tienes clases.</p>}
            <ul className="subject-list">
              {subjects.map((c) => (
                <li key={c.name}>
                  <button className={subject === c.name ? 'on' : ''} onClick={() => setSubject(subject === c.name ? '' : c.name)}>
                    <span className="tile sm" style={{ '--c': c.color }}>
                      <Icon name="book" size={16} />
                    </span>
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section className="card total">
            <small>Total de clases esta semana</small>
            <strong>{courses.length} clases</strong>
          </section>
        </aside>
      </div>

      <section className="card">
        <h2>Próximas fechas</h2>
        {upcoming.length === 0 && <Empty>No hay fechas próximas.</Empty>}
        <ul className="rows">
          {upcoming.map((e) => (
            <li key={e.id}>
              <span className={`dot dot-${e.type}`} />
              <div className="grow">
                <strong>{e.title}</strong>
                <small className="muted">
                  {fmtDateTime(e.date)} {e.user_id ? '' : '· institucional'}
                </small>
              </div>
              <span className="pill pill-gray">{EVENT_TYPES[e.type]}</span>
              {e.user_id && (
                <button className="icon-btn" aria-label="Eliminar" onClick={() => api.remove('events', e.id)}>
                  <Icon name="x" size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {modal === 'event' && <EventForm onClose={() => setModal(null)} />}
      {modal && modal !== 'event' && <CourseForm course={modal === 'course' ? null : modal} onClose={() => setModal(null)} />}
    </>
  )
}

function CourseForm({ course, onClose }) {
  const [f, setF] = useState(
    course ?? { name: '', code: '', room: '', day: 1, start_time: '07:00', end_time: '09:00', color: COLORS[0] },
  )
  const [error, setError] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: k === 'day' ? Number(e.target.value) : e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (toMin(f.end_time) <= toMin(f.start_time)) return setError('La hora de fin debe ser posterior al inicio')
    try {
      const { id, user_id, created_at, ...data } = f // eslint-disable-line no-unused-vars
      if (course) await api.update('courses', course.id, data)
      else await api.insert('courses', data)
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal title={course ? 'Editar clase' : 'Nueva clase'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <Field label="Materia">
          <input required value={f.name} onChange={set('name')} placeholder="Teoría de Autómatas" />
        </Field>
        <div className="row">
          <Field label="Código">
            <input value={f.code} onChange={set('code')} placeholder="IS2402" />
          </Field>
          <Field label="Salón">
            <input value={f.room} onChange={set('room')} placeholder="A-301" />
          </Field>
        </div>
        <div className="row">
          <Field label="Día">
            <select value={f.day} onChange={set('day')}>
              {[1, 2, 3, 4, 5, 6].map((d) => (
                <option key={d} value={d}>
                  {DAYS[d]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Inicio">
            <input type="time" value={f.start_time.slice(0, 5)} onChange={set('start_time')} />
          </Field>
          <Field label="Fin">
            <input type="time" value={f.end_time.slice(0, 5)} onChange={set('end_time')} />
          </Field>
        </div>
        <Field label="Color">
          <div className="swatches">
            {COLORS.map((c) => (
              <button
                type="button"
                key={c}
                className={`swatch ${f.color === c ? 'on' : ''}`}
                style={{ background: c }}
                onClick={() => setF({ ...f, color: c })}
                aria-label={c}
              />
            ))}
          </div>
        </Field>
        <ErrorNote error={error} />
        <div className="row end">
          {course && (
            <button
              type="button"
              className="btn btn-ghost danger"
              onClick={async () => {
                await api.remove('courses', course.id)
                onClose()
              }}
            >
              Eliminar
            </button>
          )}
          <button className="btn btn-primary">Guardar</button>
        </div>
      </form>
    </Modal>
  )
}

function EventForm({ onClose }) {
  const [f, setF] = useState({ title: '', date: '', type: 'parcial' })
  const [error, setError] = useState(null)
  const submit = async (e) => {
    e.preventDefault()
    try {
      await api.insert('events', { ...f, date: new Date(f.date).toISOString() })
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <Modal title="Nueva fecha importante" onClose={onClose}>
      <form onSubmit={submit} className="form">
        <Field label="Título">
          <input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Parcial de Ciencia de Datos" />
        </Field>
        <div className="row">
          <Field label="Fecha y hora">
            <input required type="datetime-local" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          </Field>
          <Field label="Tipo">
            <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
              <option value="parcial">Parcial</option>
              <option value="entrega">Entrega</option>
            </select>
          </Field>
        </div>
        <ErrorNote error={error} />
        <div className="row end">
          <button className="btn btn-primary">Guardar</button>
        </div>
      </form>
    </Modal>
  )
}
