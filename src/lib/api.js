// Capa de datos única. Las páginas sólo usan `api` y no saben si hablan con Supabase o con el modo demo.
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config'
import { api as demoApi } from './demoStore'

// "Recordarme": con la casilla marcada la sesión sobrevive al cerrar el navegador; sin marcar, no.
const REMEMBER_KEY = 'uniconnect-remember'
export const setRemember = (remember) => localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0')
export const sessionStore = {
  getItem: (k) => sessionStorage.getItem(k) ?? localStorage.getItem(k),
  setItem(k, v) {
    this.removeItem(k)
    const store = localStorage.getItem(REMEMBER_KEY) === '1' ? localStorage : sessionStorage
    store.setItem(k, v)
  },
  removeItem(k) {
    sessionStorage.removeItem(k)
    localStorage.removeItem(k)
  },
}

export const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { storage: sessionStore } })
    : null
export const isDemo = !supabase

const check = ({ data, error }) => {
  if (error) throw new Error(error.message)
  return data
}

const remoteApi = {
  async list(table, { eq = {}, order, ascending = true } = {}) {
    let q = supabase.from(table).select('*')
    for (const [k, v] of Object.entries(eq)) q = q.eq(k, v)
    if (order) q = q.order(order, { ascending })
    return check(await q)
  },
  async insert(table, row) {
    return check(await supabase.from(table).insert(row).select().single())
  },
  async update(table, id, patch) {
    return check(await supabase.from(table).update(patch).eq('id', id).select().single())
  },
  async remove(table, id) {
    return check(await supabase.from(table).delete().eq('id', id))
  },
  async removeWhere(table, eq) {
    let q = supabase.from(table).delete()
    for (const [k, v] of Object.entries(eq)) q = q.eq(k, v)
    return check(await q)
  },
  async rpc(name, args) {
    return check(await supabase.rpc(name, args))
  },
  subscribe(table, cb) {
    const ch = supabase
      .channel(`rt-${table}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, cb)
      .subscribe()
    return () => supabase.removeChannel(ch)
  },
}

export const api = isDemo ? demoApi : remoteApi
