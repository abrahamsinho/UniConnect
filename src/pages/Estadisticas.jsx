import { useMemo, useState } from 'react'
import { PageHeader } from '../components/Layout'
import { BarChart, Empty } from '../components/ui'
import { useTable } from '../hooks/useTable'
import { mean, median, stdDev, percentile, minutesBetween, mm1, poisson, groupCount } from '../lib/stats'
import { REPORT_CATEGORIES } from '../config'
import { REPORT_AUTOMATON } from '../lib/automata'

const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '—')

export default function Estadisticas() {
  const { rows: queues } = useTable('queues', { order: 'position' })
  const { rows: tickets } = useTable('tickets')
  const { rows: reports } = useTable('reports')
  const [qid, setQid] = useState('')
  const queue = queues.find((q) => q.id === (qid || queues[0]?.id))

  const a = useMemo(() => {
    if (!queue) return null
    const ts = tickets.filter((t) => t.queue_id === queue.id)
    const called = ts.filter((t) => t.called_at)
    const waits = called.map((t) => minutesBetween(t.created_at, t.called_at))
    const services = ts.filter((t) => t.served_at).map((t) => minutesBetween(t.called_at, t.served_at))
    const days = new Set(ts.map((t) => t.created_at.slice(0, 10))).size || 1

    const hours = Array.from({ length: 14 }, (_, i) => 7 + i)
    const byHour = hours.map((h) => {
      const inH = called.filter((t) => new Date(t.created_at).getHours() === h)
      const arrivals = ts.filter((t) => new Date(t.created_at).getHours() === h).length
      return {
        label: `${h}h`,
        h,
        wait: inH.length ? mean(inH.map((t) => minutesBetween(t.created_at, t.called_at))) : 0,
        arrivalsPerDay: arrivals / days,
      }
    }).filter((x) => x.arrivalsPerDay > 0)

    const peak = byHour.reduce((m, x) => (x.arrivalsPerDay > (m?.arrivalsPerDay ?? -1) ? x : m), null)
    const lambda = peak ? peak.arrivalsPerDay / 60 : 0 // llegadas por minuto en la hora pico
    const mu = services.length ? 1 / mean(services) : 0 // atenciones por minuto
    const model = mm1(lambda, mu)
    const outcomes = groupCount(ts, (t) => t.status)

    return { ts, waits, services, days, byHour, peak, lambda, mu, model, outcomes }
  }, [queue, tickets])

  const byCategory = Object.entries(groupCount(reports, (r) => r.category)).map(([k, v]) => ({
    label: REPORT_CATEGORIES[k] ?? k,
    value: v,
  }))
  const resolved = reports.filter((r) => r.status === 'resuelto').length

  const exportCsv = () => {
    const head = 'id,fila,numero,estado,creado,llamado,atendido,espera_min,atencion_min'
    const lines = tickets.map((t) =>
      [
        t.id, t.queue_id, t.number, t.status, t.created_at, t.called_at ?? '', t.served_at ?? '',
        t.called_at ? minutesBetween(t.created_at, t.called_at).toFixed(2) : '',
        t.served_at ? minutesBetween(t.called_at, t.served_at).toFixed(2) : '',
      ].join(','),
    )
    const blob = new Blob([[head, ...lines].join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = Object.assign(document.createElement('a'), { href: url, download: 'uniconnect_turnos.csv' })
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <PageHeader title="Estadísticas" subtitle="Consulta el rendimiento de las filas del campus">
        <select className="pill-select" value={queue?.id ?? ''} onChange={(e) => setQid(e.target.value)} aria-label="Fila">
          {queues.map((q) => (
            <option key={q.id} value={q.id}>
              {q.name}
            </option>
          ))}
        </select>
        <button className="btn btn-outline" onClick={exportCsv}>
          Exportar CSV
        </button>
      </PageHeader>

      {!a || a.waits.length === 0 ? (
        <Empty>Aún no hay suficientes turnos para analizar esta fila.</Empty>
      ) : (
        <>
          <div className="split donut-row">
            <section className="card donut-card">
              <h3>Turnos atendidos</h3>
              <div className="donut" style={{ '--p': ((a.outcomes.atendido ?? 0) / a.ts.length) * 100 }}>
                <div>
                  <strong>{(((a.outcomes.atendido ?? 0) / a.ts.length) * 100).toFixed(0)}%</strong>
                  <small>
                    {a.outcomes.atendido ?? 0} de {a.ts.length}
                  </small>
                </div>
              </div>
            </section>
            <section className="card">
              <h3>Espera promedio por hora de llegada</h3>
              <p className="muted small">Minutos entre tomar el turno y ser llamado.</p>
              <BarChart data={a.byHour.map((x) => ({ label: x.label, value: x.wait }))} unit=" min" highlight={(d) => d.label === a.peak?.label} />
            </section>
          </div>

          <div className="kpis">
            <Kpi label="Turnos analizados" value={a.ts.length} hint={`${a.days} días`} />
            <Kpi label="Espera media" value={`${f1(mean(a.waits))} min`} hint={`σ = ${f1(stdDev(a.waits))} min`} />
            <Kpi label="Mediana" value={`${f1(median(a.waits))} min`} hint="50 % espera menos" />
            <Kpi label="Percentil 90" value={`${f1(percentile(a.waits, 90))} min`} hint="9 de cada 10 esperan menos" />
            <Kpi label="Atención media" value={`${f1(mean(a.services))} min`} hint="por persona" />
            <Kpi
              label="No se presentan"
              value={`${f1(((a.outcomes.ausente ?? 0) / a.ts.length) * 100)} %`}
              hint={`${a.outcomes.cancelado ?? 0} cancelados`}
            />
          </div>

          <div className="grid grid-2">
            <section className="card">
              <h3>Llegadas promedio por hora (λ)</h3>
              <p className="muted small">Personas que toman turno en cada hora, promedio por día.</p>
              <BarChart data={a.byHour.map((x) => ({ label: x.label, value: x.arrivalsPerDay }))} highlight={(d) => d.label === a.peak?.label} />
            </section>
          <section className="card model">
            <h3>Modelo de colas M/M/1 en la hora pico ({a.peak?.label})</h3>
            <p className="muted small">
              Suponemos llegadas Poisson con tasa λ y tiempos de atención exponenciales con tasa μ, un solo servidor.
            </p>
            <div className="model-grid">
              <Formula k="λ (llegadas/min)" v={a.lambda.toFixed(3)} />
              <Formula k="μ (atenciones/min)" v={a.mu.toFixed(3)} />
              <Formula k="ρ = λ/μ (ocupación)" v={`${(a.model.rho * 100).toFixed(0)} %`} />
              {a.model.stable ? (
                <>
                  <Formula k="Lq (personas en fila)" v={f1(a.model.Lq)} />
                  <Formula k="Wq teórico" v={`${f1(a.model.Wq)} min`} />
                  <Formula k="Espera observada en el pico" v={`${f1(a.peak?.wait)} min`} />
                </>
              ) : (
                <div className="formula warn">ρ ≥ 1: la fila es inestable en el pico — crece más rápido de lo que se atiende. Hace falta otro punto de atención.</div>
              )}
            </div>
            <p className="small">
              Probabilidad de que lleguen <strong>5 o más</strong> personas en 10 minutos en el pico (Poisson, λ·t ={' '}
              {(a.lambda * 10).toFixed(2)}):{' '}
              <strong>{((1 - [0, 1, 2, 3, 4].reduce((s, k) => s + poisson(k, a.lambda * 10), 0)) * 100).toFixed(1)} %</strong>
            </p>
          </section>
          </div>
        </>
      )}

      <section className="card">
        <div className="row between wrap">
          <h3>Reportes de instalaciones por categoría</h3>
          <span className="muted small">
            {reports.length} reportes · {resolved} resueltos ({reports.length ? ((resolved / reports.length) * 100).toFixed(0) : 0} %) ·{' '}
            {reports.filter((r) => !REPORT_AUTOMATON.final.includes(r.status)).length} activos
          </span>
        </div>
        <BarChart data={byCategory} height={150} />
      </section>
    </>
  )
}

const Kpi = ({ label, value, hint }) => (
  <div className="card kpi">
    <small>{label}</small>
    <strong>{value}</strong>
    {hint && <span className="muted small">{hint}</span>}
  </div>
)
const Formula = ({ k, v }) => (
  <div className="formula">
    <small>{k}</small>
    <strong>{v}</strong>
  </div>
)
