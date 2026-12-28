// Portada pública (sin sesión).
import { Link } from 'react-router-dom'
import Feed from '../components/Feed'
import Icon from '../components/Icon'

const LOCKED = ['Comentar y reaccionar', 'Tu horario y fechas', 'Turnos sin hacer fila', 'Grupos de estudio', 'Asistente, alertas y reportes']

export default function Comunidad() {
  return (
    <div className="social">
      <Feed />
      <aside className="social-side">
        <section className="card">
          <h2>Únete a la comunidad</h2>
          <p className="muted">Con tu cuenta puedes usar:</p>
          <ul className="locked">
            {LOCKED.map((x) => (
              <li key={x}>
                <Icon name="lock" size={16} /> {x}
              </li>
            ))}
          </ul>
          <Link to="/" className="btn btn-primary btn-block">
            Iniciar sesión o registrarme
          </Link>
        </section>
      </aside>
    </div>
  )
}
