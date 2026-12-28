import { createContext, useContext, useEffect, useState } from 'react'
import { supabase, isDemo, api, sessionStore, setRemember } from '../lib/api'
import { TIPOS, canManageServices, isAdmin } from '../lib/roles'
import { setDemoUser } from '../lib/demoStore'

const AuthCtx = createContext(null)
const DEMO_SESSION_KEY = 'uniconnect-demo-session' // guarda el id del perfil que entró

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isDemo) {
      const id = sessionStore.getItem(DEMO_SESSION_KEY)
      api.list('profiles').then((all) => {
        const p = all.find((x) => x.id === id)
        if (p) {
          setDemoUser(p.id)
          setUser({ id: p.id, email: p.email })
          setProfile(p)
        }
        setLoading(false)
      })
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      if (!data.session) setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null))
    return () => sub.subscription.unsubscribe()
  }, [])

  // El perfil se vuelve a leer cuando cambia (p. ej. cuando un admin aprueba la cuenta)
  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    const load = () =>
      api.list('profiles', { eq: { id: userId } }).then(([p]) => {
        setProfile(p ?? null)
        setLoading(false)
      })
    load()
    return api.subscribe('profiles', load)
  }, [userId])

  const startDemo = (p, remember) => {
    setRemember(remember)
    sessionStore.setItem(DEMO_SESSION_KEY, p.id)
    setDemoUser(p.id)
    setUser({ id: p.id, email: p.email })
    setProfile(p)
  }

  const value = {
    user,
    profile: profile?.id === user?.id ? profile : null,
    loading,
    isStaff: canManageServices(profile),
    isAdmin: isAdmin(profile),
    // En modo demo no se guardan contraseñas: se busca la cuenta sólo por el correo.
    async signIn(email, password, remember) {
      if (isDemo) {
        const p = (await api.list('profiles')).find((x) => x.email === email.trim().toLowerCase())
        if (!p) throw new Error('No hay una cuenta con ese correo. Regístrate primero.')
        return startDemo(p, remember)
      }
      setRemember(remember)
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
    },
    /** form = { email, password, full_name, tipo, sede_id, datos } */
    async signUp({ email, password, full_name, tipo, sede_id, datos }) {
      const career = datos.programa ?? datos.departamento ?? datos.dependencia ?? datos.entidad ?? ''
      if (isDemo) {
        const mail = email.trim().toLowerCase()
        if ((await api.list('profiles')).some((x) => x.email === mail)) throw new Error('Ese correo ya está registrado')
        await api.insert('profiles', {
          email: mail, full_name, career, tipo, sede_id, datos,
          nivel: 'usuario',
          estado: TIPOS[tipo].needsApproval ? 'pendiente' : 'activo',
        })
        return
      }
      // El nivel y el estado NO se envían: los decide la base de datos.
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name, career, tipo, sede_id, datos } },
      })
      if (error) throw error
    },
    async signOut() {
      if (!isDemo) return supabase.auth.signOut()
      sessionStore.removeItem(DEMO_SESSION_KEY)
      setUser(null)
    },
    // Sólo en modo demo: probar la app con otra cuenta de ejemplo
    async switchDemo(id) {
      const p = (await api.list('profiles')).find((x) => x.id === id)
      if (p) startDemo(p, false)
    },
  }
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
