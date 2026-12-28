import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Icon from './Icon'
import Logo from './Logo'
import { useTable } from '../hooks/useTable'
import { useAuth } from '../context/AuthContext'
import { isDemo } from '../lib/api'
import { resetDemo } from '../lib/demoStore'
import { APP_NAME, UNIVERSITY_NAME, FACULTY } from '../config'
import { useAlertNotifications } from '../hooks/useAlertNotifications'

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

export default function Layout() {
  const { profile, isStaff, setDemoRole, signOut } = useAuth()
  useAlertNotifications()
  const { pathname } = useLocation()
  const index = NAV.findIndex((n) => n.to === pathname)
  const [slide, setSlide] = useState({ index, dir: 'next' })
  if (slide.index !== index) setSlide({ index, dir: index > slide.index ? 'next' : 'prev' })
  const { rows: alerts } = useTable('alerts')
  const pending = alerts.filter((a) => new Date(a.starts_at) > Date.now() - 6 * 3600000).length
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
          {NAV.map((n) => (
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
              <small>{isStaff ? 'Personal del campus' : 'Estudiante'}</small>
            </div>
          </div>
          {isDemo ? (
            <div className="demo-box">
              <span className="pill pill-amber">Modo demo</span>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={isStaff}
                  onChange={(e) => setDemoRole(e.target.checked ? 'staff' : 'student')}
                />
                <span>Ver como personal</span>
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
            <Icon name="cap" size={18} /> {FACULTY}
          </span>
          <Link to="/alertas" className="topbar-bell" aria-label="Alertas">
            <Icon name="bell" size={22} />
            {pending > 0 && <b className="badge">{pending}</b>}
          </Link>
          <div className="me">
            <span className="avatar">{profile?.full_name?.[0] ?? '?'}</span>
            <div>
              <strong>{profile?.full_name ?? 'Usuario'}</strong>
              <small>{profile?.career}</small>
            </div>
          </div>
          <button className="icon-btn only-mobile" onClick={signOut} aria-label="Cerrar sesión">
            <Icon name="logout" />
          </button>
        </div>
        <div key={pathname} className={`page page-${pathname.slice(1) || 'inicio'} slide-${slide.dir}`}>
          <Outlet />
        </div>
      </main>

      <nav className="bottom-nav" aria-label="Navegación principal">
        {NAV.map((n) => (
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
