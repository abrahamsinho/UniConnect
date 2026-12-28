// Datos de ejemplo para el MODO DEMO (cuando no hay Supabase configurado).
// Incluye un histórico simulado de turnos para que la página de estadísticas tenga datos reales que analizar.
import { CAMPUS_CENTER } from '../config'

export const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001'

// Cuentas de ejemplo para probar cada rol en modo demo
export const DEMO_ACCOUNTS = [
  { id: DEMO_USER_ID, label: 'Estudiante' },
  { id: 'u-personal', label: 'Personal laboral' },
  { id: 'u-admin', label: 'Admin de sede' },
  { id: 'u-super', label: 'Super admin' },
]

const person = (id, email, full_name, tipo, extra = {}) => ({
  id, email, full_name, tipo, sede_id: 'piedra_bolivar', nivel: 'usuario', estado: 'activo', datos: {}, career: '', ...extra,
})

// PRNG con semilla (mulberry32) para que el histórico sea siempre el mismo
function rng(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const expRand = (r, mean) => -Math.log(1 - r()) * mean

let idc = 0
const id = (p) => `${p}-${(++idc).toString().padStart(5, '0')}`

const [LAT, LNG] = CAMPUS_CENTER
const at = (dLat, dLng) => ({ lat: +(LAT + dLat).toFixed(6), lng: +(LNG + dLng).toFixed(6) })

function dayAt(daysAgo, h, m = 0) {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  d.setHours(h, m, 0, 0)
  return d
}

// Las noticias de los blogs se traen solas (lib/blogs.js); aquí sólo hay ejemplos
const ejemplo = (id, sede_id, daysAgo, title, body) => ({
  id, sede_id, author_name: 'Publicación de ejemplo', title, body, image_url: null, source_url: null,
  created_at: dayAt(daysAgo, 9).toISOString(),
})

const buildPosts = () => [
  ejemplo('post-ejemplo-pb', 'piedra_bolivar', 13, 'Muestra de proyectos de Ingeniería',
    'Los semilleros presentan sus proyectos en el Bloque B. Entrada libre para la comunidad.'),
  ejemplo('post-ejemplo-za', 'zaragocilla', 16, 'Jornada de salud en Zaragocilla',
    'Tamizaje y orientación a cargo de estudiantes de Ciencias de la Salud.'),
]

export function buildSeed() {
  idc = 0
  const places = [
    { id: 'pl-biblio', name: 'Biblioteca Central', type: 'biblioteca', ...at(0.0004, -0.0006), description: 'Préstamo de libros, salas de estudio y cubículos. Lun–Sáb 7:00–20:00.' },
    { id: 'pl-cafe', name: 'Cafetería Principal', type: 'comida', ...at(-0.0006, 0.0003), description: 'Almuerzos, desayunos y snacks. Pico de 12:00 a 13:30.' },
    { id: 'pl-b1', name: 'Bloque A – Ingenierías', type: 'academico', ...at(0.0009, 0.0005), description: 'Salones A101–A410, sala de profesores de ingeniería.' },
    { id: 'pl-b2', name: 'Bloque B – Ciencias Básicas', type: 'academico', ...at(0.0002, 0.0011), description: 'Salones B101–B305, auditorio menor.' },
    { id: 'pl-lab', name: 'Laboratorio de Sistemas Digitales', type: 'laboratorio', ...at(0.0011, -0.0002), description: 'FPGAs, osciloscopios y bancos de prueba. Préstamo con carné.' },
    { id: 'pl-sala', name: 'Sala de Cómputo 2', type: 'laboratorio', ...at(0.0006, 0.0001), description: '40 equipos, acceso libre fuera de clase.' },
    { id: 'pl-bien', name: 'Bienestar Universitario', type: 'servicios', ...at(-0.0003, -0.001), description: 'Psicología, salud, apoyo financiero y actividades.' },
    { id: 'pl-reg', name: 'Registro y Admisiones', type: 'servicios', ...at(-0.0009, -0.0004), description: 'Certificados, matrícula y carnés.' },
    { id: 'pl-cancha', name: 'Coliseo y Canchas', type: 'deporte', ...at(-0.0012, 0.0012), description: 'Fútbol, baloncesto, gimnasio. Reservas en Bienestar.' },
    { id: 'pl-tienda', name: 'Tienda / Papelería', type: 'comida', ...at(-0.0002, 0.0006), description: 'Fotocopias, impresiones y café.' },
  ]

  const queues = [
    { id: 'q-cafe', position: 1, name: 'Cafetería – Almuerzo', prefix: 'C', place_id: 'pl-cafe', service_minutes: 2.5, is_open: true },
    { id: 'q-biblio', position: 2, name: 'Biblioteca – Préstamos', prefix: 'B', place_id: 'pl-biblio', service_minutes: 4, is_open: true },
    { id: 'q-cub', position: 3, name: 'Biblioteca – Cubículos', prefix: 'S', place_id: 'pl-biblio', service_minutes: 3, is_open: true },
  ]

  // ── Histórico de turnos: simulación de una cola M/M/1 por día hábil ──
  const r = rng(42)
  const tickets = []
  const arrivalRates = {
    // tasa de llegada λ (personas/min) según la hora
    'q-cafe': { hours: [7, 15], lambda: (h) => (h === 12 || h === 13 ? 0.34 : h === 11 || h === 14 ? 0.18 : 0.06) },
    'q-biblio': { hours: [7, 19], lambda: (h) => (h >= 10 && h <= 12) || (h >= 15 && h <= 17) ? 0.12 : 0.04 },
    'q-cub': { hours: [7, 19], lambda: (h) => (h >= 9 && h <= 16 ? 0.09 : 0.03) },
  }
  for (let daysAgo = 14; daysAgo >= 1; daysAgo--) {
    const wd = dayAt(daysAgo, 0).getDay()
    if (wd === 0) continue
    for (const q of queues) {
      const p = arrivalRates[q.id]
      let t = dayAt(daysAgo, p.hours[0])
      const end = dayAt(daysAgo, p.hours[1])
      let serverFree = new Date(t)
      let n = 0
      while (true) {
        const h = t.getHours()
        const lam = p.lambda(h) * (wd === 6 ? 0.4 : 1)
        t = new Date(t.getTime() + expRand(r, 1 / lam) * 60000)
        if (t >= end) break
        n++
        const x = r()
        const ticket = {
          id: id('tk'),
          queue_id: q.id,
          user_id: null,
          number: n,
          created_at: t.toISOString(),
          called_at: null,
          served_at: null,
          status: 'atendido',
        }
        if (x < 0.04) {
          ticket.status = 'cancelado'
        } else {
          const called = new Date(Math.max(t, serverFree))
          ticket.called_at = called.toISOString()
          if (x < 0.09) {
            ticket.status = 'ausente'
            serverFree = new Date(called.getTime() + 60000)
          } else {
            const service = Math.max(0.5, expRand(r, q.service_minutes))
            const served = new Date(called.getTime() + service * 60000)
            ticket.served_at = served.toISOString()
            serverFree = served
          }
        }
        tickets.push(ticket)
      }
    }
  }

  // ── Turnos de hoy (fila en vivo) ──
  const now = new Date()
  const mins = (m) => new Date(now.getTime() - m * 60000).toISOString()
  const today = [
    ['q-cafe', 41, 'atendido', 34, 31], ['q-cafe', 42, 'atendido', 30, 27], ['q-cafe', 43, 'atendido', 27, 24],
    ['q-cafe', 44, 'atendido', 24, 21], ['q-cafe', 45, 'llamado', 20, 1],
    ['q-cafe', 46, 'esperando', 12], ['q-cafe', 47, 'esperando', 9], ['q-cafe', 48, 'esperando', 7],
    ['q-cafe', 49, 'esperando', 4], ['q-cafe', 50, 'esperando', 2],
    ['q-biblio', 12, 'atendido', 25, 18], ['q-biblio', 13, 'llamado', 15, 3], ['q-biblio', 14, 'esperando', 6],
    ['q-cub', 7, 'atendido', 40, 30],
  ]
  for (const [qid, num, status, createdAgo, calledAgo] of today) {
    const t = { id: id('tk'), queue_id: qid, user_id: null, number: num, status, created_at: mins(createdAgo), called_at: null, served_at: null }
    if (status !== 'esperando') t.called_at = mins(calledAgo)
    if (status === 'atendido') t.served_at = mins(calledAgo - 3)
    tickets.push(t)
  }

  const courses = [
    { id: id('co'), user_id: DEMO_USER_ID, name: 'Probabilidad y Estadística', code: 'MA2301', room: 'B-204', day: 1, start_time: '07:00', end_time: '09:00', color: '#2f5d8a' },
    { id: id('co'), user_id: DEMO_USER_ID, name: 'Sistemas Digitales', code: 'IE2210', room: 'Lab. SD', day: 1, start_time: '10:00', end_time: '12:00', color: '#4a6b2f' },
    { id: id('co'), user_id: DEMO_USER_ID, name: 'Ciencia de Datos', code: 'IS3105', room: 'Sala 2', day: 2, start_time: '08:00', end_time: '10:00', color: '#7a4fa0' },
    { id: id('co'), user_id: DEMO_USER_ID, name: 'Teoría de Autómatas', code: 'IS2402', room: 'A-301', day: 2, start_time: '14:00', end_time: '16:00', color: '#c2483d' },
    { id: id('co'), user_id: DEMO_USER_ID, name: 'Inglés V', code: 'IN0505', room: 'A-105', day: 3, start_time: '09:00', end_time: '11:00', color: '#d98b1f' },
    { id: id('co'), user_id: DEMO_USER_ID, name: 'Desarrollo de Aplicaciones', code: 'IX24455', room: 'Sala 2', day: 3, start_time: '14:00', end_time: '17:00', color: '#2e8a6a' },
    { id: id('co'), user_id: DEMO_USER_ID, name: 'Probabilidad y Estadística', code: 'MA2301', room: 'B-204', day: 4, start_time: '07:00', end_time: '09:00', color: '#2f5d8a' },
    { id: id('co'), user_id: DEMO_USER_ID, name: 'Metodología de la Investigación', code: 'IX24457', room: 'A-210', day: 4, start_time: '11:00', end_time: '13:00', color: '#5b6b7a' },
    { id: id('co'), user_id: DEMO_USER_ID, name: 'Ciencia de Datos', code: 'IS3105', room: 'Sala 2', day: 5, start_time: '08:00', end_time: '10:00', color: '#7a4fa0' },
    { id: id('co'), user_id: DEMO_USER_ID, name: 'Teoría de Autómatas', code: 'IS2402', room: 'A-301', day: 5, start_time: '14:00', end_time: '16:00', color: '#c2483d' },
  ]

  const future = (days, h = 8) => dayAt(-days, h).toISOString()
  const events = [
    { id: id('ev'), user_id: null, title: 'Semana de parciales (2.º corte)', date: future(5), type: 'institucional' },
    { id: id('ev'), user_id: DEMO_USER_ID, title: 'Parcial de Probabilidad – distribuciones', date: future(6, 7), type: 'parcial' },
    { id: id('ev'), user_id: DEMO_USER_ID, title: 'Entrega taller AFD → AFN', date: future(3, 23), type: 'entrega' },
    { id: id('ev'), user_id: DEMO_USER_ID, title: 'Avance proyecto integrador UniConnect', date: future(9, 14), type: 'entrega' },
    { id: id('ev'), user_id: null, title: 'Festivo – no hay clases', date: future(12), type: 'festivo' },
  ]

  const study_groups = [
    { id: 'sg-1', name: 'Parcial de Probabilidad', subject: 'Probabilidad y Estadística', description: 'Ejercicios de distribuciones binomial, Poisson y normal. Traer calculadora.', place: 'Biblioteca – sala 3', meets_at: future(2, 16), capacity: 8, owner_id: 'u-otro' },
    { id: 'sg-2', name: 'AFD, AFN y expresiones regulares', subject: 'Teoría de Autómatas', description: 'Repasamos conversión AFN→AFD y minimización.', place: 'Bloque A – A-301', meets_at: future(1, 17), capacity: 6, owner_id: 'u-otro' },
    { id: 'sg-3', name: 'Pandas desde cero', subject: 'Ciencia de Datos', description: 'Limpieza de datos y gráficas con un dataset real del campus.', place: 'Sala de Cómputo 2', meets_at: future(4, 10), capacity: 12, owner_id: DEMO_USER_ID },
    { id: 'sg-4', name: 'Speaking club', subject: 'Inglés V', description: 'Practicamos la presentación oral del final.', place: 'Bienestar – salón 2', meets_at: future(3, 12), capacity: 10, owner_id: 'u-otro' },
  ]
  const group_members = [
    { group_id: 'sg-1', user_id: 'u-a' }, { group_id: 'sg-1', user_id: 'u-b' }, { group_id: 'sg-1', user_id: 'u-c' },
    { group_id: 'sg-2', user_id: 'u-a' }, { group_id: 'sg-2', user_id: 'u-d' }, { group_id: 'sg-2', user_id: 'u-e' },
    { group_id: 'sg-2', user_id: 'u-f' }, { group_id: 'sg-2', user_id: 'u-g' },
    { group_id: 'sg-3', user_id: DEMO_USER_ID }, { group_id: 'sg-3', user_id: 'u-b' },
    { group_id: 'sg-4', user_id: 'u-c' },
  ]

  const ago = (d, h = 10) => dayAt(d, h).toISOString()
  const reports = [
    { id: id('rp'), user_id: DEMO_USER_ID, title: 'Proyector no enciende', description: 'El proyector del A-301 no enciende desde el lunes.', category: 'tecnologia', place_id: 'pl-b1', status: 'en_progreso', created_at: ago(3) },
    { id: id('rp'), user_id: 'u-a', title: 'Fuga en lavamanos', description: 'Baño del segundo piso, lavamanos izquierdo gotea constantemente.', category: 'agua', place_id: 'pl-b2', status: 'abierto', created_at: ago(1, 9) },
    { id: id('rp'), user_id: 'u-b', title: 'Wi‑Fi caído en biblioteca', description: 'No conecta la red del campus en el segundo piso.', category: 'tecnologia', place_id: 'pl-biblio', status: 'en_revision', created_at: ago(2, 15) },
    { id: id('rp'), user_id: 'u-c', title: 'Silla rota', description: 'Silla con el espaldar suelto en Sala de Cómputo 2, puesto 14.', category: 'mobiliario', place_id: 'pl-sala', status: 'resuelto', created_at: ago(8) },
    { id: id('rp'), user_id: 'u-d', title: 'Luz parpadeando', description: 'Lámpara del pasillo frente al laboratorio parpadea.', category: 'electrico', place_id: 'pl-lab', status: 'abierto', created_at: ago(0, 8) },
    { id: id('rp'), user_id: 'u-e', title: 'Canecas llenas', description: 'Las canecas de la cafetería están llenas desde la mañana.', category: 'aseo', place_id: 'pl-cafe', status: 'resuelto', created_at: ago(5, 13) },
    { id: id('rp'), user_id: 'u-f', title: 'Toma eléctrica sin corriente', description: 'Mesa 4 de la biblioteca no tiene corriente.', category: 'electrico', place_id: 'pl-biblio', status: 'rechazado', created_at: ago(10) },
  ]

  const alerts = [
    { id: id('al'), title: 'Feria de prácticas profesionales', body: 'Más de 30 empresas buscando practicantes de ingeniería. Lleva tu hoja de vida.', category: 'academico', starts_at: future(2, 9), place_id: 'pl-b2', created_at: ago(1) },
    { id: id('al'), title: 'Torneo relámpago de fútbol 5', body: 'Inscripciones abiertas en Bienestar hasta el viernes.', category: 'deportivo', starts_at: future(4, 15), place_id: 'pl-cancha', created_at: ago(2) },
    { id: id('al'), title: 'Corte de agua programado', body: 'El Bloque B no tendrá agua de 14:00 a 17:00 por mantenimiento.', category: 'urgente', starts_at: future(0, 14), place_id: 'pl-b2', created_at: ago(0, 7) },
    { id: id('al'), title: 'Jornada de salud mental', body: 'Talleres de manejo del estrés antes de parciales.', category: 'bienestar', starts_at: future(3, 10), place_id: 'pl-bien', created_at: ago(1) },
    { id: id('al'), title: 'Concierto de la banda institucional', body: 'Entrada libre con carné.', category: 'cultural', starts_at: future(6, 18), place_id: 'pl-cancha', created_at: ago(3) },
  ]

  const profiles = [
    person(DEMO_USER_ID, 'demo@uniconnect.edu', 'Estudiante Demo', 'estudiante', { career: 'Ingeniería de Software' }),
    person('u-personal', 'personal@uniconnect.edu', 'Personal Demo', 'personal'),
    person('u-admin', 'admin@uniconnect.edu', 'Admin Demo', 'personal', { nivel: 'admin' }),
    person('u-super', 'super@uniconnect.edu', 'Super Admin', 'personal', { nivel: 'superadmin' }),
    person('u-doc', 'docente@uniconnect.edu', 'Docente de ejemplo', 'docente', { estado: 'pendiente' }),
    person('u-egr', 'egresado@uniconnect.edu', 'Egresado de ejemplo', 'egresado', { estado: 'pendiente', sede_id: 'zaragocilla' }),
  ]

  const posts = buildPosts()
  const post_reactions = [
    ['post-ejemplo-pb', 'u-a', 'like'], ['post-ejemplo-pb', 'u-d', 'party'],
  ].map(([post_id, user_id, kind]) => ({ id: `${post_id}-${user_id}`, post_id, user_id, kind }))
  const post_comments = []

  return { profiles, places, queues, tickets, courses, events, study_groups, group_members, reports, alerts, posts, post_reactions, post_comments }
}
