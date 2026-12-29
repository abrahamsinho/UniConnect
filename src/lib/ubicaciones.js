// Ubicación de cada sede (la clave es la misma de SEDE_INFO en roles.js).
// Para completar una: en Google Maps haz clic derecho sobre la sede, copia las coordenadas
// y pégalas como  coords: [latitud, longitud]
// Sin coordenadas, "Cómo llegar" busca la sede por su nombre en Google Maps.
import { SEDE_INFO } from './roles'
import { INSTITUTION } from '../config'

const COORDS = {
  piedra_bolivar: [10.4027174, -75.5055852],
  cerete: [8.9070264, -75.8017118],
  mompox: [9.2333284, -74.4240345],
  zaragocilla: [10.3995394, -75.503205],
}

const CIUDAD = {
  carmen: 'El Carmen de Bolívar, Bolívar',
  magangue: 'Magangué, Bolívar',
  mompox: 'Mompox, Bolívar',
  san_juan: 'San Juan Nepomuceno, Bolívar',
  cerete: 'Cereté, Córdoba',
  lorica: 'Lorica, Córdoba',
}

export const SEDES_MAPA = Object.entries(SEDE_INFO).map(([id, s]) => ({
  id,
  nombre: s.label,
  coords: COORDS[id] ?? null,
  busqueda: CIUDAD[id]
    ? `${INSTITUTION} centro tutorial ${CIUDAD[id]}`
    : `${INSTITUTION} ${s.label.replace(' (posgrados)', '')}, Cartagena`,
}))

// Enlace oficial de Google Maps: no necesita clave ni cuesta nada
export const comoLlegar = (sede) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(sede.coords?.join(',') ?? sede.busqueda)}`

// Distancia en línea recta, en kilómetros (fórmula del haversine)
export function distanciaKm([lat1, lng1], [lat2, lng2]) {
  const rad = (g) => (g * Math.PI) / 180
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(a))
}