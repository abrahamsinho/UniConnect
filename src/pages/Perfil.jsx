// Mi perfil: los datos con los que se registró el usuario.
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/Layout'
import Icon from '../components/Icon'
import { useAuth } from '../context/AuthContext'
import { TIPOS, NIVELES, ESTADOS, SEDES, personalFields, isAdmin } from '../lib/roles'
import './Perfil.css'

function Datos({ title, rows }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <dl className="perfil-datos">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || <span className="muted">Sin registrar</span>}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function Perfil() {
  const { profile, signOut } = useAuth()
  const datos = profile.datos ?? {}
  const tipo = TIPOS[profile.tipo]
  const rol = isAdmin(profile) ? NIVELES[profile.nivel] : tipo?.label
  const toRow = (f) => [f.label, datos[f.k]]
  const initials = profile.full_name?.split(' ').slice(0, 2).map((x) => x[0]).join('').toUpperCase()

  return (
    <>
      <PageHeader title="Mi perfil" subtitle="Tu información en UniConnect" />
      <section className="card perfil-head">
        <span className="perfil-avatar">{initials || '?'}</span>
        <div className="grow">
          <h2>{profile.full_name}</h2>
          <p className="muted">{profile.email}</p>
          <div className="row wrap">
            <span className="pill pill-blue">{rol}</span>
            <span className={`pill ${profile.estado === 'activo' ? 'pill-green' : 'pill-amber'}`}>{ESTADOS[profile.estado]}</span>
          </div>
        </div>
        <button className="btn btn-ghost" onClick={signOut}>
          <Icon name="logout" size={18} /> Cerrar sesión
        </button>
      </section>

      <div className="perfil-grid">
        <Datos title="Datos personales" rows={personalFields(profile.tipo).map(toRow)} />
        <Datos
          title="En la universidad"
          rows={[
            ['Sede', SEDES[profile.sede_id]],
            ...(tipo?.fields(profile.sede_id, datos) ?? []).map(toRow),
          ]}
        />
      </div>

      <section className="card row between wrap">
        <span className="muted">Si algún dato está mal, pide el cambio al administrador de tu sede.</span>
        <Link to="/mapa" className="btn btn-primary">
          <Icon name="pin" size={18} /> Ver mi sede en el mapa
        </Link>
      </section>
    </>
  )
}