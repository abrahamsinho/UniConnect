import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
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

function Gate() {
  const { user, loading } = useAuth()
  if (loading) return <div className="splash">Cargando…</div>
  if (!user) return <Login />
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
