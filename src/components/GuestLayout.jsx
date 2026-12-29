// Marco para quien entra sin sesión: menú lateral, barra superior y el contenido público.
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Icon from './Icon'
import Logo from './Logo'
import { APP_NAME, INSTITUTION } from '../config'
import './Feed.css'
import './Guest.css'

const EXPLORE = [
  { to: '/mapa', label: 'Mapa Virtual', icon: 'pin' },
  { to: '/conoce', label: 'Conoce la U', icon: 'bank' },
  { to: '/guia', label: 'Guía de servicios', icon: 'book' },
  { to: '/preguntas', label: 'Preguntas frecuentes', icon: 'help' },
]

export default function GuestLayout() {
  const { pathname } = useLocation()

  return (
    <div className="guest">
      <aside className="guest-side">
        <Link to="/noticias" className="guest-brand">
          <Logo size={44} />
          <div>
            <strong>{APP_NAME}</strong>
            <small>{INSTITUTION}</small>
          </div>
        </Link>
        <nav className="guest-nav" aria-label="Navegación">
          <NavLink to="/noticias" className="guest-home">
            <Icon name="home" size={22} /> Inicio
          </NavLink>
          <p>Explora {APP_NAME}</p>
          {EXPLORE.map((x) => (
            <NavLink key={x.to} to={x.to} className="guest-link">
              <span>
                <Icon name={x.icon} size={18} />
              </span>
              {x.label}
            </NavLink>
          ))}
        </nav>
        <div className="guest-promo">
          <Icon name="cap" size={52} />
          <strong>{APP_NAME}</strong>
          <small>
            Tu universidad
            <br />
            más cerca
          </small>
        </div>
      </aside>

      <div className="guest-body">
        <header className="guest-top">
          <Link to="/" className="guest-bell" aria-label="Alertas (requiere iniciar sesión)" title="Inicia sesión para ver tus alertas">
            <Icon name="bell" size={24} />
          </Link>
          <Link to="/mapa" className="guest-map">
            <Icon name="pin" size={18} /> Mapa
          </Link>
          <Link to="/" className="btn btn-primary">
            <Icon name="user" size={18} /> Iniciar sesión
          </Link>
        </header>
        <main key={pathname} className="guest-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
