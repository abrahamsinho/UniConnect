import { createContext, useContext, useEffect, useState } from 'react'
import { supabase, isDemo, sessionStore, setRemember } from '../lib/api'
import { DEMO_USER_ID } from '../lib/seed'

const AuthCtx = createContext(null)
const DEMO_SESSION_KEY = 'uniconnect-demo-session'
const DEMO_USER = { id: DEMO_USER_ID, email: 'demo@uniconnect.edu' }

const readDemoRole = () => {
  try {
    return localStorage.getItem('uniconnect-demo-role') || 'student'
  } catch {
    return 'student'
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isDemo) {
      if (sessionStore.getItem(DEMO_SESSION_KEY)) setUser(DEMO_USER)
      setProfile({ id: DEMO_USER_ID, full_name: 'Estudiante Demo', career: 'Ingeniería de Software', role: readDemoRole() })
      setLoading(false)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (isDemo || !user) return
    supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
      .then(({ data }) => setProfile(data))
  }, [user])

  const startDemo = (remember) => {
    setRemember(remember)
    sessionStore.setItem(DEMO_SESSION_KEY, '1')
    setUser(DEMO_USER)
  }

  const value = {
    user,
    profile,
    loading,
    isStaff: profile?.role === 'staff' || profile?.role === 'admin',
    // En modo demo no hay cuentas reales: cualquier correo y contraseña válidos entran.
    async signIn(email, password, remember) {
      if (isDemo) return startDemo(remember)
      setRemember(remember)
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
    },
    async signUp(email, password, full_name, career) {
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name, career } } })
      if (error) throw error
    },
    signInGuest() {
      if (isDemo) startDemo(false)
    },
    async signOut() {
      if (!isDemo) return supabase.auth.signOut()
      sessionStore.removeItem(DEMO_SESSION_KEY)
      setUser(null)
    },
    // Sólo en modo demo: cambiar entre vista de estudiante y de personal (cafetería, biblioteca, mantenimiento)
    setDemoRole(role) {
      try {
        localStorage.setItem('uniconnect-demo-role', role)
      } catch {
        /* sin almacenamiento */
      }
      setProfile((p) => ({ ...p, role }))
    },
  }
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
