import { useState } from 'react'
import { PageHeader } from '../components/Layout'
import Icon from '../components/Icon'
import { StatusPill, ErrorNote, Modal, Empty, fmtTime, fmtDateTime, timeAgo } from '../components/ui'
import { useTable } from '../hooks/useTable'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { TICKET_AUTOMATON, actionsFrom, ACTION_LABELS } from '../lib/automata'
import { estimateWait } from '../lib/stats'

const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}
export const ticketCode = (q, t) => `${q?.prefix ?? ''}-${String(t.number).padStart(3, '0')}`

/** Resumen en vivo de una fila: a quién atienden, cuántos esperan y la espera estimada. */
export function queueSnapshot(queue, tickets, userId) {
  const today = tickets.filter((t) => t.queue_id === queue.id && new Date(t.created_at) >= startOfToday())
  const waiting = today.filter((t) => t.status === 'esperando').sort((a, b) => a.created_at.localeCompare(b.created_at))
  const called = today.filter((t) => t.status === 'llamado')
  const served = today.filter((t) => t.status === 'atendido')
  const mine = today.find((t) => t.user_id === userId && ['esperando', 'llamado'].includes(t.status))
  const ahead = mine ? waiting.findIndex((t) => t.id === mine.id) : waiting.length
  return {
    waiting,
    called,
    served,
    mine,
    ahead: Math.max(0, ahead),
    estimate: estimateWait(Math.max(0, ahead) + called.length, served, queue.service_minutes),
  }
}

const serviceOf = (q) =>
  q.id === 'q-cafe'
    ? { icon: 'food', title: 'Cafetería', kind: 'Comida' }
    : q.id === 'q-cub'
      ? { icon: 'cube', title: 'Cubículos', kind: 'Estudio' }
      : q.id === 'q-biblio'
        ? { icon: 'book', title: 'Biblioteca', kind: 'Servicios' }
        : { icon: 'ticket', title: q.name, kind: 'Servicio' }

export default function Turnos() {
  const { user, isStaff } = useAuth()
  const { rows: queues } = useTable('queues', { order: 'position' })
  const { rows: tickets } = useTable('tickets')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)
  const [selected, setSelected] = useState(null)
  const [history, setHistory] = useState(false)

  const act = async (key, fn) => {
    setBusy(key)
    setError(null)
    try {
      await fn()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(null)
    }
  }

  const q =
    queues.find((x) => x.id === selected) ?? queues.find((x) => queueSnapshot(x, tickets, user?.id).mine) ?? queues[0]
  const s = q && queueSnapshot(q, tickets, user?.id)
  const next = s?.waiting[0]
  const myTickets = tickets
    .filter((t) => t.user_id === user?.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))

  return (
    <>
      <PageHeader title="Turnos" subtitle="Solicita tu turno en los servicios disponibles">
        <button className="btn btn-outline" onClick={() => setHistory(true)}>
          <Icon name="ticket" size={18} /> Mis turnos
        </button>
      </PageHeader>
      <ErrorNote error={error} />

      <div className="grid grid-cards">
        {queues.map((x) => {
          const snap = queueSnapshot(x, tickets, user?.id)
          const info = serviceOf(x)
          return (
            <article key={x.id} className={`card service ${q?.id === x.id ? 'on' : ''}`} onClick={() => setSelected(x.id)}>
              <Icon name={info.icon} size={40} className="service-icon" />
              <h3>{info.title}</h3>
              <span className="muted">{info.kind}</span>
              <small className="muted">
                {x.is_open
                  ? `${snap.waiting.length} en fila · ~${estimateWait(snap.waiting.length, snap.served, x.service_minutes)} min`
                  : 'Fila cerrada'}
              </small>
              <button
                className="btn btn-primary btn-block"
                disabled={!snap.mine && (!x.is_open || busy === x.id)}
                onClick={(e) => {
                  e.stopPropagation()
                  setSelected(x.id)
                  if (!snap.mine) act(x.id, () => api.rpc('take_ticket', { p_queue_id: x.id }))
                }}
              >
                {snap.mine ? 'Ver mi turno' : 'Solicitar'}
              </button>
            </article>
          )
        })}
      </div>

      {q && (
        <div className="grid grid-2">
          <section className="card current">
            <span className="tag">Tu turno actual</span>
            {s.mine ? (
              <>
                <div className="current-head">
                  <Icon name={serviceOf(q).icon} size={32} className="service-icon" />
                  <div>
                    <strong>{ticketCode(q, s.mine)}</strong>
                    <span>{q.name}</span>
                  </div>
                </div>
                <div className="current-time">{s.mine.status === 'llamado' ? '¡Es tu turno!' : `≈ ${s.estimate} min`}</div>
                <div className="progress">
                  <div style={{ width: s.mine.status === 'llamado' ? '100%' : `${100 / (s.ahead + 2)}%` }} />
                </div>
                <small className="muted">
                  {s.mine.status === 'llamado'
                    ? 'Acércate ahora.'
                    : s.ahead === 0
                      ? 'Eres el siguiente'
                      : `${s.ahead} persona${s.ahead === 1 ? '' : 's'} antes que tú`}{' '}
                  · tomado {timeAgo(s.mine.created_at)}
                </small>
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={busy}
                  onClick={() => act(s.mine.id, () => api.rpc('ticket_action', { p_ticket_id: s.mine.id, p_action: 'cancelar' }))}
                >
                  Cancelar turno
                </button>
              </>
            ) : (
              <Empty>No tienes turno en {q.name}.</Empty>
            )}
          </section>

          <section className="card next">
            <h3>Próxima posición</h3>
            <div className="current-head">
              <Icon name="users" size={36} className="service-icon" />
              <div>
                <strong>{next ? ticketCode(q, next) : '—'}</strong>
                <span>Atendiendo ahora: {s.called[0] ? ticketCode(q, s.called[0]) : '—'}</span>
              </div>
            </div>
            <span className="muted">Tiempo estimado si tomas turno</span>
            <span className="tag">~ {estimateWait(s.waiting.length, s.served, q.service_minutes)} min</span>
            <small className="muted">{s.served.length} atendidos hoy</small>
          </section>
        </div>
      )}

      {q && isStaff && (
        <section className="card">
          <h3>{q.name}</h3>
          <StaffPanel queue={q} snapshot={s} busy={busy} act={act} />
        </section>
      )}

      <section className="card note">
        <h3>¿Cómo se calcula la espera?</h3>
        <p className="muted">
          Espera ≈ (personas antes que tú) × (tiempo medio de atención observado hoy). Si todavía hay pocos datos, se usa
          el tiempo de atención típico de cada fila. Cada turno sigue un autómata finito:{' '}
          <code>esperando → llamado → atendido | ausente</code>, y puede cancelarse antes de ser atendido. Mira el
          análisis completo en <a href="/estadisticas">Estadísticas</a>.
        </p>
      </section>

      {history && (
        <Modal title="Mis turnos" onClose={() => setHistory(false)}>
          {myTickets.length === 0 && <Empty>Aún no has pedido turnos.</Empty>}
          <ul className="rows">
            {myTickets.map((t) => (
              <li key={t.id}>
                <div className="grow">
                  <strong>{ticketCode(queues.find((x) => x.id === t.queue_id), t)}</strong>
                  <small className="muted">{fmtDateTime(t.created_at)}</small>
                </div>
                <StatusPill status={t.status} label={TICKET_AUTOMATON.labels[t.status]} />
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  )
}

function StaffPanel({ queue, snapshot, busy, act }) {
  const current = snapshot.called[0]
  return (
    <div className="staff-panel">
      <div className="staff-title">Panel del personal</div>
      <div className="row wrap">
        <button
          className="btn btn-dark btn-sm"
          disabled={busy || (!snapshot.waiting.length && !current)}
          onClick={() => act('next-' + queue.id, () => api.rpc('call_next', { p_queue_id: queue.id }))}
        >
          Llamar siguiente
        </button>
        {current &&
          actionsFrom(TICKET_AUTOMATON, current.status)
            .filter((a) => a !== 'cancelar')
            .map((a) => (
              <button
                key={a}
                className="btn btn-ghost btn-sm"
                disabled={busy}
                onClick={() => act(current.id + a, () => api.rpc('ticket_action', { p_ticket_id: current.id, p_action: a }))}
              >
                {ACTION_LABELS[a]}
              </button>
            ))}
        <button
          className="btn btn-ghost btn-sm"
          disabled={busy}
          onClick={() => act('open-' + queue.id, () => api.update('queues', queue.id, { is_open: !queue.is_open }))}
        >
          {queue.is_open ? 'Cerrar fila' : 'Abrir fila'}
        </button>
      </div>
      {snapshot.waiting.length > 0 && (
        <ol className="ticket-list">
          {snapshot.waiting.slice(0, 6).map((t) => (
            <li key={t.id}>
              <span>{ticketCode(queue, t)}</span>
              <StatusPill status={t.status} label={TICKET_AUTOMATON.labels[t.status]} />
              <small className="muted">{fmtTime(t.created_at)}</small>
            </li>
          ))}
          {snapshot.waiting.length > 6 && <li className="muted">+{snapshot.waiting.length - 6} más</li>}
        </ol>
      )}
    </div>
  )
}
