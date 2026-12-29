import { useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Marker, Popup, Tooltip, ZoomControl, useMap } from 'react-leaflet'
import L from 'leaflet'
import Icon, { PATHS } from '../components/Icon'
import 'leaflet/dist/leaflet.css'
import { PageHeader } from '../components/Layout'
import { useTable } from '../hooks/useTable'
import { useAuth } from '../context/AuthContext'
import { queueSnapshot } from './Turnos'
import SedesMapa from '../components/SedesMapa'
import { useUbicacion } from '../hooks/useUbicacion'
import { SEDES_MAPA, comoLlegar, distanciaKm } from '../lib/ubicaciones'
import { CAMPUS_CENTER, CAMPUS_ZOOM, PLACE_TYPES } from '../config'
import { REPORT_AUTOMATON } from '../lib/automata'

const TYPE_ICONS = { academico: 'bank', biblioteca: 'book', comida: 'food', servicios: 'health', deporte: 'ball', laboratorio: 'flask' }

const pinIcon = (type, active) =>
  L.divIcon({
    className: '',
    iconSize: [38, 38],
    iconAnchor: [19, 38],
    popupAnchor: [0, -36],
    html: `<div class="map-pin ${active ? 'on' : ''}" style="--c:${PLACE_TYPES[type]?.color}"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${PATHS[TYPE_ICONS[type] ?? 'pin']}"/></svg></div>`,
  })

function FlyTo({ place }) {
  const map = useMap()
  useEffect(() => {
    if (place) map.flyTo([place.lat, place.lng], Math.max(map.getZoom(), CAMPUS_ZOOM), { duration: 0.6 })
  }, [map, place])
  return null
}

export default function Mapa() {
  const { user, profile } = useAuth()
  const { rows: places } = useTable('places', { order: 'name' })
  const { rows: queues } = useTable('queues', { order: 'position' })
  const { rows: tickets } = useTable('tickets')
  const { rows: reports } = useTable('reports')
  const { rows: alerts } = useTable('alerts')
  const [hidden, setHidden] = useState([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [sede, setSede] = useState(null)
  const { yo, estado, pedirUbicacion } = useUbicacion()

  // Con sesión, el mapa va a la sede del usuario; sin sesión, a la más cercana
  const automatica = useMemo(() => {
    const conCoords = SEDES_MAPA.filter((s) => s.coords)
    const propia = conCoords.find((s) => s.id === profile?.sede_id)
    const cercana = yo && [...conCoords].sort((a, b) => distanciaKm(yo, a.coords) - distanciaKm(yo, b.coords))[0]
    const s = propia ?? cercana
    return s ? { id: s.id, lat: s.coords[0], lng: s.coords[1] } : null
  }, [profile?.sede_id, yo])
  const destino = sede ?? automatica

  const info = useMemo(() => {
    const now = Date.now()
    return Object.fromEntries(
      places.map((p) => [
        p.id,
        {
          queues: queues.filter((q) => q.place_id === p.id).map((q) => ({ q, s: queueSnapshot(q, tickets, user?.id) })),
          openReports: reports.filter((r) => r.place_id === p.id && !REPORT_AUTOMATON.final.includes(r.status)).length,
          alerts: alerts.filter((a) => a.place_id === p.id && new Date(a.starts_at) > now - 6 * 3600000),
        },
      ]),
    )
  }, [places, queues, tickets, reports, alerts, user])

  const visible = places.filter(
    (p) => !hidden.includes(p.type) && `${p.name} ${p.description}`.toLowerCase().includes(search.toLowerCase()),
  )
  const toggleLayer = (k) => setHidden(hidden.includes(k) ? hidden.filter((x) => x !== k) : [...hidden, k])

  return (
    <>
      <PageHeader title="Mapa del Campus" subtitle="Encuentra fácilmente los lugares que necesitas" />

      <div className="map-layout">
        <div className="card map-panel">
          <label className="map-search">
            <Icon name="search" size={18} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar en el mapa…" aria-label="Buscar en el mapa" />
          </label>
          <strong>Capas del mapa</strong>
          {Object.entries(PLACE_TYPES).map(([k, v]) => (
            <label key={k} className="layer">
              <input type="checkbox" checked={!hidden.includes(k)} onChange={() => toggleLayer(k)} />
              {v.label}
              <span className="dot" style={{ background: v.color }} />
            </label>
          ))}
        </div>
        <div className="card map-card">
          <MapContainer center={CAMPUS_CENTER} zoom={CAMPUS_ZOOM} scrollWheelZoom zoomControl={false} className="map">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxZoom={19}
            />
            <ZoomControl position="bottomright" />
            <FlyTo place={places.find((p) => p.id === selected)} />
            <FlyTo place={destino} />
            {SEDES_MAPA.filter((s) => s.coords).map((s) => (
              <Marker key={s.id} position={s.coords} icon={pinIcon('academico', destino?.id === s.id)}>
                <Popup>
                  <strong>{s.nombre}</strong>
                  <br />
                  <a href={comoLlegar(s)} target="_blank" rel="noreferrer">
                    Cómo llegar con Google Maps
                  </a>
                </Popup>
              </Marker>
            ))}
            {yo && (
              <CircleMarker center={yo} radius={9} pathOptions={{ color: '#fff', weight: 3, fillColor: '#2374c6', fillOpacity: 1 }}>
                <Popup>Estás aquí</Popup>
              </CircleMarker>
            )}
            {visible.map((p) => (
              <Marker
                key={p.id}
                position={[p.lat, p.lng]}
                icon={pinIcon(p.type, selected === p.id)}
                eventHandlers={{ click: () => setSelected(p.id) }}
              >
                <Tooltip direction="top" offset={[0, -36]}>
                  {p.name}
                </Tooltip>
                <Popup>
                  <strong>{p.name}</strong>
                  <br />
                  {p.description}
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        <ul className="place-list">
          {visible.map((p) => {
            const i = info[p.id] || { queues: [], alerts: [], openReports: 0 }
            return (
              <li
                key={p.id}
                className={`card place ${selected === p.id ? 'on' : ''}`}
                onClick={() => setSelected(p.id)}
              >
                <div className="row">
                  <span className="dot" style={{ background: PLACE_TYPES[p.type]?.color }} />
                  <strong className="grow">{p.name}</strong>
                </div>
                <small className="muted">{p.description}</small>
                <div className="row wrap">
                  {i.queues.map(({ q, s }) => (
                    <span key={q.id} className="pill pill-blue">
                      {q.name.split('–')[1]?.trim() ?? q.name}: {s.waiting.length} en fila
                    </span>
                  ))}
                  {i.alerts.length > 0 && <span className="pill pill-amber">{i.alerts.length} evento(s)</span>}
                  {i.openReports > 0 && <span className="pill pill-red">{i.openReports} reporte(s)</span>}
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <SedesMapa
        yo={yo}
        estado={estado}
        pedirUbicacion={pedirUbicacion}
        onVer={(s) => {
          setSelected(null)
          setSede({ id: s.id, lat: s.coords[0], lng: s.coords[1] })
          document.querySelector('.map-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }}
      />
    </>
  )
}