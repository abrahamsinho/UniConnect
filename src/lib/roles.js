// Tipos de usuario, sedes y campos del formulario de registro.
// Para agregar o quitar un campo basta con editar este archivo.

// ── Sedes y programas ──
const DERECHO = { 'Derecho y Ciencias Políticas': ['Derecho'] }
const HUMANAS = { 'Ciencias Humanas': ['Filosofía', 'Historia', 'Lingüística y Literatura', 'Lenguas Extranjeras (Inglés y Francés)'] }
const SOCIALES = { 'Ciencias Sociales y Educación': ['Comunicación Social', 'Trabajo Social', 'Licenciatura en Educación Infantil'] }

// Programas a distancia (tutorías los fines de semana)
const BASE = ['Administración de Empresas', 'Administración Financiera', 'Administración de Servicios de Salud', 'Ingeniería de Software']
const SST = 'Seguridad y Salud en el Trabajo'
const PUBLICA = 'Administración Pública'
const DISTANCIA_CARTAGENA = [...BASE, PUBLICA, SST]

const CARTAGENA = 'Cartagena de Indias'
const CENTROS = 'Centros tutoriales regionales'

export const SEDE_INFO = {
  san_agustin: { label: 'Claustro de San Agustín', grupo: CARTAGENA, facultades: { ...DERECHO, ...HUMANAS, ...SOCIALES } },
  piedra_bolivar: {
    label: 'Campus Piedra de Bolívar',
    grupo: CARTAGENA,
    facultades: {
      'Ingeniería': ['Ingeniería Civil', 'Ingeniería de Sistemas', 'Ingeniería Química', 'Ingeniería de Alimentos'],
      'Ciencias Económicas': ['Administración de Empresas', 'Administración Industrial', 'Contaduría Pública', 'Economía'],
    },
    distancia: DISTANCIA_CARTAGENA,
  },
  zaragocilla: {
    label: 'Campus de Zaragocilla',
    grupo: CARTAGENA,
    facultades: {
      'Medicina': ['Medicina'],
      'Enfermería': ['Enfermería'],
      'Odontología': ['Odontología'],
      'Ciencias Farmacéuticas': ['Química Farmacéutica'],
    },
    distancia: DISTANCIA_CARTAGENA,
  },
  san_pablo: {
    label: 'Campus San Pablo',
    grupo: CARTAGENA,
    facultades: { 'Ciencias Exactas y Naturales': ['Biología', 'Matemáticas', 'Química', 'Metrología Industrial (tecnología)'] },
    distancia: DISTANCIA_CARTAGENA,
  },
  la_merced: { label: 'Claustro de la Merced (posgrados)', grupo: CARTAGENA },
  carmen: { label: 'El Carmen de Bolívar', grupo: CENTROS, distancia: [...BASE, SST] },
  magangue: { label: 'Magangué', grupo: CENTROS, distancia: [...BASE, PUBLICA, SST] },
  mompox: { label: 'Mompox', grupo: CENTROS, distancia: BASE },
  san_juan: { label: 'San Juan Nepomuceno', grupo: CENTROS, distancia: BASE },
  cerete: { label: 'Cereté', grupo: CENTROS, distancia: [...BASE, PUBLICA] },
  lorica: { label: 'Lorica', grupo: CENTROS, distancia: BASE },
}
export const SEDES = Object.fromEntries(Object.entries(SEDE_INFO).map(([k, v]) => [k, v.label]))

const TODAS_LAS_FACULTADES = Object.assign({}, ...Object.values(SEDE_INFO).map((s) => s.facultades))
const facultadesDe = (sede) => SEDE_INFO[sede]?.facultades ?? TODAS_LAS_FACULTADES
const presenciales = (sede) => Object.values(SEDE_INFO[sede]?.facultades ?? {}).flat()
const unicos = (xs) => [...new Set(xs)]

const modalidadesDe = (sede) => [
  ...(presenciales(sede).length ? ['Presencial'] : []),
  ...(SEDE_INFO[sede]?.distancia ? ['A distancia'] : []),
  ...(SEDE_INFO[sede]?.grupo === CARTAGENA ? ['Posgrado'] : []),
]

// ── Formulario de cada tipo de usuario ──
// Cada campo: k = nombre, label, type ('text' por defecto, 'number', 'select'), options, optional, wide
const semestres = Array.from({ length: 12 }, (_, i) => String(i + 1))

export const TIPOS = {
  estudiante: {
    label: 'Estudiante',
    needsApproval: false,
    pideCodigo: true,
    fields: (sede, d) => [
      { k: 'modalidad', label: 'Modalidad', type: 'select', options: modalidadesDe(sede) },
      d.modalidad === 'Posgrado'
        ? { k: 'programa', label: 'Programa de posgrado', wide: true }
        : {
            k: 'programa', label: 'Programa académico', type: 'select', wide: true,
            options: d.modalidad === 'A distancia' ? SEDE_INFO[sede]?.distancia ?? [] : d.modalidad === 'Presencial' ? presenciales(sede) : [],
          },
      { k: 'semestre', label: 'Semestre', type: 'select', options: semestres },
      ...(d.modalidad === 'Presencial' ? [{ k: 'jornada', label: 'Jornada', type: 'select', options: ['Diurna', 'Nocturna'] }] : []),
    ],
  },
  docente: {
    label: 'Docente',
    needsApproval: true,
    pideCodigo: true,
    fields: (sede, d) => [
      ...(SEDE_INFO[sede]?.grupo === CENTROS
        ? [{ k: 'programa', label: 'Programa que orientas', type: 'select', options: SEDE_INFO[sede].distancia, wide: true }]
        : [
            { k: 'facultad', label: 'Facultad', type: 'select', options: Object.keys(facultadesDe(sede)), wide: true },
            { k: 'programa', label: 'Programa', type: 'select', options: facultadesDe(sede)[d.facultad] ?? [], wide: true },
          ]),
      { k: 'vinculacion', label: 'Vinculación', type: 'select', options: ['Planta', 'Ocasional', 'Cátedra'] },
      { k: 'titulo', label: 'Máximo título', type: 'select', options: ['Pregrado', 'Especialización', 'Maestría', 'Doctorado'] },
    ],
  },
  personal: {
    label: 'Personal laboral',
    needsApproval: true,
    fields: () => [
      { k: 'dependencia', label: 'Dependencia', type: 'select', wide: true, options: ['Administrativa', 'Aseo', 'Biblioteca', 'Bienestar', 'Cafetería', 'Mantenimiento', 'Seguridad', 'Sistemas'] },
      { k: 'cargo', label: 'Cargo' },
      { k: 'contrato', label: 'Tipo de contrato', type: 'select', options: ['Planta', 'Contratista', 'Temporal'] },
    ],
  },
  egresado: {
    label: 'Egresado',
    needsApproval: true,
    pideCodigo: true,
    fields: (sede) => {
      const programas = unicos([...presenciales(sede), ...(SEDE_INFO[sede]?.distancia ?? [])])
      return [
        programas.length
          ? { k: 'programa', label: 'Programa del que egresaste', type: 'select', options: programas, wide: true }
          : { k: 'programa', label: 'Posgrado del que egresaste', wide: true },
        { k: 'anio_grado', label: 'Año de grado', type: 'number' },
        { k: 'ocupacion', label: 'Ocupación actual', optional: true },
        { k: 'empresa', label: 'Empresa', optional: true, wide: true },
      ]
    },
  },
  visitante: {
    label: 'Visitante externo',
    needsApproval: true,
    fields: () => [
      { k: 'entidad', label: 'Entidad o empresa', wide: true },
      { k: 'motivo', label: 'Motivo de la visita', type: 'select', wide: true, options: ['Evento académico', 'Convenio o práctica', 'Proveedor o contratista', 'Otro'] },
      { k: 'contacto', label: 'Persona de contacto en la universidad', wide: true },
    ],
  },
}

const COMMON_FIELDS = [
  { k: 'tipo_documento', label: 'Tipo de documento', type: 'select', options: ['CC', 'TI', 'CE', 'Pasaporte'] },
  { k: 'documento', label: 'Número de documento' },
  { k: 'telefono', label: 'Celular' },
]
const CODIGO = { k: 'codigo', label: 'Código universitario' }

/** Datos personales que se piden según el rol (el código universitario no aplica a todos). */
export const personalFields = (tipo) =>
  TIPOS[tipo]?.pideCodigo
    ? [...COMMON_FIELDS, CODIGO]
    : COMMON_FIELDS.map((f) => (f.k === 'telefono' ? { ...f, wide: true } : f))

export const NIVELES = { usuario: 'Usuario', admin: 'Admin de sede', superadmin: 'Super admin' }
export const ESTADOS = { pendiente: 'Pendiente', activo: 'Activo', rechazado: 'Rechazado' }

export const isAdmin = (p) => p?.nivel === 'admin' || p?.nivel === 'superadmin'
/** Puede atender filas, gestionar reportes y publicar alertas. */
export const canManageServices = (p) => isAdmin(p) || (p?.tipo === 'personal' && p?.estado === 'activo')
/** Un admin sólo gestiona usuarios comunes de su sede; el super admin gestiona a todos menos a sí mismo. */
export const canManageUser = (me, u) =>
  me.id !== u.id &&
  (me.nivel === 'superadmin' || (me.nivel === 'admin' && u.sede_id === me.sede_id && u.nivel === 'usuario'))
