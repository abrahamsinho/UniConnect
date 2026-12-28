// Marco para quien entra sin sesión: sólo noticias y mapa.
import { Link, Outlet } from 'react-router-dom'
import Logo from './Logo'
import { APP_NAME, INSTITUTION } from '../config'
import './Feed.css'

export default function GuestLayout() {
  return (
    <>
      <header className="guest-bar">
        <Link to="/noticias" className="brand">
          <Logo size={38} />
          <div>
            <strong>{APP_NAME}</strong>
            <small>{INSTITUTION}</small>
          </div>
        </Link>
        <Link to="/noticias" className="guest-news">Noticias</Link>
        <Link to="/mapa">Mapa</Link>
        <Link to="/" className="btn btn-primary btn-sm">
          Iniciar sesión
        </Link>
      </header>
      <main className="main guest-main">
        <Outlet />
      </main>
    </>
  )
}
