import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'

/**
 * Carga una tabla y la mantiene actualizada en tiempo real.
 * const { rows, loading, error, reload } = useTable('alerts', { order: 'starts_at' })
 */
export function useTable(table, options = {}) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const key = JSON.stringify(options)

  const reload = useCallback(async () => {
    try {
      setRows(await api.list(table, JSON.parse(key)))
      setError(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [table, key])

  useEffect(() => {
    reload()
    return api.subscribe(table, reload)
  }, [table, reload])

  return { rows, loading, error, reload }
}
