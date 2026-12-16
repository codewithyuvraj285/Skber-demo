import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  Camera,
  Car,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Globe2,
  Layers3,
  MapPinned,
  Menu,
  Quote,
  Route,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Brand, LogoMark } from '../components/Brand'
import MapView from '../components/MapView'
import { Button } from '../components/ui'
import { LanguageSwitch } from '../components/Navigation'
import { PLACES } from '../lib/places'
import { buildRoute } from '../lib/utils'

const HERO_CENTER = [40.4185, -3.6935]
const HERO_FROM = PLACES.find((p) => p.id === 'sol')
const HERO_TO = PLACES.find((p) => p.id === 'retiro')

const CAPABILITIES = [
  { icon: MapPinned, title: 'GPS simulado en tiempo real', text: 'Seguimiento del conductor sobre OpenStreetMap, ruta, progreso y estados de vehículo en un mapa interactivo.' },
  { icon: ShieldCheck, title: 'Confianza y verificación', text: 'Flujos de verificación facial y documental con aprobación manual desde administración. Todo simulado.' },
  { icon: Wallet, title: 'Pagos y comisiones', text: 'Tarifas, pagos con tarjeta, efectivo o monedero, comisión de plataforma, liquidaciones y reembolsos.' },
  { icon: Camera, title: 'Grabación de viaje', text: 'Módulo de grabaciones con cámara de demostración, historial, acceso seguro e informes de incidencia.' },
  { icon: BarChart3, title: 'Analítica de negocio', text: 'Ingresos, reservas, utilización de flota y rendimiento de conductores en informes interactivos.' },
  { icon: Layers3, title: 'Operación completa', text: 'Clientes, conductores, vehículos, seguros, permisos, patrocinadores, soporte y directorio profesional.' },
]

const ROLES = [
  {
    id: 'customer', tag: 'Para pasajeros', title: 'Experiencia de cliente', icon: UserRound, color: 'from-brand-600 to-sky-400',
    route: '/cliente',
    features: ['Reserva en 3 pasos con tarifas estimadas', 'Seguimiento del conductor y chat', 'Pagos, historial y valoraciones', 'Verificación y soporte integrados'],
  },
  {
    id: 'driver', tag: 'Para conductores', title: 'App del conductor', icon: Car, color: 'from-emerald-600 to-teal-400',
    route: '/conductor',
    features: ['Conexión online/offline y solicitudes', 'Navegación y GPS simulado', 'Documentación y verificación', 'Ganancias y liquidaciones'],
  },
  {
    id: 'admin', tag: 'Para operaciones', title: 'Panel administrativo', icon: ShieldCheck, color: 'from-violet-700 to-indigo-500',
    route: '/admin',
    features: ['20 módulos operativos y financieros', 'Mapa de flota en vivo', 'Verificación y cumplimiento', 'Informes, roles y configuración'],
  },
]

const route = buildRoute(HERO_FROM, HERO_TO)
const markers = [
  { id: 'a', type: 'pickup', position: [HERO_FROM.lat, HERO_FROM.lng], label: 'Recogida', popup: '<b>Recogida</b><br/>Puerta del Sol' },
  { id: 'b', type: 'destination', position: [HERO_TO.lat, HERO_TO.lng], label: 'Destino', popup: '<b>Destino</b><br/>Parque del Retiro' },
  { id: 'd', type: 'driver', position: [40.4145, -3.6962], label: 'Conductor', popup: '<b>Carlos M.</b><br/>Toyota Prius · 4821 KZT' },
]

export default function Landing() {
  const navigate = useNavigate()
  const { settings } = useApp()
  const [mobile, setMobile] = useState(false)
  const year = new Date().getFullYear()

  const goDemo = () => {
    navigate('/acceder')
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-navy-950 px-4 py-2 text-center text-[10.5px] font-medium text-white/70">
        <span className="mr-2 inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300">Demo</span>
        Prototipo interactivo con datos simulados · Sin registro obligatorio · Todo se guarda en tu navegador
      </div>

      <header className="sticky top-0 z-50 border-b border-ink-100 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="MOVEGO inicio"><Brand size={34} /></Link>
          <nav className="ml-4 hidden items-center gap-1 lg:flex">
            {[
              { label: 'Producto', href: '#producto' },
              { label: 'Interfaces', href: '#interfaces' },
              { label: 'Confianza', href: '#confianza' },
              { label: 'Tecnología', href: '#tecnologia' },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="rounded-lg px-3 py-2 text-[12.5px] font-medium text-ink-500 transition hover:bg-ink-50 hover:text-ink-900"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden sm:block"><LanguageSwitch /></div>
            <Link to="/acceder" className="btn-ghost hidden !px-3 !py-2 text-[12px] sm:inline-flex">
              Iniciar sesión
            </Link>
            <Button size="sm" className="!rounded-xl" iconRight={ArrowRight} onClick={goDemo}>
              Abrir demo
            </Button>
            <button className="icon-btn lg:hidden" onClick={() => setMobile(true)} aria-label="Menú">
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {mobile && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setMobile(false)} />
          <div className="absolute right-0 top-0 h-full w-[min(86vw,340px)] animate-slide-in-right bg-white p-5 shadow-lift">
            <div className="flex items-center justify-between">
              <Brand size={30} />
              <button className="icon-btn" onClick={() => setMobile(false)} aria-label="Cerrar"><X className="h-5 w-5" /></button>
            </div>
            <nav className="mt-6 space-y-1">
              {['Producto', 'Interfaces', 'Confianza', 'Tecnología'].map((label) => (
                <a
                  key={label}
                  href={`#${label.toLowerCase()}`}
                  onClick={() => setMobile(false)}
                  className="flex items-center justify-between rounded-xl px-3 py-3 text-[14px] font-semibold text-ink-700 hover:bg-ink-50"
                >
                  {label} <ChevronRight className="h-4 w-4 text-ink-300" />
                </a>
              ))}
            </nav>
            <div className="mt-6 space-y-2 border-t border-ink-100 pt-5">
              <Button className="w-full" onClick={goDemo} iconRight={ArrowRight}>Abrir demo interactiva</Button>
              <Button variant="secondary" className="w-full" onClick={() => navigate('/acceder')}>Iniciar sesión</Button>
            </div>
            <p className="mt-6 text-[11px] leading-relaxed text-ink-400">
              Demostración sin backend. Los datos de viajes, pagos y usuarios son ficticios.
            </p>
          </div>
        </div>
      )}

      {/* Hero */}
      <section className="relative overflow-hidden bg-white pb-16 pt-12 sm:pb-24 sm:pt-20">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(37,99,235,0.10),transparent_55%)]" />
        <div className="absolute left-1/2 top-0 -z-10 h-[420px] w-[900px] -translate-x-1/3 rounded-full bg-gradient-to-br from-blue-50 via-white to-transparent blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:px-8">
          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50/70 py-1.5 pl-1.5 pr-3">
              <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">Nuevo</span>
              <span className="text-[11.5px] font-semibold text-brand-800">Plataforma integral de movilidad urbana</span>
              <Sparkles className="h-3 w-3 text-brand-500" />
            </div>
            <h1 className="mt-5 max-w-[620px] text-[40px] font-extrabold leading-[1.04] tracking-[-0.045em] text-navy-950 sm:text-[56px]">
              La movilidad de tu ciudad,{' '}
              <span className="bg-gradient-to-r from-brand-600 via-blue-500 to-sky-400 bg-clip-text text-transparent">en una sola plataforma.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-500 sm:text-[16px]">
              Clientes, conductores y operaciones conectados en un producto premium.
              Reservas, GPS simulado, pagos, verificación y analítica listos para explorar.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button size="lg" className="!rounded-2xl shadow-glow" iconRight={ArrowRight} onClick={goDemo}>
                Explorar la demo
              </Button>
              <Button
                size="lg"
                variant="secondary"
                className="!rounded-2xl"
                icon={Route}
                onClick={() => navigate('/cliente')}
              >
                Probar como cliente
              </Button>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-medium text-ink-500">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Sin registro obligatorio</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Sin backend</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Lista para GitHub Pages</span>
            </div>
            <div className="mt-8 flex items-center gap-4 border-t border-ink-100 pt-5">
              <div className="flex -space-x-2">
                {['Lucía Fernández', 'Carlos Mendoza', 'Marta Ruiz', 'Javier Ortega'].map((name) => (
                  <span key={name} className="relative">
                    <BrandAvatar name={name} />
                  </span>
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((i) => <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />)}
                  <span className="ml-1 text-[11.5px] font-bold text-ink-800">4,9 / 5</span>
                </div>
                <p className="text-[10.5px] text-ink-400">Valoración media de la flota simulada</p>
              </div>
            </div>
          </div>

          {/* Hero product composition */}
          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="absolute -inset-4 -z-10 rounded-[36px] bg-gradient-to-br from-brand-100 via-sky-50 to-transparent blur-2xl" />
            <div className="overflow-hidden rounded-[28px] border border-ink-200/80 bg-white p-2.5 shadow-[0_30px_80px_-24px_rgba(15,22,36,0.35)]">
              <div className="relative overflow-hidden rounded-[20px]">
                <MapView
                  center={HERO_CENTER}
                  zoom={14}
                  routes={[{ coords: route, color: '#2563eb', weight: 5 }]}
                  markers={markers}
                  className="h-[390px] sm:h-[430px]"
                  interactive={false}
                />
                <div className="pointer-events-none absolute left-3 right-3 top-3 flex items-center justify-between">
                  <div className="rounded-full border border-white/70 bg-white/95 px-3 py-1.5 text-[10px] font-bold text-ink-700 shadow-sm backdrop-blur">
                    <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Madrid · en directo (demo)
                  </div>
                  <div className="rounded-full bg-navy-950/90 px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur">
                    GPS simulado
                  </div>
                </div>
                <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/60 bg-white/95 p-3.5 shadow-lg backdrop-blur-md">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-navy-950 text-white"><Car className="h-4 w-4" /></span>
                      <div>
                        <p className="text-[11.5px] font-bold text-ink-900">Carlos M. · MOVEGO Comfort</p>
                        <p className="text-[10px] text-ink-400">Toyota Prius · 4821 KZT · 4,92 ★</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Llegada</p>
                      <p className="text-[15px] font-extrabold text-emerald-600">4 min</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                      <div className="h-full w-[62%] rounded-full bg-brand-600" />
                    </div>
                    <span className="text-[9px] font-semibold text-ink-400">Ruta al destino</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -left-2 top-24 hidden animate-rise-in rounded-2xl border border-ink-100 bg-white p-3 shadow-lift sm:block">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600"><CircleDollarSign className="h-4 w-4" /></span>
                <div>
                  <p className="text-[9px] font-semibold text-ink-400">Ingresos hoy</p>
                  <p className="text-[14px] font-extrabold text-ink-900">2.846,20 €</p>
                </div>
              </div>
            </div>
            <div className="absolute -right-1 bottom-20 hidden animate-rise-in rounded-2xl border border-ink-100 bg-white p-3 shadow-lift sm:block">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-50 text-violet-600"><ShieldCheck className="h-4 w-4" /></span>
                <div>
                  <p className="text-[9px] font-semibold text-ink-400">Verificación</p>
                  <p className="text-[12px] font-extrabold text-ink-900">Aprobada</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y border-ink-100 bg-ink-50/70">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-6 sm:px-6 md:grid-cols-4 lg:px-8">
          {[
            { icon: Car, value: '3', label: 'interfaces conectadas' },
            { icon: MapPinned, value: '100%', label: 'GPS y rutas simuladas' },
            { icon: ShieldCheck, value: '20+', label: 'módulos de administración' },
            { icon: Smartphone, value: '0', label: 'dependencias de backend' },
          ].map((s) => (
            <div key={s.label} className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-brand-600 shadow-sm"><s.icon className="h-4 w-4" /></span>
              <div>
                <p className="text-[18px] font-extrabold leading-none text-ink-900">{s.value}</p>
                <p className="mt-0.5 text-[10.5px] text-ink-500">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Product capability */}
      <section id="producto" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-brand-600">Producto completo</p>
          <h2 className="mt-2 text-[30px] font-extrabold tracking-[-0.04em] text-navy-950 sm:text-[38px]">
            Todo el ciclo de un viaje, cubierto.
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed text-ink-500">
            Desde la primera búsqueda hasta la liquidación financiera. Explora cada flujo con datos realistas de demostración.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((c) => (
            <div key={c.title} className="group rounded-2xl border border-ink-200/80 bg-white p-5 transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
                <c.icon className="h-[18px] w-[18px]" />
              </span>
              <h3 className="mt-3.5 text-[14px] font-bold text-ink-900">{c.title}</h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink-500">{c.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interfaces */}
      <section id="interfaces" className="border-y border-ink-100 bg-navy-950 py-16 text-white sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-brand-300">Un ecosistema, tres vistas</p>
              <h2 className="mt-2 max-w-xl text-[30px] font-extrabold tracking-[-0.04em] sm:text-[38px]">
                Cada usuario, la herramienta que necesita.
              </h2>
            </div>
            <p className="max-w-sm text-[12.5px] leading-relaxed text-white/50">
              Los cambios que hace un cliente se reflejan al instante en la app del conductor y en el panel de operaciones. Todo dentro de la misma demo.
            </p>
          </div>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {ROLES.map((role) => (
              <Link
                key={role.id}
                to={role.route}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-white/20 hover:bg-white/[0.07]"
              >
                <div className={`absolute -right-10 -top-10 h-36 w-36 rounded-full bg-gradient-to-br ${role.color} opacity-20 blur-2xl transition group-hover:opacity-35`} />
                <div className="flex items-center justify-between">
                  <span className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${role.color} text-white`}>
                    <role.icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full border border-white/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-white/50">{role.tag}</span>
                </div>
                <h3 className="mt-5 text-[18px] font-bold">{role.title}</h3>
                <ul className="mt-4 space-y-2">
                  {role.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-[12px] text-white/60">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /> {f}
                    </li>
                  ))}
                </ul>
                <span className="mt-6 inline-flex items-center gap-1.5 text-[11.5px] font-bold text-brand-200">
                  Abrir esta interfaz <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & security */}
      <section id="confianza" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-brand-600">Confianza y seguridad</p>
            <h2 className="mt-2 text-[30px] font-extrabold tracking-[-0.04em] text-navy-950 sm:text-[38px]">
              Un estándar de seguridad pensado para la operación real.
            </h2>
            <p className="mt-4 text-[14px] leading-relaxed text-ink-500">
              Prototipamos los flujos críticos de confianza: verificación facial y documental, aprobación manual, grabación de cada viaje, incidencias y acceso seguro. En esta demo aparecen claramente etiquetados como simulaciones.
            </p>
            <div className="mt-6 space-y-4">
              {[
                { icon: BadgeCheck, title: 'Verificación en dos pasos', text: 'Identidad y documentación del conductor antes de activarse.' },
                { icon: Camera, title: 'Grabación de viaje', text: 'Cámara de demostración con historial, incidencia y retención.' },
                { icon: ShieldCheck, title: 'Controles administrativos', text: 'Roles, permisos granulares y aprobación o rechazo con trazabilidad.' },
              ].map((item) => (
                <div key={item.title} className="flex gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink-100 text-ink-700"><item.icon className="h-4 w-4" /></span>
                  <div>
                    <h3 className="text-[13px] font-bold text-ink-900">{item.title}</h3>
                    <p className="mt-0.5 text-[12px] text-ink-500">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-7 inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11.5px] text-amber-800">
              <Camera className="h-4 w-4 shrink-0" />
              Las grabaciones y verificaciones son simuladas. No se realiza biometría ni grabación real.
            </div>
          </div>
          <div className="relative">
            <div className="rotate-1 overflow-hidden rounded-3xl border border-ink-200 bg-navy-950 p-3 shadow-lift">
              <div className="rounded-2xl bg-[#101a2c] p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[10px] font-semibold text-white/60"><span className="h-1.5 w-1.5 rounded-full bg-red-500" /> REC · DEMO</div>
                  <span className="rounded border border-white/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white/40">Seguro</span>
                </div>
                <div className="relative mt-3 aspect-[16/10] overflow-hidden rounded-xl bg-[linear-gradient(135deg,#1c2b45,#0b1424)]">
                  <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:28px_28px]" />
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                    <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-white/10 bg-white/5"><Camera className="h-6 w-6 text-white/50" /></span>
                    <p className="mt-2 text-[9px] font-semibold uppercase tracking-widest text-white/30">Vista de cámara simulada</p>
                  </div>
                  <div className="absolute bottom-2 left-2 rounded bg-black/40 px-1.5 py-0.5 text-[8px] font-medium text-white/70">Cabin + frontal</div>
                  <div className="absolute bottom-2 right-2 rounded bg-black/40 px-1.5 py-0.5 text-[8px] font-medium text-white/70">00:24:18</div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-white/60">
                  {[{ label: 'Viaje', value: 'BK-1059' }, { label: 'Conductor', value: 'J. Ortega' }, { label: 'Vehículo', value: '1188 JHK' }].map((i) => (
                    <div key={i.label} className="rounded-lg bg-white/[0.04] p-2">
                      <p className="text-[8px] uppercase tracking-wider text-white/30">{i.label}</p>
                      <p className="mt-0.5 text-[10px] font-semibold text-white/80">{i.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="absolute -left-4 bottom-10 rotate-[-2deg] rounded-2xl border border-ink-100 bg-white p-3.5 shadow-lift sm:-left-8">
              <div className="flex items-center gap-2.5">
                <span className="relative grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="absolute inset-0 animate-ping rounded-full border border-emerald-300 opacity-40" />
                </span>
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Verificación facial</p>
                  <p className="text-[12px] font-extrabold text-ink-900">Aprobada · simulada</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tech / demo notice */}
      <section id="tecnologia" className="border-y border-ink-100 bg-ink-50 py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:px-8">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-brand-600">Tecnología de la demo</p>
            <h2 className="mt-2 text-[30px] font-extrabold tracking-[-0.04em] text-navy-950">Un prototipo real, sin infraestructura.</h2>
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-ink-500">
              Construido como una SPA con React y Vite. Mapas con Leaflet y OpenStreetMap, datos persistentes en LocalStorage y despliegue estático en GitHub Pages. Sin claves de API, sin servidor y sin costes recurrentes.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {['React 18', 'Vite', 'Tailwind CSS', 'Leaflet / OSM', 'Recharts', 'LocalStorage', 'GitHub Pages'].map((tag) => (
                <span key={tag} className="rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[10.5px] font-semibold text-ink-600">{tag}</span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { icon: Clock3, title: 'Listo en segundos', text: 'Un único build estático. Abre la URL y explora sin instalar nada.' },
              { icon: Globe2, title: 'Bilingüe ES / EN', text: 'Interfaz principal en español con selector de idioma.' },
              { icon: UserRound, title: 'Cuentas demo incluidas', text: 'Cliente, conductor y administrador ya configurados con datos.' },
              { icon: BadgeCheck, title: 'Reinicio controlado', text: 'Restablece todos los datos desde Ajustes cuando lo necesites.' },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-ink-200/80 bg-white p-4">
                <item.icon className="h-4 w-4 text-brand-600" />
                <h3 className="mt-2.5 text-[12.5px] font-bold text-ink-900">{item.title}</h3>
                <p className="mt-1 text-[11.5px] leading-relaxed text-ink-500">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-white px-4 py-16 sm:px-6 sm:py-24">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[32px] bg-navy-950 p-8 text-center text-white sm:p-14">
          <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-brand-600/25 blur-3xl" />
          <div className="absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">
            <Sparkles className="h-3 w-3 text-brand-300" /> Demostración para cliente
          </span>
          <h2 className="mx-auto mt-4 max-w-2xl text-[32px] font-extrabold leading-tight tracking-[-0.04em] sm:text-[44px]">
            Explora MOVEGO como si ya fuera tu plataforma.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[13.5px] leading-relaxed text-white/55">
            Cambia entre cliente, conductor y administrador. Reserva un viaje, sigue la ruta simulada y observa cómo se actualizan pagos, comisiones e informes.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button size="lg" className="!rounded-2xl !bg-white !text-navy-950 hover:!bg-blue-50" iconRight={ArrowRight} onClick={goDemo}>
              Entrar en la demo
            </Button>
            <Button
              size="lg"
              variant="ghost"
              className="!rounded-2xl !border !border-white/15 !text-white hover:!bg-white/10"
              onClick={() => navigate('/admin')}
            >
              <span className="inline-flex items-center gap-2"><LogoMark size={20} /> Ir al panel admin</span>
            </Button>
          </div>
          <p className="mt-5 text-[10px] text-white/35">
            Demostración funcional con datos ficticios. No se procesan pagos ni se graban vídeos reales.
          </p>
        </div>
      </section>

      <footer className="border-t border-ink-100 bg-white px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Brand size={32} showTagline />
              <p className="mt-3 max-w-xs text-[11.5px] leading-relaxed text-ink-400">
                Prototipo de plataforma integral de movilidad urbana. Marca temporal para presentación comercial.
              </p>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Modo demo
              </div>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">Producto</p>
              <ul className="mt-3 space-y-2 text-[11.5px] text-ink-500">
                <li><Link to="/cliente" className="hover:text-ink-900">App de cliente</Link></li>
                <li><Link to="/conductor" className="hover:text-ink-900">App de conductor</Link></li>
                <li><Link to="/admin" className="hover:text-ink-900">Panel administrativo</Link></li>
                <li><Link to="/admin/gps" className="hover:text-ink-900">GPS simulado</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">Módulos</p>
              <ul className="mt-3 space-y-2 text-[11.5px] text-ink-500">
                <li><Link to="/admin/pagos" className="hover:text-ink-900">Pagos y comisiones</Link></li>
                <li><Link to="/admin/verificacion" className="hover:text-ink-900">Verificación</Link></li>
                <li><Link to="/admin/grabaciones" className="hover:text-ink-900">Grabaciones</Link></li>
                <li><Link to="/admin/reportes" className="hover:text-ink-900">Informes</Link></li>
              </ul>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">Demo</p>
              <ul className="mt-3 space-y-2 text-[11.5px] text-ink-500">
                <li><Link to="/acceder" className="hover:text-ink-900">Acceso a cuentas demo</Link></li>
                <li><Link to="/registro" className="hover:text-ink-900">Registro simulado</Link></li>
                <li><button onClick={() => navigate('/admin/ajustes')} className="hover:text-ink-900">Restablecer datos</button></li>
                <li><span className="text-ink-400">Sin cookies de terceros</span></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-ink-100 pt-5 text-[10px] text-ink-400 sm:flex-row">
            <p>© {year} {settings.brandName}. Prototipo de demostración — no es un servicio comercial.</p>
            <p>OpenStreetMap © colaboradores · Leaflet · datos simulados</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

function BrandAvatar({ name }) {
  const gradients = [
    'from-blue-500 to-sky-400',
    'from-emerald-500 to-teal-400',
    'from-violet-500 to-fuchsia-400',
    'from-amber-500 to-orange-400',
  ]
  const idx = name.length % gradients.length
  return (
    <span className={`grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-gradient-to-br ${gradients[idx]} text-[9px] font-bold text-white`}>
      {name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
    </span>
  )
}
