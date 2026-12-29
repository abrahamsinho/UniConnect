import { useCallback, useEffect, useState } from 'react'

/** Ubicación del usuario. El navegador muestra el permiso; sólo funciona en https o en localhost. */
export function useUbicacion() {
  const [yo, setYo] = useState(null)
  const [estado, setEstado] = useState('inicial')

  const pedirUbicacion = useCallback(() => {
    if (!navigator.geolocation) return setEstado('error')
    setEstado('buscando')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setYo([coords.latitude, coords.longitude])
        setEstado('lista')
      },
      () => setEstado('error'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }, [])

  // Se pide al abrir el mapa
  useEffect(() => {
    pedirUbicacion()
  }, [pedirUbicacion])

  return { yo, estado, pedirUbicacion }
}
