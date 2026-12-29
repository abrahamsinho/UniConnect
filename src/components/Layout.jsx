import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Icon from './Icon'
import Logo from './Logo'
import { useTable } from '../hooks/useTable'
import { useAuth } from '../context/AuthContext'
import { isDemo } from '../lib/api'
import { resetDemo } from '../lib/demoStore'
import { APP_NAME, UNIVERSITY_NAME, FACULTY } from '../config'
import { TIPOS, NIVELES, SEDES, isAdmin as isAdminProfile } from '../lib/roles'
import { DEMO_ACCOUNTS } from '../lib/seed'
import { useNotifications } from '../hooks/useNotifications'
import AvisoNotificaciones from './AvisoNotificaciones'

export const NAV = [
  { to: '/', label: 'Inicio', icon: 'home' },
  { to: '/horario', label: 'Horario', icon: 'calendar' },
  { to: '/turnos', label: 'Turnos', icon: 'ticket' },
  { to: '/grupos', label: 'Grupos', icon: 'users' },
  { to: '/mapa', label: 'Mapa', icon: 'map' },
  { to: '/asistente', label: 'Asistente', icon: 'sparkles' },
  { to: '/alertas', label: 'Alertas', icon: 'bell' },
  { to: '/reportes', label: 'Reportes', icon: 'wrench' },
  { to: '/estadisticas', label: 'Estadísticas', icon: 'chart' },
]

const PROFILE_LINK = { to: '/perfil', label: 'Mi perfil', icon: 'user' }
const USERS_LINK = { to: '/usuarios', label: 'Usuarios', icon: 'users' }
const roleLabel = (p) => (isAdminProfile(p) ? NIVELES[p.nivel] : TIPOS[p?.tipo]?.label)

// Alertas que este usuario ya abrió (se recuerdan en el navegador)
const readSeen = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? []
  } catch {
    return []
  }
}

export default function Layout() {
  const { user, profile, isAdmin, switchDemo, signOut } = useAuth()
  const nav = isAdmin ? [...NAV, USERS_LINK, PROFILE_LINK] : [...NAV, PROFILE_LINK]
  useNotifications(profile)
  const { pathname } = useLocation()
  const index = nav.findIndex((n) => n.to === pathname)
  const [slide, setSlide] = useState({ index, dir: 'next' })
  if (slide.index !== index) setSlide({ index, dir: index > slide.index ? 'next' : 'prev' })
  const { rows: alerts } = useTable('alerts')

  // El número rojo cuenta sólo las alertas que aún no se han abierto
  const seenKey = `uniconnect-alerts-seen-${user.id}`
  const [seen, setSeen] = useState(() => readSeen(seenKey))
  const unseen = alerts.filter((a) => new Date(a.starts_at) > Date.now() - 6 * 3600000 && !seen.includes(a.id))
  if (pathname === '/alertas' && unseen.length > 0) setSeen([...seen, ...unseen.map((a) => a.id)])
  const pending = unseen.length
  useEffect(() => {
    try {
      localStorage.setItem(seenKey, JSON.stringify(seen))
    } catch {
      /* sin almacenamiento: se recuerda sólo mientras la app esté abierta */
    }
  }, [seenKey, seen])

  const badge = (to) => to === '/alertas' && pending > 0 && <b className="badge">{pending}</b>

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <Logo size={38} />
          <div>
            <strong>{APP_NAME}</strong>
            <small>{UNIVERSITY_NAME}</small>
          </div>
        </div>
        <nav className="nav">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className="nav-link">
              <Icon name={n.icon} />
              <span>{n.label}</span>
              {badge(n.to)}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="me">
            <span className="avatar">{profile?.full_name?.[0] ?? '?'}</span>
            <div>
              <strong>{profile?.full_name ?? 'Usuario'}</strong>
              <small>{roleLabel(profile)}</small>
            </div>
          </div>
          {isDemo ? (
            <div className="demo-box">
              <span className="pill pill-amber">Modo demo</span>
              <label className="demo-role">
                Probar como
                <select value={user.id} onChange={(e) => switchDemo(e.target.value)}>
                  {!DEMO_ACCOUNTS.some((a) => a.id === user.id) && <option value={user.id}>Mi cuenta</option>}
                  {DEMO_ACCOUNTS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>
              <button className="btn-link" onClick={() => confirm('¿Restaurar los datos de ejemplo?') && resetDemo()}>
                Restaurar datos
              </button>
            </div>
          ) : null}
          <button className="btn btn-ghost btn-sm" onClick={signOut}>
            <Icon name="logout" size={16} /> Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          <span className="faculty">
            {FACULTY && (
              <>
                <Icon name="cap" size={18} /> {FACULTY}
              </>
            )}
          </span>
          <Link to="/alertas" className="topbar-bell" aria-label="Alertas">
            <Icon name="bell" size={22} />
            {pending > 0 && <b className="badge">{pending}</b>}
          </Link>
          <Link to="/perfil" className="me me-link" aria-label="Mi perfil">
            <span className="avatar">{profile?.full_name?.[0] ?? '?'}</span>
            <div>
              <strong>{profile?.full_name ?? 'Usuario'}</strong>
              <small>{SEDES[profile?.sede_id]}</small>
            </div>
          </Link>
          <button className="icon-btn only-mobile" onClick={signOut} aria-label="Cerrar sesión">
            <Icon name="logout" />
          </button>
        </div>
        <AvisoNotificaciones />
        <div key={pathname} className={`page page-${pathname.slice(1) || 'inicio'} slide-${slide.dir}`}>
          <Outlet />
        </div>
      </main>

      <nav className="bottom-nav" aria-label="Navegación principal">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className="bottom-link">
            <Icon name={n.icon} size={22} />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  )
}