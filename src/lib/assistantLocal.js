// Asistente "local": responde preguntas frecuentes con los datos de la app, sin IA externa.
// Se usa en modo demo o si la Edge Function de IA no está desplegada.
// Funciona como un clasificador de intenciones por expresiones regulares (Teoría de Autómatas en acción).
import { api } from './api'
import { DAYS } from '../config'
import { queueSnapshot, ticketCode } from '../pages/Turnos'
import { fmtDateTime } from '../components/ui'

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const INTENTS = [
  { name: 'fila', re: /\b(fila|turno|cola|espera|almuerzo|cafeteria|prestamo|cubiculo)/ },
  { name: 'proxima', re: /\b(proxima|siguiente) clase|que (clase )?tengo ahora/ },
  { name: 'horario', re: /\b(horario|clases?|que tengo|tengo clase)/ },
  { name: 'fechas', re: /\b(parcial|parciales|entrega|examen|festivo|fechas?)/ },
  { name: 'donde', re: /\b(donde|ubicacion|como llego|queda)/ },
  { name: 'grupos', re: /\b(grupo|estudiar con|companeros)/ },
  { name: 'alertas', re: /\b(evento|alerta|actividad|que hay|noticia)/ },
  { name: 'reporte', re: /\b(reportar|danad|roto|no funciona|fuga)/ },
  { name: 'saludo', re: /^(hola|buenas|hey|buenos)/ },
]

function dayFromText(t) {
  if (/\bhoy\b/.test(t)) return new Date().getDay()
  if (/\bmanana\b/.test(t)) return (new Date().getDay() + 1) % 7
  const i = DAYS.map(norm).findIndex((d) => t.includes(d))
  return i >= 0 ? i : null
}

export async function askLocal(question, userId) {
  const t = norm(question)
  const intent = INTENTS.find((i) => i.re.test(t))?.name

  switch (intent) {
    case 'saludo':
      return '¡Hola! Puedo decirte tu horario, tus próximas fechas, cuánto hay que esperar en la cafetería o la biblioteca, dónde queda un lugar y qué eventos hay. ¿Qué necesitas?'

    case 'fila': {
      const [queues, tickets] = await Promise.all([api.list('queues'), api.list('tickets')])
      const lines = queues.map((q) => {
        const s = queueSnapshot(q, tickets, userId)
        const mine = s.mine ? ` Tu turno ${ticketCode(q, s.mine)}: ${s.ahead} antes que tú (~${s.estimate} min).` : ''
        return `• ${q.name}: ${q.is_open ? `${s.waiting.length} en espera, ~${s.estimate} min.` : 'cerrada.'}${mine}`
      })
      return `Así están las filas ahora:\n${lines.join('\n')}\nPuedes tomar turno en la sección Turnos.`
    }

    case 'proxima': {
      const courses = await api.list('courses')
      const now = new Date()
      const nowMin = now.getHours() * 60 + now.getMinutes()
      const toMin = (s) => +s.slice(0, 2) * 60 + +s.slice(3, 5)
      for (let k = 0; k < 7; k++) {
        const d = (now.getDay() + k) % 7
        const next = courses
          .filter((c) => c.day === d && (k > 0 || toMin(c.end_time) > nowMin))
          .sort((a, b) => a.start_time.localeCompare(b.start_time))[0]
        if (next) {
          const cuando = k === 0 ? (toMin(next.start_time) <= nowMin ? 'ahora mismo' : 'hoy') : k === 1 ? 'mañana' : `el ${DAYS[d].toLowerCase()}`
          return `Tu próxima clase es ${next.name}, ${cuando} de ${next.start_time.slice(0, 5)} a ${next.end_time.slice(0, 5)} en ${next.room}.`
        }
      }
      return 'No tienes clases registradas. Agrégalas en la sección Horario.'
    }

    case 'horario': {
      const courses = await api.list('courses', { order: 'start_time' })
      const d = dayFromText(t) ?? new Date().getDay()
      const list = courses.filter((c) => c.day === d)
      if (!list.length) return `No tienes clases el ${DAYS[d].toLowerCase()}. 🎉`
      return `El ${DAYS[d].toLowerCase()} tienes:\n${list
        .map((c) => `• ${c.start_time.slice(0, 5)}–${c.end_time.slice(0, 5)} ${c.name} (${c.room})`)
        .join('\n')}`
    }

    case 'fechas': {
      const events = await api.list('events', { order: 'date' })
      const next = events.filter((e) => new Date(e.date) > new Date()).slice(0, 5)
      if (!next.length) return 'No tienes fechas próximas registradas.'
      return `Tus próximas fechas:\n${next.map((e) => `• ${fmtDateTime(e.date)} — ${e.title}`).join('\n')}`
    }

    case 'donde': {
      const places = await api.list('places')
      const hit = places
        .map((p) => ({ p, score: norm(p.name).split(/[\s–-]+/).filter((w) => w.length > 3 && t.includes(w)).length }))
        .sort((a, b) => b.score - a.score)[0]
      if (!hit || hit.score === 0)
        return `No identifiqué el lugar. Algunos lugares del campus: ${places.map((p) => p.name).join(', ')}. Míralos en el Mapa.`
      return `${hit.p.name}: ${hit.p.description} Lo puedes ver marcado en el Mapa.`
    }

    case 'grupos': {
      const groups = await api.list('study_groups', { order: 'meets_at' })
      const open = groups.filter((g) => new Date(g.meets_at) > new Date())
      const match = open.filter((g) => norm(`${g.subject} ${g.name}`).split(/\s+/).some((w) => w.length > 4 && t.includes(w)))
      const list = (match.length ? match : open).slice(0, 4)
      if (!list.length) return 'No hay grupos próximos. ¡Crea uno en la sección Grupos!'
      return `Grupos de estudio próximos:\n${list.map((g) => `• ${g.name} (${g.subject}) — ${fmtDateTime(g.meets_at)}, ${g.place}`).join('\n')}`
    }

    case 'alertas': {
      const alerts = await api.list('alerts', { order: 'starts_at' })
      const next = alerts.filter((a) => new Date(a.starts_at) > Date.now() - 6 * 3600000).slice(0, 4)
      if (!next.length) return 'No hay eventos próximos publicados.'
      return `Lo que viene en el campus:\n${next.map((a) => `• ${a.title} — ${fmtDateTime(a.starts_at)}`).join('\n')}`
    }

    case 'reporte':
      return 'Para reportar un daño ve a Reportes → "Reportar", elige la categoría y el lugar. Mantenimiento verá el reporte y podrás seguir su estado: abierto → en revisión → en reparación → resuelto.'

    default:
      return 'Todavía no sé responder eso en modo sin IA. Prueba con: "¿qué tengo mañana?", "¿cuánto se demora la cafetería?", "¿dónde queda la biblioteca?", "¿cuándo es mi próximo parcial?" o "grupos de autómatas".'
  }
}
