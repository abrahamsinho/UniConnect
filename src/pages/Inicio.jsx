import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import Feed from '../components/Feed'
import { Empty, fmtDateTime } from '../components/ui'
import { useTable } from '../hooks/useTable'
import { useAuth } from '../context/AuthContext'
import { queueSnapshot, ticketCode } from './Turnos'
import { DAYS } from '../config'
import { REPORT_AUTOMATON } from '../lib/automata'

export default function Inicio() {
  const { user, profile } = useAuth()
  const { rows: courses } = useTable('courses', { order: 'start_time' })
  const { rows: queues } = useTable('queues', { order: 'position' })
  const { rows: tickets } = useTable('tickets')
  const { rows: alerts } = useTable('alerts', { order: 'starts_at' })
  const { rows: events } = useTable('events', { order: 'date' })
  const { rows: reports } = useTable('reports')

  const now = new Date()
  const today = courses.filter((c) => c.day === now.getDay())
  const hhmm = now.toTimeString().slice(0, 5)
  const snaps = queues.map((q) => ({ q, s: queueSnapshot(q, tickets, user?.id) }))
  const myTickets = snaps.filter((x) => x.s.mine)
  const nextAlerts = alerts.filter((a) => new Date(a.starts_at) > now - 6 * 3600000).slice(0, 3)
  const nextEvents = events.filter((e) => new Date(e.date) > now).slice(0, 3)
  const myOpenReports = reports.filter((r) => r.user_id === user?.id && !REPORT_AUTOMATON.final.includes(r.status))
  const hello = now.getHours() < 12 ? 'Buenos días' : now.getHours() < 19 ? 'Buenas tardes' : 'Buenas noches'

  return (
    <>
      <header className="hero">
        <div>
          <p className="eyebrow">
            {DAYS[now.getDay()]}, {now.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })}
          </p>
          <h1>
            {hello}, {profile?.full_name?.split(' ')[0] ?? 'estudiante'}
          </h1>
          <p className="muted">
            {today.length
              ? `Hoy tienes ${today.length} clase${today.length > 1 ? 's' : ''}.`
              : 'Hoy no tienes clases registradas.'}
            {myOpenReports.length > 0 && ` ${myOpenReports.length} reporte tuyo sigue en proceso.`}
          </p>
        </div>
        <Link to="/asistente" className="btn btn-primary">
          <Icon name="sparkles" size={18} /> Preguntar al asistente
        </Link>
      </header>

      {myTickets.length > 0 && (
        <div className="grid grid-3">
          {myTickets.map(({ q, s }) => (
            <Link to="/turnos" key={q.id} className={`card ticket-banner ${s.mine.status === 'llamado' ? 'called' : ''}`}>
              <small>{q.name}</small>
              <strong>{ticketCode(q, s.mine)}</strong>
              <span>{s.mine.status === 'llamado' ? '¡Es tu turno!' : `${s.ahead} antes que tú · ~${s.estimate} min`}</span>
            </Link>
          ))}
        </div>
      )}

      <div className="social">
        <Feed />
        <aside className="social-side">
        <section className="card">
          <div className="card-head">
            <h2><Icon name="calendar" /> Clases de hoy</h2>
            <Link to="/horario">Ver horario</Link>
          </div>
          {today.length === 0 && <Empty>Día libre de clases.</Empty>}
          <ul className="timeline">
            {today.map((c) => {
              const state = hhmm >= c.end_time.slice(0, 5) ? 'done' : hhmm >= c.start_time.slice(0, 5) ? 'now' : ''
              return (
                <li key={c.id} className={state} style={{ '--c': c.color }}>
                  <span className="time">{c.start_time.slice(0, 5)}</span>
                  <div className="grow">
                    <strong>{c.name}</strong>
                    <small className="muted">
                      {c.room} · hasta {c.end_time.slice(0, 5)}
                    </small>
                  </div>
                  {state === 'done' && <span className="pill pill-green">Finalizada</span>}
                  {state === 'now' && <span className="pill pill-amber">En curso ahora</span>}
                </li>
              )
            })}
          </ul>
        </section>

        <section className="card">
          <div className="card-head">
            <h2><Icon name="users" /> Filas ahora</h2>
            <Link to="/turnos">Tomar turno</Link>
          </div>
          <ul className="queue-mini">
            {snaps.map(({ q, s }) => (
              <li key={q.id}>
                <span className="grow">{q.name}</span>
                <span className="muted">{q.is_open ? `${s.waiting.length} en fila` : 'Cerrada'}</span>
                <strong>{q.is_open ? `~${s.estimate} min` : '—'}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <div className="card-head">
            <h2><Icon name="clock" /> Próximas fechas</h2>
            <Link to="/horario">Calendario</Link>
          </div>
          {nextEvents.length === 0 && <Empty>Nada pendiente.</Empty>}
          <ul className="list compact">
            {nextEvents.map((e) => (
              <li key={e.id} className="list-item">
                <span className={`dot dot-${e.type}`} />
                <div className="grow">
                  <strong>{e.title}</strong>
                  <small className="muted">{fmtDateTime(e.date)}</small>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <div className="card-head">
            <h2><Icon name="bell" /> En el campus</h2>
            <Link to="/alertas">Ver alertas</Link>
          </div>
          <ul className="list compact">
            {nextAlerts.map((a) => (
              <li key={a.id} className="list-item">
                <span className={`dot dot-alert-${a.category}`} />
                <div className="grow">
                  <strong>{a.title}</strong>
                  <small className="muted">{fmtDateTime(a.starts_at)}</small>
                </div>
              </li>
            ))}
          </ul>
        </section>
        </aside>
      </div>
    </>
  )
}
