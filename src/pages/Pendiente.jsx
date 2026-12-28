import { useAuth } from '../context/AuthContext'
import Logo from '../components/Logo'
import { SEDES } from '../lib/roles'

export default function Pendiente() {
  const { profile, signOut } = useAuth()
  const rejected = profile.estado === 'rechazado'
  return (
    <div className="splash">
      <div className="card" style={{ maxWidth: 420, textAlign: 'center' }}>
        <Logo size={56} />
        <h2>{rejected ? 'Cuenta no aprobada' : 'Tu cuenta está en revisión'}</h2>
        <p className="muted">
          {rejected ? 'Comunícate con' : 'Te falta la aprobación de'} la administración de tu sede (
          {SEDES[profile.sede_id] ?? 'sin sede'}).
        </p>
        <button className="btn btn-ghost" onClick={signOut}>
          Cerrar sesión
        </button>
      </div>
    </div>
  )
}
