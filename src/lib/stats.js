// Estadística descriptiva y teoría de colas.
// Materias: Probabilidad y Estadística, Ciencia de Datos.

export const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

export function median(xs) {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Desviación estándar muestral (n − 1). */
export function stdDev(xs) {
  if (xs.length < 2) return 0
  const m = mean(xs)
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1))
}

/** Percentil p (0–100) con interpolación lineal. */
export function percentile(xs, p) {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const i = (p / 100) * (s.length - 1)
  const lo = Math.floor(i)
  const hi = Math.ceil(i)
  return s[lo] + (s[hi] - s[lo]) * (i - lo)
}

export function groupCount(items, keyFn) {
  const out = {}
  for (const it of items) {
    const k = keyFn(it)
    out[k] = (out[k] || 0) + 1
  }
  return out
}

export const minutesBetween = (a, b) => (new Date(b) - new Date(a)) / 60000

/**
 * Modelo de colas M/M/1.
 * λ = tasa de llegada (clientes/minuto), μ = tasa de servicio (clientes/minuto).
 * Si ρ = λ/μ ≥ 1 la cola es inestable (crece sin límite).
 */
export function mm1(lambda, mu) {
  const rho = lambda / mu
  if (!mu || rho >= 1) return { rho, stable: false }
  return {
    rho, // utilización del servidor
    stable: true,
    L: rho / (1 - rho), // clientes promedio en el sistema
    Lq: rho ** 2 / (1 - rho), // clientes promedio en la fila
    W: 1 / (mu - lambda), // tiempo promedio en el sistema (min)
    Wq: lambda / (mu * (mu - lambda)), // tiempo promedio de espera en la fila (min)
  }
}

/** P(N = k) de una Poisson con media λ·t — probabilidad de k llegadas en un intervalo. */
export function poisson(k, lambdaT) {
  let f = 1
  for (let i = 2; i <= k; i++) f *= i
  return (Math.exp(-lambdaT) * lambdaT ** k) / f
}

/**
 * Estimación de espera para alguien que toma turno ahora.
 * Usa el tiempo medio de servicio observado hoy; si no hay datos, el valor configurado de la fila.
 */
export function estimateWait(peopleAhead, servedTickets, fallbackMinutes) {
  const durations = servedTickets
    .filter((t) => t.called_at && t.served_at)
    .map((t) => minutesBetween(t.called_at, t.served_at))
    .filter((d) => d > 0 && d < 60)
  const perPerson = durations.length >= 3 ? mean(durations) : fallbackMinutes
  return Math.round(peopleAhead * perPerson)
}
