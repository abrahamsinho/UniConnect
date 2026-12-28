import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { ErrorNote } from '../components/ui'
import Icon from '../components/Icon'
import Logo from '../components/Logo'
import { isDemo } from '../lib/api'
import { APP_NAME, UNIVERSITY_NAME, INSTITUTION, FACULTY } from '../config'
import campus from '../assets/campus.jpg'
import escudo from '../assets/escudo.png'
import './Login.css'

const FEATURES = [
  { icon: 'calendar', text: 'Gestiona tus clases y horarios' },
  { icon: 'bell', text: 'Recibe alertas importantes' },
  { icon: 'pin', text: 'Encuentra todo en el campus' },
]

export default function Login() {
  const { signIn, signUp, signInGuest } = useAuth()
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ email: '', password: '', full_name: '', career: '' })
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [info, setInfo] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const signup = mode === 'signup'

  const notify = (message) => {
    setError(null)
    setInfo(message)
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      if (!signup) await signIn(f.email, f.password, remember)
      else {
        await signUp(f.email, f.password, f.full_name, f.career)
        setInfo('Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.')
        setMode('login')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="lg">
      <section className="lg-hero">
        <div className="lg-brand">
          <Logo size={96} />
          <div>
            <strong>{APP_NAME}</strong>
            <span>{UNIVERSITY_NAME}</span>
          </div>
        </div>
        <h1>
          Conecta, estudia
          <br />y <em>avanza</em>
        </h1>
        <p className="lg-tagline">Tu plataforma universitaria en un solo lugar</p>
        <ul className="lg-features">
          {FEATURES.map((x) => (
            <li key={x.icon}>
              <span>
                <Icon name={x.icon} size={24} />
              </span>
              {x.text}
            </li>
          ))}
        </ul>
        <img className="lg-photo" src={campus} alt="" />
        <div className="lg-wave">
          <img src={escudo} alt="" />
          <div>
            <strong>{INSTITUTION}</strong>
            <small>{FACULTY}</small>
          </div>
        </div>
      </section>

      <main className="lg-side">
        <form className="lg-card" onSubmit={submit}>
          <Icon name="cap" size={96} className="lg-cap" />
          <h2>{signup ? 'Crea tu cuenta' : `¡Bienvenido a ${APP_NAME}!`}</h2>
          <p className="lg-sub">{signup ? 'Regístrate para continuar' : 'Inicia sesión para continuar'}</p>

          {signup && (
            <>
              <label className="lg-input">
                <Icon name="users" size={24} />
                <input required value={f.full_name} onChange={set('full_name')} placeholder="Nombre completo" aria-label="Nombre completo" />
              </label>
              <label className="lg-input">
                <Icon name="cap" size={24} />
                <input value={f.career} onChange={set('career')} placeholder="Carrera" aria-label="Carrera" />
              </label>
            </>
          )}
          <label className="lg-input">
            <Icon name="user" size={24} />
            <input
              required
              type="email"
              value={f.email}
              onChange={set('email')}
              placeholder="Correo institucional"
              aria-label="Correo institucional"
              autoComplete="email"
            />
          </label>
          <div className="lg-input">
            <Icon name="lock" size={24} />
            <input
              required
              type={showPassword ? 'text' : 'password'}
              minLength={6}
              value={f.password}
              onChange={set('password')}
              placeholder="Contraseña"
              aria-label="Contraseña"
              autoComplete={signup ? 'new-password' : 'current-password'}
            />
            <button
              type="button"
              className="lg-eye"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              <Icon name={showPassword ? 'eye' : 'eyeOff'} size={24} />
            </button>
          </div>

          {!signup && (
            <div className="lg-options">
              <label>
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Recordarme
              </label>
              <button
                type="button"
                className="lg-link"
                onClick={() => notify('Para restablecer tu contraseña, comunícate con tu facultad.')}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
          )}

          <ErrorNote error={error} />
          {info && <div className="info-note">{info}</div>}

          <button className="lg-submit" disabled={busy}>
            <Icon name="login" size={26} /> {signup ? 'Registrarme' : 'Iniciar sesión'}
          </button>

          {/* El acceso de invitado sólo existe en modo demo: con Supabase todo requiere una cuenta. */}
          {isDemo && (
            <>
              <div className="lg-divider">o continúa con</div>
              <button type="button" className="lg-guest" onClick={signInGuest}>
                <Icon name="users" size={22} /> Ingresar como invitado
              </button>
            </>
          )}

          <p className="lg-foot">
            {signup ? '¿Ya tienes cuenta?' : '¿No tienes cuenta?'}{' '}
            <button
              type="button"
              className="lg-link underline"
              onClick={() => {
                if (isDemo) return notify('Solicita tu cuenta en la secretaría de tu facultad.')
                setInfo(null)
                setError(null)
                setMode(signup ? 'login' : 'signup')
              }}
            >
              {signup ? 'Inicia sesión' : isDemo ? 'Contacta con tu facultad' : 'Regístrate'}
            </button>
          </p>
        </form>
      </main>
    </div>
  )
}
