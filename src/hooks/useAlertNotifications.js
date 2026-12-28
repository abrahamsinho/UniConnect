import { useEffect, useRef } from 'react'
import { api } from '../lib/api'

/** Muestra una notificación del sistema cuando se publica una alerta nueva (si el usuario dio permiso). */
export function useAlertNotifications() {
  const known = useRef(null)

  useEffect(() => {
    let alive = true
    const check = async () => {
      const rows = await api.list('alerts')
      if (!alive) return
      const ids = new Set(rows.map((r) => r.id))
      if (known.current) {
        for (const r of rows) {
          if (!known.current.has(r.id) && 'Notification' in window && Notification.permission === 'granted') {
            new Notification(`UniConnect · ${r.title}`, { body: r.body, icon: '/icon-192.png' })
          }
        }
      }
      known.current = ids
    }
    check()
    const off = api.subscribe('alerts', check)
    return () => {
      alive = false
      off()
    }
  }, [])
}
