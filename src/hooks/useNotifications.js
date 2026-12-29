import { useEffect } from 'react'
import { api } from '../lib/api'

const RECIENTE = 24 * 3600000

// En celulares Android sólo se puede notificar a través del service worker
async function notificar(title, body, tag) {
  const options = { body, tag, icon: '/icon-192.png' }
  const registro = await navigator.serviceWorker?.getRegistration()
  if (registro) return registro.showNotification(title, options)
  new Notification(title, options)
}

/** Avisa cuando se publica una alerta o una noticia nueva (con la app abierta y permiso concedido). */
export function useNotifications(profile) {
  const userId = profile?.id
  const sedeId = profile?.sede_id

  useEffect(() => {
    let alive = true
    const watch = (table) => {
      let known = null
      const check = async () => {
        const rows = await api.list(table)
        if (!alive) return
        const nuevas = known
          ? rows.filter(
              (r) =>
                !known.has(r.id) &&
                r.author_id !== userId &&
                (!r.sede_id || r.sede_id === sedeId) &&
                Date.now() - new Date(r.created_at ?? Date.now()) < RECIENTE, // ignora noticias viejas importadas
            )
          : []
        known = new Set(rows.map((r) => r.id))
        if (!('Notification' in window) || Notification.permission !== 'granted') return
        for (const r of nuevas) notificar(`UniConnect · ${r.title}`, r.body, r.id).catch(() => {})
      }
      check().catch(() => {})
      return api.subscribe(table, () => check().catch(() => {}))
    }
    const offs = ['alerts', 'posts'].map(watch)
    return () => {
      alive = false
      offs.forEach((off) => off())
    }
  }, [userId, sedeId])
}
