// Autómatas finitos deterministas (AFD) que gobiernan los estados de UniConnect.
// Materia: Teoría de Autómatas.
//
// Un AFD es M = (Q, Σ, δ, q0, F):
//   Q  = conjunto de estados
//   Σ  = alfabeto de entrada (las acciones que se pueden aplicar)
//   δ  = función de transición Q × Σ → Q
//   q0 = estado inicial
//   F  = estados de aceptación (finales)
// La misma tabla de transiciones se valida en la base de datos (trigger SQL),
// así ni la app ni un cliente malicioso pueden saltarse un estado.

export const TICKET_AUTOMATON = {
  name: 'Turno en fila',
  initial: 'esperando',
  final: ['atendido', 'cancelado', 'ausente'],
  labels: {
    esperando: 'En espera',
    llamado: 'Llamado',
    atendido: 'Atendido',
    cancelado: 'Cancelado',
    ausente: 'No se presentó',
  },
  // δ(estado, acción) = nuevo estado
  delta: {
    esperando: { llamar: 'llamado', cancelar: 'cancelado' },
    llamado: { atender: 'atendido', marcar_ausente: 'ausente', cancelar: 'cancelado' },
    atendido: {},
    cancelado: {},
    ausente: {},
  },
}

export const REPORT_AUTOMATON = {
  name: 'Reporte de instalación',
  initial: 'abierto',
  final: ['resuelto', 'rechazado'],
  labels: {
    abierto: 'Abierto',
    en_revision: 'En revisión',
    en_progreso: 'En reparación',
    resuelto: 'Resuelto',
    rechazado: 'Rechazado',
  },
  delta: {
    abierto: { revisar: 'en_revision', rechazar: 'rechazado' },
    en_revision: { asignar: 'en_progreso', rechazar: 'rechazado' },
    en_progreso: { resolver: 'resuelto', devolver: 'en_revision' },
    resuelto: { reabrir: 'abierto' },
    rechazado: {},
  },
}

export const ACTION_LABELS = {
  llamar: 'Llamar',
  atender: 'Marcar atendido',
  marcar_ausente: 'No se presentó',
  cancelar: 'Cancelar',
  revisar: 'Pasar a revisión',
  rechazar: 'Rechazar',
  asignar: 'Asignar reparación',
  resolver: 'Marcar resuelto',
  devolver: 'Devolver a revisión',
  reabrir: 'Reabrir',
}

/** Aplica δ. Devuelve el nuevo estado o lanza error si la transición no existe. */
export function transition(automaton, state, action) {
  const next = automaton.delta[state]?.[action]
  if (!next) {
    throw new Error(
      `Transición inválida en "${automaton.name}": δ(${state}, ${action}) no está definida`,
    )
  }
  return next
}

/** Acciones válidas desde un estado (Σ restringido a q). */
export function actionsFrom(automaton, state) {
  return Object.keys(automaton.delta[state] || {})
}

/** ¿Se puede pasar directamente de `from` a `to`? (lo usa el trigger y el modo demo) */
export function canMove(automaton, from, to) {
  return Object.values(automaton.delta[from] || {}).includes(to)
}

/** Procesa una cadena de acciones completa (como un AFD leyendo una palabra). */
export function run(automaton, actions) {
  let q = automaton.initial
  const path = [q]
  for (const a of actions) {
    q = transition(automaton, q, a)
    path.push(q)
  }
  return { state: q, accepted: automaton.final.includes(q), path }
}
