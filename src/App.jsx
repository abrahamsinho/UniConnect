import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import GuestLayout from './components/GuestLayout'
import Comunidad from './pages/Comunidad'
import { Conoce, Sede, Guia, Preguntas } from './pages/Info'
import Inicio from './pages/Inicio'
import Horario from './pages/Horario'
import Turnos from './pages/Turnos'
import Grupos from './pages/Grupos'
import Mapa from './pages/Mapa'
import Asistente from './pages/Asistente'
import Alertas from './pages/Alertas'
import Reportes from './pages/Reportes'
import Estadisticas from './pages/Estadisticas'
import Login from './pages/Login'
import Usuarios from './pages/Usuarios'
import Pendiente from './pages/Pendiente'
import Perfil from './pages/Perfil'

function Gate() {
  const { user, profile, isAdmin, loading } = useAuth()
  if (loading) return <div className="splash">Cargando…</div>
  if (!user)
    return (
      <Routes>
        <Route index element={<Login />} />
        <Route element={<GuestLayout />}>
          <Route path="noticias" element={<Comunidad />} />
          <Route path="mapa" element={<Mapa />} />
          <Route path="conoce" element={<Conoce />} />
          <Route path="conoce/:id" element={<Sede />} />
          <Route path="guia" element={<Guia />} />
          <Route path="preguntas" element={<Preguntas />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  if (!profile) return <div className="splash">Cargando…</div>
  if (profile.estado !== 'activo') return <Pendiente />
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="horario" element={<Horario />} />
        <Route path="turnos" element={<Turnos />} />
        <Route path="grupos" element={<Grupos />} />
        <Route path="mapa" element={<Mapa />} />
        <Route path="asistente" element={<Asistente />} />
        <Route path="alertas" element={<Alertas />} />
        <Route path="reportes" element={<Reportes />} />
        <Route path="estadisticas" element={<Estadisticas />} />
        <Route path="perfil" element={<Perfil />} />
        {isAdmin && <Route path="usuarios" element={<Usuarios />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Gate />
      </BrowserRouter>
    </AuthProvider>
  )
}