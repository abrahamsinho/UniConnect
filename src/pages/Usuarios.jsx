import { useState } from 'react'
import { PageHeader } from '../components/Layout'
import { Empty, ErrorNote } from '../components/ui'
import { useTable } from '../hooks/useTable'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { SEDES, TIPOS, NIVELES, ESTADOS, personalFields, canManageUser } from '../lib/roles'

const TONES = { pendiente: 'pill-amber', activo: 'pill-green', rechazado: 'pill-red' }

export default function Usuarios() {
  const { profile } = useAuth()
  const { rows: profiles, error: loadError, reload } = useTable('profiles', { order: 'full_name' })
  const { rows: datos } = useTable('profile_datos')
  const [sede, setSede] = useState('')
  const [tipo, setTipo] = useState('')
  const [estado, setEstado] = useState('')
  const [error, setError] = useState(null)
  const isSuper = profile.nivel === 'superadmin'

  const scope = profiles.filter((u) => isSuper || u.sede_id === profile.sede_id)
  const visible = scope.filter(
    (u) => (!sede || u.sede_id === sede) && (!tipo || u.tipo === tipo) && (!estado || u.estado === estado),
  )
  const pending = scope.filter((u) => u.estado === 'pendiente').length

  const update = async (u, patch) => {
    setError(null)
    try {
      await api.update('profiles', u.id, patch)
      await reload()
    } catch (e) {
      setError(e.message)
    }
  }

  // En modo demo los datos del formulario están en el perfil; en Supabase, en una tabla protegida aparte
  const detail = (u) => {
    const d = u.datos ?? datos.find((x) => x.id === u.id)?.datos ?? {}
    const fields = [...personalFields(u.tipo), ...(TIPOS[u.tipo]?.fields(u.sede_id, d) ?? [])]
    return fields.filter((f) => d[f.k]).map((f) => `${f.label}: ${d[f.k]}`)
  }

  return (
    <>
      <PageHeader
        title="Usuarios"
        subtitle={`${isSuper ? 'Todas las sedes' : SEDES[profile.sede_id]} · ${pending} por aprobar`}
      />
      <div className="filters">
        {isSuper && <Filter label="Todas las sedes" value={sede} onChange={setSede} options={SEDES} />}
        <Filter
          label="Todos los tipos"
          value={tipo}
          onChange={setTipo}
          options={Object.fromEntries(Object.entries(TIPOS).map(([k, v]) => [k, v.label]))}
        />
        <Filter label="Todos los estados" value={estado} onChange={setEstado} options={ESTADOS} />
      </div>
      <ErrorNote error={error || loadError} />

      {visible.length === 0 ? (
        <Empty>No hay usuarios con esos filtros.</Empty>
      ) : (
        <ul className="card rows">
          {visible.map((u) => (
            <li key={u.id}>
              <div className="grow">
                <strong>{u.full_name}</strong>
                <small>
                  {TIPOS[u.tipo]?.label ?? 'Sin tipo'} · {SEDES[u.sede_id] ?? 'Sin sede'}
                  {u.nivel !== 'usuario' && ` · ${NIVELES[u.nivel]}`}
                </small>
                <small className="muted">{[u.email, ...detail(u)].filter(Boolean).join(' · ')}</small>
              </div>
              <span className={`pill ${TONES[u.estado]}`}>{ESTADOS[u.estado]}</span>
              {canManageUser(profile, u) && (
                <div className="row wrap">
                  {u.estado !== 'activo' && (
                    <button className="btn btn-primary btn-sm" onClick={() => update(u, { estado: 'activo' })}>
                      Aprobar
                    </button>
                  )}
                  {u.estado !== 'rechazado' && (
                    <button className="btn btn-ghost btn-sm" onClick={() => update(u, { estado: 'rechazado' })}>
                      {u.estado === 'activo' ? 'Desactivar' : 'Rechazar'}
                    </button>
                  )}
                  {isSuper && u.estado === 'activo' && u.nivel !== 'superadmin' && (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => update(u, { nivel: u.nivel === 'admin' ? 'usuario' : 'admin' })}
                    >
                      {u.nivel === 'admin' ? 'Quitar admin' : 'Hacer admin de sede'}
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Filter({ label, value, onChange, options }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      <option value="">{label}</option>
      {Object.entries(options).map(([k, v]) => (
        <option key={k} value={k}>
          {v}
        </option>
      ))}
    </select>
  )
}
