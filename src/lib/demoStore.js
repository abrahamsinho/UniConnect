// Backend falso para el MODO DEMO: guarda todo en localStorage e imita la API de Supabase,
// incluidas las funciones RPC y el "tiempo real" (sincroniza pestañas con BroadcastChannel).
import { buildSeed, DEMO_USER_ID } from './seed'
import { TICKET_AUTOMATON, REPORT_AUTOMATON, transition } from './automata'

const KEY = 'uniconnect-demo-v3'
let me = DEMO_USER_ID // cuenta que está usando la app
export const setDemoUser = (id) => {
  me = id
}
const listeners = new Map() // table -> Set(cb)
let channel = null
try {
  channel = new BroadcastChannel('uniconnect-demo')
  channel.onmessage = (e) => {
    db = null // otra pestaña cambió los datos: recargar
    emit(e.data.table, false)
  }
} catch {
  /* sin BroadcastChannel: sólo esta pestaña */
}

let db = null
function load() {
  if (db) return db
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) db = JSON.parse(raw)
  } catch {
    /* almacenamiento no disponible */
  }
  if (!db) {
    db = buildSeed()
    save()
  }
  // datos guardados por una versión anterior: se agregan las tablas nuevas sin borrar nada
  if (!db.posts) {
    const { posts, post_reactions, post_comments } = buildSeed()
    Object.assign(db, { posts, post_reactions, post_comments })
    save()
  }
  return db
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    /* modo privado o lleno: los datos viven sólo en memoria */
  }
}
function emit(table, broadcast = true) {
  for (const cb of listeners.get(table) || []) cb({ table })
  if (broadcast && channel) channel.postMessage({ table })
}
function commit(...tables) {
  save()
  tables.forEach((t) => emit(t))
}

const OWNED = new Set(['courses', 'events', 'reports', 'tickets', 'study_groups'])
const delay = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 60))

export function resetDemo() {
  db = buildSeed()
  save()
  for (const t of Object.keys(db)) emit(t)
}

/** Agrega o actualiza noticias de un blog (se reconocen por su enlace). Las borradas no vuelven. */
export function importPosts(posts) {
  const d = load()
  let changed = false
  for (const post of posts) {
    if (d.hidden_sources?.includes(post.source_url)) continue
    const old = d.posts.find((x) => x.source_url === post.source_url)
    if (!old) d.posts.push({ id: crypto.randomUUID(), ...post })
    else if (Object.keys(post).some((k) => old[k] !== post[k])) Object.assign(old, post)
    else continue
    changed = true
  }
  if (changed) commit('posts')
}

export const api = {
  async list(table, { eq = {}, order, ascending = true } = {}) {
    const d = load()
    let rows = (d[table] || []).filter((r) => Object.entries(eq).every(([k, v]) => r[k] === v))
    if (table === 'courses') rows = rows.filter((r) => r.user_id === me)
    if (table === 'events') rows = rows.filter((r) => !r.user_id || r.user_id === me)
    if (order) {
      rows = [...rows].sort((a, b) => (a[order] > b[order] ? 1 : a[order] < b[order] ? -1 : 0) * (ascending ? 1 : -1))
    }
    return delay(rows)
  },

  async insert(table, row) {
    const d = load()
    const full = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...row }
    if (OWNED.has(table) && full.user_id === undefined) full.user_id = me
    if (table === 'study_groups' && !full.owner_id) full.owner_id = me
    if (table === 'reports') full.status = 'abierto'
    if (table === 'group_members') {
      delete full.id
      delete full.created_at
      full.user_id ??= me
      const g = d.study_groups.find((x) => x.id === full.group_id)
      const count = d.group_members.filter((m) => m.group_id === full.group_id).length
      if (g && count >= g.capacity) throw new Error('El grupo está lleno')
    }
    d[table] = [...(d[table] || []), full]
    commit(table)
    return delay(full)
  },

  async update(table, id, patch) {
    const d = load()
    d[table] = d[table].map((r) => (r.id === id ? { ...r, ...patch } : r))
    commit(table)
    return delay(d[table].find((r) => r.id === id))
  },

  async removeWhere(table, eq) {
    const d = load()
    d[table] = d[table].filter((r) => !Object.entries(eq).every(([k, v]) => r[k] === v))
    commit(table)
  },

  async remove(table, id) {
    const source = table === 'posts' && load().posts.find((x) => x.id === id)?.source_url
    if (source) (load().hidden_sources ??= []).push(source)
    return api.removeWhere(table, { id })
  },

  // Mismas funciones que existen como RPC en Postgres (ver supabase/migrations)
  async rpc(name, args) {
    const d = load()
    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)

    if (name === 'take_ticket') {
      const q = d.queues.find((x) => x.id === args.p_queue_id)
      if (!q?.is_open) throw new Error('La fila está cerrada')
      const mine = d.tickets.find(
        (t) => t.user_id === me && t.queue_id === q.id && ['esperando', 'llamado'].includes(t.status),
      )
      if (mine) throw new Error('Ya tienes un turno activo en esta fila')
      const todays = d.tickets.filter((t) => t.queue_id === q.id && new Date(t.created_at) >= startOfDay)
      const number = Math.max(0, ...todays.map((t) => t.number)) + 1
      const t = {
        id: crypto.randomUUID(), queue_id: q.id, user_id: me, number,
        status: TICKET_AUTOMATON.initial, created_at: new Date().toISOString(), called_at: null, served_at: null,
      }
      d.tickets.push(t)
      commit('tickets')
      return delay(t)
    }

    if (name === 'call_next') {
      // cierra el turno "llamado" actual como atendido y llama al siguiente en espera
      const now = new Date().toISOString()
      const active = d.tickets.filter((t) => t.queue_id === args.p_queue_id && t.status === 'llamado')
      for (const t of active) {
        t.status = transition(TICKET_AUTOMATON, t.status, 'atender')
        t.served_at = now
      }
      const next = d.tickets
        .filter((t) => t.queue_id === args.p_queue_id && t.status === 'esperando')
        .sort((a, b) => a.created_at.localeCompare(b.created_at))[0]
      if (next) {
        next.status = transition(TICKET_AUTOMATON, next.status, 'llamar')
        next.called_at = now
      }
      commit('tickets')
      return delay(next || null)
    }

    if (name === 'ticket_action') {
      const t = d.tickets.find((x) => x.id === args.p_ticket_id)
      t.status = transition(TICKET_AUTOMATON, t.status, args.p_action)
      if (t.status === 'llamado') t.called_at = new Date().toISOString()
      if (t.status === 'atendido') t.served_at = new Date().toISOString()
      commit('tickets')
      return delay(t)
    }

    if (name === 'report_action') {
      const r = d.reports.find((x) => x.id === args.p_report_id)
      r.status = transition(REPORT_AUTOMATON, r.status, args.p_action)
      commit('reports')
      return delay(r)
    }

    throw new Error(`RPC desconocida: ${name}`)
  },

  subscribe(table, cb) {
    if (!listeners.has(table)) listeners.set(table, new Set())
    listeners.get(table).add(cb)
    return () => listeners.get(table).delete(cb)
  },
}
