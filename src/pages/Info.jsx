// Páginas públicas de consulta: Conoce la U, Guía de servicios y Preguntas frecuentes.
import { Link, Navigate, useParams } from 'react-router-dom'
import { PageHeader } from '../components/Layout'
import Icon from '../components/Icon'
import { SEDE_INFO, TIPOS } from '../lib/roles'
import { PERFILES } from '../lib/sedes'
import { APP_NAME, INSTITUTION } from '../config'

const Cover = ({ id, children }) => {
  const { foto } = PERFILES[id] ?? {}
  return (
    <div className="sede-cover" style={foto && { backgroundImage: `url(${foto})` }}>
      {!foto && <Icon name="bank" size={44} />}
      {children}
    </div>
  )
}

export function Conoce() {
  const groups = [...new Set(Object.values(SEDE_INFO).map((s) => s.grupo))]

  return (
    <>
      <PageHeader title="Conoce la U" subtitle={`Descubre las sedes de la ${INSTITUTION} y encuentra la tuya`} />
      {groups.map((g) => (
        <section key={g}>
          <h2 className="guest-group">{g}</h2>
          <div className="guest-grid">
            {Object.entries(SEDE_INFO)
              .filter(([, s]) => s.grupo === g)
              .map(([id, s]) => (
                <Link key={id} to={`/conoce/${id}`} className="card sede-card">
                  <Cover id={id} />
                  <h3>{s.label}</h3>
                  <p className="muted">{PERFILES[id]?.lema}</p>
                  <span className="sede-more">
                    Ver perfil <Icon name="right" size={16} />
                  </span>
                </Link>
              ))}
          </div>
        </section>
      ))}
    </>
  )
}

export function Sede() {
  const { id } = useParams()
  const sede = SEDE_INFO[id]
  const perfil = PERFILES[id]
  if (!sede || !perfil) return <Navigate to="/conoce" replace />

  const blocks = [
    ...Object.entries(sede.facultades ?? {}).map(([f, programas]) => ({ title: `Facultad de ${f}`, items: programas })),
    ...(perfil.nuevos ? [{ title: 'Cupos presenciales anunciados en 2026', items: perfil.nuevos }] : []),
    ...(sede.distancia ? [{ title: 'Programas a distancia', items: sede.distancia }] : []),
  ]

  return (
    <div className="sede">
      <Link to="/conoce" className="sede-back">
        <Icon name="left" size={16} /> Todas las sedes
      </Link>
      <Cover id={id}>
        <div>
          <small>{sede.grupo}</small>
          <h1>{sede.label}</h1>
          <p>{perfil.lema}</p>
        </div>
      </Cover>
      <section className="card sede-about">
        <h2>Sobre esta sede</h2>
        {perfil.descripcion.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </section>
      {blocks.length > 0 && (
        <>
          <h2 className="guest-group">Qué puedes estudiar</h2>
          <div className="guest-grid">
            {blocks.map((b) => (
              <article key={b.title} className="card">
                <h3>{b.title}</h3>
                <ul>
                  {b.items.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </>
      )}
      <section className="card sede-cta">
        <div>
          <h2>¿Quieres estudiar aquí?</h2>
          <p className="muted">Consulta fechas, requisitos y oferta vigente en el sitio oficial.</p>
        </div>
        <a className="btn btn-primary" href="https://unicartagena.edu.co/estudia-con-nosotros" target="_blank" rel="noreferrer">
          Cómo inscribirme
        </a>
      </section>
    </div>
  )
}

const SERVICES = [
  { icon: 'bell', name: 'Noticias', text: 'Publicaciones de las sedes.', open: true },
  { icon: 'map', name: 'Mapa virtual', text: 'Ubica los lugares del campus.', open: true },
  { icon: 'calendar', name: 'Horario', text: 'Tus clases y fechas importantes.' },
  { icon: 'ticket', name: 'Turnos', text: 'Pide turno sin hacer fila.' },
  { icon: 'users', name: 'Grupos de estudio', text: 'Crea un grupo o únete a uno.' },
  { icon: 'sparkles', name: 'Asistente', text: 'Pregunta por tu horario, filas y eventos.' },
  { icon: 'wrench', name: 'Reportes', text: 'Reporta daños y sigue su arreglo.' },
]

export function Guia() {
  return (
    <>
      <PageHeader title="Guía de servicios" subtitle={`Lo que puedes hacer en ${APP_NAME}`} />
      <div className="guest-grid">
        {SERVICES.map((s) => (
          <article key={s.name} className="card">
            <Icon name={s.icon} size={26} />
            <h3>{s.name}</h3>
            <p className="muted">{s.text}</p>
            <span className={`pill ${s.open ? 'pill-blue' : 'pill-amber'}`}>{s.open ? 'Sin cuenta' : 'Requiere iniciar sesión'}</span>
          </article>
        ))}
      </div>
    </>
  )
}

export function Preguntas() {
  const approval = Object.values(TIPOS)
    .filter((t) => t.needsApproval)
    .map((t) => t.label)

  const faqs = [
    ['¿Necesito una cuenta para ver las noticias?', 'No. Las noticias y el mapa se pueden consultar sin iniciar sesión.'],
    ['¿Cómo creo mi cuenta?', 'Entra a "Iniciar sesión", toca "Regístrate" y completa los pasos.'],
    ...(approval.length
      ? [['¿Mi cuenta queda activa de inmediato?', `Depende del tipo de usuario. Estas cuentas las debe aprobar un administrador de la sede: ${approval.join(', ')}.`]]
      : []),
    ['¿Olvidé mi contraseña, qué hago?', 'Comunícate con tu facultad para restablecerla.'],
    ['¿Qué gano al iniciar sesión?', 'Puedes comentar y reaccionar, ver tu horario, pedir turnos, entrar a grupos y recibir alertas.'],
  ]

  return (
    <>
      <PageHeader title="Preguntas frecuentes" />
      <div className="guest-faqs">
        {faqs.map(([q, a]) => (
          <details key={q} className="card">
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
      <p className="muted">
        ¿Ya tienes cuenta? <Link to="/">Inicia sesión</Link>.
      </p>
    </>
  )
}