import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ErrorNote } from '../components/ui'
import Icon from '../components/Icon'
import Logo from '../components/Logo'
import RegisterFields, { STEPS, stepTitle } from '../components/RegisterFields'
import { TIPOS } from '../lib/roles'
import { isDemo } from '../lib/api'
import { APP_NAME, UNIVERSITY_NAME, INSTITUTION, FACULTY } from '../config'
import claustro from '../assets/claustro.jpg'
import escudo from '../assets/escudo.png'
import './Login.css'

const FEATURES = [
  { icon: 'calendar', text: 'Gestiona tus clases y horarios' },
  { icon: 'bell', text: 'Recibe alertas importantes' },
  { icon: 'pin', text: 'Encuentra todo en el campus' },
]

export default function Login() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ email: '', password: '', full_name: '', sede_id: '', tipo: '', datos: {} })
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState('next')
  const [consent, setConsent] = useState(false)
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [info, setInfo] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const signup = mode === 'signup'
  const lastStep = STEPS.length - 1
  const account = !signup || step === lastStep // ¿se muestran correo y contraseña?

  const go = (to) => {
    setDir(to > step ? 'next' : 'prev')
    setStep(to)
    setError(null)
  }

  const notify = (message) => {
    setError(null)
    setInfo(message)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (signup && step < lastStep) return go(step + 1) // el navegador ya validó los campos del paso
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      if (!signup) await signIn(f.email, f.password, remember)
      else {
        await signUp(f)
        const approval = TIPOS[f.tipo].needsApproval ? ' Un administrador de tu sede debe aprobarla.' : ''
        setInfo(`Cuenta creada.${isDemo ? '' : ' Revisa tu correo para confirmarla.'}${approval}`)
        setMode('login')
        setStep(0)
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
        <img className="lg-photo" src={claustro} alt="" />
        <div className="lg-wave">
          <img src={escudo} alt="" />
          <div>
            <strong>{INSTITUTION}</strong>
            <small>{FACULTY}</small>
          </div>
        </div>
      </section>

      <main className="lg-side">
        <form key={mode} className={`lg-card ${signup ? 'signup' : ''}`} onSubmit={submit}>
          <Icon name="cap" size={96} className="lg-cap" />
          <h2>{signup ? 'Crea tu cuenta' : `¡Bienvenido a ${APP_NAME}!`}</h2>
          <p className="lg-sub">{signup ? `Paso ${step + 1} de ${STEPS.length} · ${stepTitle(step, f.tipo)}` : 'Inicia sesión para continuar'}</p>
          {signup && (
            <div className="lg-progress" aria-hidden="true">
              {STEPS.map((s, i) => (
                <i key={s} className={i <= step ? 'on' : ''} />
              ))}
            </div>
          )}

          {/* Cada paso entra deslizándose, como el resto de la app */}
          <div key={signup ? step : 'login'} className={`lg-step ${signup ? `step-${dir}` : ''}`}>
            {signup && !account && <RegisterFields step={step} form={f} setForm={setF} />}

            {account && (
              <>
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
              </>
            )}

            {signup && account && (
              <label className="lg-consent">
                <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                Autorizo el tratamiento de mis datos personales para usar UniConnect.
              </label>
            )}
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

          <div className="lg-actions">
            {signup && step > 0 && (
              <button type="button" className="lg-guest lg-back" onClick={() => go(step - 1)}>
                <Icon name="left" size={20} /> Atrás
              </button>
            )}
            <button className="lg-submit" disabled={busy}>
              {account && <Icon name="login" size={26} />}
              {!signup ? 'Iniciar sesión' : account ? 'Registrarme' : 'Continuar'}
            </button>
          </div>

          {!signup && (
            <>
              <div className="lg-divider">o</div>
              <Link to="/noticias" className="lg-guest">
                <Icon name="users" size={22} /> Ingresar como invitado
              </Link>
            </>
          )}

          <p className="lg-foot">
            {signup ? '¿Ya tienes cuenta?' : '¿No tienes cuenta?'}{' '}
            <button
              type="button"
              className="lg-link underline"
              onClick={() => {
                setInfo(null)
                setError(null)
                setStep(0)
                setMode(signup ? 'login' : 'signup')
              }}
            >
              {signup ? 'Inicia sesión' : 'Regístrate'}
            </button>
          </p>
        </form>
      </main>
    </div>
  )
}
