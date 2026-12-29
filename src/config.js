// Configuración general de UniConnect.
// Cambia estos valores por los de tu universidad.

export const APP_NAME = 'UniConnect'
export const UNIVERSITY_NAME = 'Mi Universidad'
export const INSTITUTION = 'Universidad de Cartagena'
export const FACULTY = ''

// Centro del mapa del campus (latitud, longitud) y zoom inicial.
// Pon aquí las coordenadas reales de tu campus (búscalas en Google Maps: clic derecho → copiar coordenadas).
export const CAMPUS_CENTER = [10.4027174, -75.5055852] // Campus Piedra de Bolívar
export const CAMPUS_ZOOM = 17

// Credenciales de Supabase (se leen de .env). Si están vacías, la app arranca en MODO DEMO
// con datos locales guardados en el navegador.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
export const DAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export const PLACE_TYPES = {
  academico: { label: 'Bloque académico', color: '#2f5d8a' },
  biblioteca: { label: 'Biblioteca', color: '#7a4fa0' },
  comida: { label: 'Comida', color: '#d98b1f' },
  servicios: { label: 'Servicios', color: '#2e8a6a' },
  deporte: { label: 'Deporte', color: '#c2483d' },
  laboratorio: { label: 'Laboratorio', color: '#4a6b2f' },
}

export const REPORT_CATEGORIES = {
  electrico: 'Eléctrico',
  agua: 'Agua / baños',
  mobiliario: 'Mobiliario',
  tecnologia: 'Tecnología / red',
  aseo: 'Aseo',
  seguridad: 'Seguridad',
  otro: 'Otro',
}

export const ALERT_CATEGORIES = {
  academico: 'Académico',
  cultural: 'Cultural',
  deportivo: 'Deportivo',
  bienestar: 'Bienestar',
  urgente: 'Urgente',
}

export const EVENT_TYPES = {
  parcial: 'Parcial',
  entrega: 'Entrega',
  festivo: 'Festivo',
  institucional: 'Institucional',
}