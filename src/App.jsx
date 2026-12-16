import { useEffect } from 'react'
import { HashRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Compass, Home, MoveLeft } from 'lucide-react'
import { AppProvider } from './context/AppContext'
import { Brand } from './components/Brand'
import { Button, ToastContainer } from './components/ui'
import DemoTour from './components/DemoTour'
import CustomerLayout from './components/CustomerLayout'
import DriverLayout from './components/DriverLayout'
import AdminLayout from './components/AdminLayout'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import Notifications from './pages/Notifications'
import CustomerHome from './pages/customer/CustomerHome'
import CustomerTrip from './pages/customer/CustomerTrip'
import CustomerTrips from './pages/customer/CustomerTrips'
import CustomerPayments from './pages/customer/CustomerPayments'
import CustomerProfile from './pages/customer/CustomerProfile'
import CustomerVerification from './pages/customer/CustomerVerification'
import CustomerSupport from './pages/customer/CustomerSupport'
import DriverDashboard from './pages/driver/DriverDashboard'
import DriverTrips from './pages/driver/DriverTrips'
import DriverEarnings from './pages/driver/DriverEarnings'
import DriverProfile from './pages/driver/DriverProfile'
import DriverVerification from './pages/driver/DriverVerification'
import DriverSupport from './pages/driver/DriverSupport'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminCustomers from './pages/admin/AdminCustomers'
import AdminDrivers from './pages/admin/AdminDrivers'
import AdminVehicles from './pages/admin/AdminVehicles'
import AdminBookings from './pages/admin/AdminBookings'
import AdminTrips from './pages/admin/AdminTrips'
import AdminGps from './pages/admin/AdminGps'
import AdminPayments from './pages/admin/AdminPayments'
import AdminCollections from './pages/admin/AdminCollections'
import AdminSponsors from './pages/admin/AdminSponsors'
import AdminRecordings from './pages/admin/AdminRecordings'
import AdminVerification from './pages/admin/AdminVerification'
import AdminInsurance from './pages/admin/AdminInsurance'
import AdminPermits from './pages/admin/AdminPermits'
import AdminReports from './pages/admin/AdminReports'
import AdminProfessionals from './pages/admin/AdminProfessionals'
import AdminSupport from './pages/admin/AdminSupport'
import AdminTechSupport from './pages/admin/AdminTechSupport'
import AdminRoles from './pages/admin/AdminRoles'
import AdminSettings from './pages/admin/AdminSettings'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

function NotFound() {
  const navigate = useNavigate()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ink-50 px-6 text-center">
      <Brand size={40} />
      <span className="mt-8 grid h-14 w-14 place-items-center rounded-2xl bg-white text-brand-600 shadow-soft">
        <Compass className="h-6 w-6" />
      </span>
      <h1 className="mt-4 text-[24px] font-extrabold tracking-tight text-ink-950">Página no encontrada</h1>
      <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-ink-500">
        La ruta que buscas no existe en esta demo. Puedes volver al inicio o entrar directamente a cualquiera de las tres experiencias.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button icon={Home} onClick={() => navigate('/')}>Ir al inicio</Button>
        <Button variant="secondary" icon={MoveLeft} onClick={() => navigate(-1)}>Volver atrás</Button>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2 text-[11px] font-semibold text-brand-600">
        <button onClick={() => navigate('/cliente')} className="hover:underline">Experiencia cliente</button>
        <span className="text-ink-300">·</span>
        <button onClick={() => navigate('/conductor')} className="hover:underline">Experiencia conductor</button>
        <span className="text-ink-300">·</span>
        <button onClick={() => navigate('/admin')} className="hover:underline">Panel administrador</button>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/acceder" element={<Auth mode="login" />} />
          <Route path="/registro" element={<Auth mode="register" />} />
          <Route path="/cliente" element={<CustomerLayout />}>
            <Route index element={<CustomerHome />} />
            <Route path="viajes" element={<CustomerTrips />} />
            <Route path="viaje/:id" element={<CustomerTrip />} />
            <Route path="pagos" element={<CustomerPayments />} />
            <Route path="perfil" element={<CustomerProfile />} />
            <Route path="verificacion" element={<CustomerVerification />} />
            <Route path="soporte" element={<CustomerSupport />} />
            <Route path="notificaciones" element={<Notifications role="customer" />} />
          </Route>
          <Route path="/conductor" element={<DriverLayout />}>
            <Route index element={<DriverDashboard />} />
            <Route path="viajes" element={<DriverTrips />} />
            <Route path="ganancias" element={<DriverEarnings />} />
            <Route path="perfil" element={<DriverProfile />} />
            <Route path="verificacion" element={<DriverVerification />} />
            <Route path="soporte" element={<DriverSupport />} />
            <Route path="notificaciones" element={<Notifications role="driver" />} />
          </Route>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="clientes" element={<AdminCustomers />} />
            <Route path="conductores" element={<AdminDrivers />} />
            <Route path="vehiculos" element={<AdminVehicles />} />
            <Route path="reservas" element={<AdminBookings />} />
            <Route path="viajes" element={<AdminTrips />} />
            <Route path="gps" element={<AdminGps />} />
            <Route path="pagos" element={<AdminPayments />} />
            <Route path="cobros" element={<AdminCollections />} />
            <Route path="patrocinadores" element={<AdminSponsors />} />
            <Route path="grabaciones" element={<AdminRecordings />} />
            <Route path="verificacion" element={<AdminVerification />} />
            <Route path="seguros" element={<AdminInsurance />} />
            <Route path="permisos-legales" element={<AdminPermits />} />
            <Route path="reportes" element={<AdminReports />} />
            <Route path="profesionales" element={<AdminProfessionals />} />
            <Route path="soporte" element={<AdminSupport />} />
            <Route path="soporte-tecnico" element={<AdminTechSupport />} />
            <Route path="notificaciones" element={<Notifications role="admin" />} />
            <Route path="roles" element={<AdminRoles />} />
            <Route path="ajustes" element={<AdminSettings />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
        <DemoTour />
        <ToastContainer />
      </HashRouter>
    </AppProvider>
  )
}
