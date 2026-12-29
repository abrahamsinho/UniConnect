// Panel de sedes del mapa: pide la ubicación, ordena por cercanía y abre Google Maps.
import Icon from './Icon'
import { SEDES_MAPA, comoLlegar, distanciaKm } from '../lib/ubicaciones'

export default function SedesMapa({ yo, estado, pedirUbicacion, onVer }) {
  const km = (s) => (yo && s.coords ? distanciaKm(yo, s.coords) : null)
  const sedes = [...SEDES_MAPA].sort((a, b) => (km(a) ?? Infinity) - (km(b) ?? Infinity))

  return (
    <section className="card sedes-mapa">
      <div className="row between wrap">
        <h2>Sedes de la universidad</h2>
        <button className="btn btn-primary btn-sm" onClick={pedirUbicacion} disabled={estado === 'buscando'}>
          <Icon name="pin" size={16} /> {estado === 'buscando' ? 'Buscando…' : 'Usar mi ubicación'}
        </button>
      </div>
      {estado === 'error' && (
        <p className="muted small">No pudimos obtener tu ubicación. Revisa que hayas dado el permiso y que tengas el GPS encendido.</p>
      )}
      <ul>
        {sedes.map((s) => (
          <li key={s.id}>
            <div className="grow">
              <strong>{s.nombre}</strong>
              {km(s) !== null && <small className="muted"> · a {km(s).toFixed(1)} km en línea recta</small>}
            </div>
            {s.coords && (
              <button className="btn btn-ghost btn-sm" onClick={() => onVer(s)}>
                Ver
              </button>
            )}
            <a className="btn btn-ghost btn-sm" href={comoLlegar(s)} target="_blank" rel="noreferrer">
              Cómo llegar
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
