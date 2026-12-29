// Portada pública (sin sesión).
import { Link } from 'react-router-dom'
import Feed from '../components/Feed'
import Icon from '../components/Icon'
import Logo from '../components/Logo'
import { APP_NAME } from '../config'

const PERKS = ['Comentar y reaccionar en noticias', 'Consultar tu horario y turnos', 'Acceder a tus grupos de estudio', 'Recibir alertas personalizadas']

export default function Comunidad() {
  const today = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <>
      <section className="guest-hero">
        <div>
          <span className="guest-date">
            <Icon name="calendar" size={16} /> {today}
          </span>
          <h1>Bienvenido a {APP_NAME}</h1>
          <p>Accede a la información, conoce nuestros servicios y mantente al día con tu universidad.</p>
        </div>
        <Link to="/" className="btn btn-primary" title="Inicia sesión para usar el asistente">
          <Icon name="sparkles" size={20} /> Preguntar al asistente
        </Link>
      </section>

      <div className="guest-columns">
        <Feed />
        <aside className="card guest-join">
          <div className="guest-window" aria-hidden="true">
            <i />
            <Logo size={44} />
          </div>
          <h2>Inicia sesión para disfrutar de todas las funcionalidades</h2>
          <ul>
            {PERKS.map((x) => (
              <li key={x}>
                <span>
                  <Icon name="check" size={16} />
                </span>
                {x}
              </li>
            ))}
          </ul>
          <Link to="/" className="btn btn-primary btn-block">
            <Icon name="user" size={18} /> Iniciar sesión o registrarme
          </Link>
          <p className="guest-tip">
            <Icon name="bulb" size={28} />
            Mientras tanto, puedes explorar la información disponible.
          </p>
        </aside>
      </div>
    </>
  )
}
