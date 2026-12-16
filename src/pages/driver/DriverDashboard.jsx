import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CarFront,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock3,
  CreditCard,
  Gauge,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Power,
  Route as RouteIcon,
  ShieldCheck,
  Sparkles,
  Star,
  Timer,
  TrendingUp,
  UserRound,
  Wallet,
  X,
  Zap,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  categoryById,
  cn,
  formatDate,
  formatTime,
  haversineKm,
  money,
  paymentMethodLabel,
  tripStatus,
} from '../../lib/utils'
import MapView from '../../components/MapView'
import {
  Avatar,
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  InfoBanner,
  Modal,
  ProgressBar,
  Rating,
  StatusBadge,
  Toggle,
} from '../../components/ui'
import { ChatDrawer } from '../../components/Chat'

export default function DriverDashboard() {
  const {
    session,
    drivers,
    vehicles,
    bookings,
    customers,
    settings,
    toggleDriverActive,
    acceptBooking,
    rejectBooking,
    driverArrived,
    startBooking,
    completeBooking,
    advanceBooking,
    toast,
  } = useApp()
  const navigate = useNavigate()
  const driver = drivers.find((d) => d.id === session.driverId) || drivers[0]
  const vehicle = vehicles.find((v) => v.id === driver?.vehicleId)
  const [chatOpen, setChatOpen] = useState(false)
  const [completeOpen, setCompleteOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(null)

  const myBookings = useMemo(
    () => bookings.filter((b) => b.driverId === driver?.id),
    [bookings, driver],
  )
  const active = myBookings.find((b) => ['accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status))
  const incoming = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.status === 'searching' &&
            !(b.rejectedBy || []).includes(driver?.id) &&
            (b.category === vehicle?.category || driver?.verification === 'approved'),
        )
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [bookings, driver, vehicle],
  )
  const completed = myBookings.filter((b) => b.status === 'completed')
  const today = completed.filter((b) => new Date(b.completedAt || b.createdAt).toDateString() === new Date().toDateString())
  const weekEarnings = completed
    .filter((b) => Date.now() - new Date(b.completedAt || b.createdAt).getTime() < 7 * 86400000)
    .reduce((s, b) => s + (b.driverEarning || b.fare * 0.8), 0)
  const todayEarnings = today.reduce((s, b) => s + (b.driverEarning || b.fare * 0.8), 0)
  const online = driver?.status !== 'offline'
  const activeCustomer = active ? customers.find((c) => c.id === active.customerId) : null

  const request = incoming[0]
  const requestCustomer = request ? customers.find((c) => c.id === request.customerId) : null
  const requestDistance = request && driver ? haversineKm(driver.simulatedPos || [40.4168, -3.7038], request.from) : 0

  const activeProgress = active?.progress || 0
  const remainingKm = active ? Math.max(0, active.distanceKm * (1 - activeProgress)).toFixed(1) : 0
  const remainingMin = active ? Math.max(1, Math.round(active.durationMin * (1 - activeProgress))) : 0

  const markers = useMemo(() => {
    const list = []
    if (driver?.simulatedPos) {
      list.push({
        id: 'me',
        type: 'driver',
        position: driver.simulatedPos,
        label: 'Mi vehículo',
        color: online ? '#0f766e' : '#64748b',
        popup: `<b>${driver.name}</b><br/>${vehicle?.make || ''} ${vehicle?.model || ''}`,
      })
    }
    if (active) {
      list.push(
        { id: 'a', type: 'pickup', position: [active.from.lat, active.from.lng], label: active.from.name, popup: `<b>Recogida</b><br/>${active.from.name}` },
        { id: 'b', type: 'destination', position: [active.to.lat, active.to.lng], label: active.to.name, popup: `<b>Destino</b><br/>${active.to.name}` },
      )
    }
    if (request) {
      list.push({ id: 'req', type: 'pickup', position: [request.from.lat, request.from.lng], label: 'Nueva solicitud', popup: `<b>Nueva solicitud</b><br/>${request.from.name}` })
    }
    return list
  }, [driver, vehicle, active, request, online])

  const route = active?.route || (request ? request.route : [])

  const toggleOnline = () => {
    if (driver.verification !== 'approved') {
      toast('Tu cuenta no está verificada. Envía la documentación para poder conectarte.', 'warning', 'Verificación pendiente')
      navigate('/conductor/verificacion')
      return
    }
    toggleDriverActive(driver.id)
    toast(online ? 'Te has desconectado. No recibirás solicitudes.' : 'Estás disponible. Recibirás solicitudes simuladas.', online ? 'info' : 'success', 'Estado del conductor')
  }

  const reject = (b) => {
    rejectBooking(b.id, driver.id)
    setRejectOpen(null)
  }

  return (
    <div>
      {/* Greeting */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Conductor · demo
          </span>
          <h1 className="mt-2 text-[26px] font-extrabold tracking-[-0.04em] text-ink-950 sm:text-[31px]">
            Hola, {driver?.name?.split(' ')[0] || 'Carlos'}
          </h1>
          <p className="mt-1 text-[12.5px] text-ink-500">
            {online ? 'Estás en línea y disponible para recibir viajes simulados.' : 'Estás desconectado. Conéctate para empezar a recibir solicitudes.'}
          </p>
        </div>
        <button
          onClick={toggleOnline}
          className={cn(
            'flex items-center gap-4 rounded-2xl border p-3 text-left transition',
            online ? 'border-emerald-200 bg-emerald-50' : 'border-ink-200 bg-white hover:border-ink-300',
          )}
        >
          <span className={cn('grid h-11 w-11 place-items-center rounded-xl text-white shadow-sm', online ? 'bg-emerald-500' : 'bg-ink-400')}>
            <Power className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-[9.5px] font-bold uppercase tracking-wider text-ink-400">Estado de conexión</span>
            <span className={cn('block text-[14px] font-extrabold', online ? 'text-emerald-700' : 'text-ink-700')}>
              {online ? 'Disponible' : 'Desconectado'}
            </span>
            <span className="block text-[9.5px] text-ink-400">Pulsa para {online ? 'desconectarte' : 'conectarte'}</span>
          </span>
        </button>
      </div>

      {driver?.verification !== 'approved' && (
        <InfoBanner tone="red" icon={CircleAlert} className="mb-4">
          <p className="font-semibold">Verificación {driver?.verification === 'suspended' ? 'suspendida' : 'pendiente'}</p>
          <p className="mt-0.5">Sube tu documentación desde «Documentos» para activar tu cuenta en la demo. Un administrador debe aprobarla.</p>
          <Button size="sm" variant="secondary" className="mt-2" onClick={() => navigate('/conductor/verificacion')}>Ir a documentos</Button>
        </InfoBanner>
      )}

      {/* Stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Ganancias hoy', value: money(todayEarnings), icon: Wallet, tone: 'bg-emerald-50 text-emerald-600', sub: `${today.length} viajes` },
          { label: 'Ganancias 7 días', value: money(weekEarnings), icon: TrendingUp, tone: 'bg-brand-50 text-brand-600', sub: 'Neto tras comisión' },
          { label: 'Valoración', value: driver?.rating ? driver.rating.toFixed(2).replace('.', ',') : '—', icon: Star, tone: 'bg-amber-50 text-amber-600', sub: `${driver?.ratingCount || 0} valoraciones` },
          { label: 'Aceptación', value: `${driver?.acceptance || 0}%`, icon: BadgeCheck, tone: 'bg-violet-50 text-violet-600', sub: 'Histórico demo' },
        ].map((s) => (
          <div key={s.label} className="card p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-semibold text-ink-500">{s.label}</p>
              <span className={cn('grid h-7 w-7 place-items-center rounded-lg', s.tone)}><s.icon className="h-3.5 w-3.5" /></span>
            </div>
            <p className="mt-2 text-[20px] font-extrabold tracking-tight text-ink-950">{s.value}</p>
            <p className="text-[9.5px] text-ink-400">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_370px]">
        {/* Map + active/incoming */}
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-card">
            <MapView
              center={active ? [active.from.lat, active.from.lng] : driver?.simulatedPos || [40.4168, -3.7038]}
              zoom={14}
              routes={route.length ? [{ coords: route, color: active ? '#0f766e' : '#2563eb', weight: 5 }] : []}
              markers={markers}
              fitKey={`${active?.id || request?.id || 'idle'}-driver`}
              className="h-[320px] sm:h-[400px]"
            >
              <div className="absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-white/70 bg-white/95 px-2.5 py-1.5 text-[9.5px] font-bold text-ink-700 shadow-sm backdrop-blur">
                  <span className={cn('mr-1.5 inline-block h-1.5 w-1.5 rounded-full', online ? 'animate-pulse bg-emerald-500' : 'bg-ink-400')} />
                  {online ? 'En línea · GPS simulado' : 'Desconectado'}
                </span>
                {vehicle && (
                  <span className="rounded-full border border-white/70 bg-white/95 px-2.5 py-1.5 text-[9.5px] font-semibold text-ink-600 shadow-sm backdrop-blur">
                    {vehicle.make} {vehicle.model} · {vehicle.plate}
                  </span>
                )}
              </div>
              {active && active.status === 'in_progress' && (
                <div className="absolute inset-x-3 bottom-3 z-[400] rounded-xl border border-white/70 bg-white/95 p-3 shadow-sm backdrop-blur">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-ink-500">
                    <span>Progreso del viaje simulado</span>
                    <span>{Math.round(activeProgress * 100)}% · {remainingKm} km</span>
                  </div>
                  <div className="mt-1.5"><ProgressBar value={activeProgress} tone="bg-emerald-500" /></div>
                </div>
              )}
            </MapView>
          </div>

          {/* Incoming request */}
          {!active && request && (
            <div className="card overflow-hidden border-brand-200">
              <div className="flex items-center justify-between bg-gradient-to-r from-brand-600 to-blue-500 px-4 py-2.5 text-white">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em]">
                  <span className="relative flex h-2 w-2"><span className="absolute h-full w-full animate-ping rounded-full bg-white/60" /><span className="relative h-2 w-2 rounded-full bg-white" /></span>
                  Nueva solicitud de viaje
                </span>
                <span className="rounded bg-white/15 px-2 py-0.5 text-[9px] font-bold">{request.id}</span>
              </div>
              <div className="p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={requestCustomer?.name || 'Cliente'} size={38} />
                      <div>
                        <p className="text-[13px] font-bold text-ink-900">{requestCustomer?.name || 'Cliente MOVEGO'}</p>
                        <p className="flex items-center gap-1 text-[10px] text-ink-400">
                          <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" /> {requestCustomer?.rating || '—'} · {categoryById(request.category).name}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 space-y-2">
                      <div className="flex gap-2.5">
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                        <div><p className="text-[11.5px] font-semibold text-ink-800">{request.from.name}</p><p className="text-[10px] text-ink-400">{request.from.address}</p></div>
                      </div>
                      <div className="ml-[3px] h-2.5 w-px bg-ink-200" />
                      <div className="flex gap-2.5">
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-navy-950" />
                        <div><p className="text-[11.5px] font-semibold text-ink-800">{request.to.name}</p><p className="text-[10px] text-ink-400">{request.to.address}</p></div>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center sm:w-36 sm:grid-cols-1">
                    <div className="rounded-xl bg-ink-50 p-2.5">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Ganancia est.</p>
                      <p className="text-[17px] font-extrabold text-emerald-600">{money(request.driverEarning || request.fare * 0.8)}</p>
                    </div>
                    <div className="rounded-xl bg-ink-50 p-2.5">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Recogida</p>
                      <p className="text-[13px] font-extrabold text-ink-900">{requestDistance.toFixed(1)} km</p>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink-100 pt-3">
                  <span className="inline-flex items-center gap-1 text-[10px] text-ink-500"><RouteIcon className="h-3 w-3" /> {request.distanceKm} km</span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-ink-500"><Clock3 className="h-3 w-3" /> {request.durationMin} min</span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-ink-500"><CreditCard className="h-3 w-3" /> {paymentMethodLabel(request.paymentMethod)}</span>
                  <div className="ml-auto flex gap-2">
                    <Button variant="secondary" size="sm" icon={X} onClick={() => setRejectOpen(request)}>Rechazar</Button>
                    <Button size="sm" icon={Check} onClick={() => { acceptBooking(request.id, driver.id); toast('Viaje aceptado. Dirígete a la recogida.', 'success', '¡En camino!') }}>
                      Aceptar viaje
                    </Button>
                  </div>
                </div>
                {settings.autoAccept && (
                  <p className="mt-2 text-[9.5px] text-ink-400">
                    <Zap className="mr-1 inline h-3 w-3" /> La simulación puede aceptar esta solicitud automáticamente en unos segundos.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Active trip management */}
          {active && (
            <div className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-[15px] font-extrabold tracking-tight text-ink-950">Viaje activo</h2>
                  <StatusBadge map={tripStatus} value={active.status} />
                </div>
                <span className="text-[10px] text-ink-400">{active.id} · {totalDuration(active)}</span>
              </div>

              <div className="mt-3 flex items-center gap-3 rounded-xl border border-ink-100 bg-ink-50/50 p-3">
                <Avatar name={activeCustomer?.name || 'Cliente'} size={38} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-bold text-ink-900">{activeCustomer?.name || 'Cliente MOVEGO'}</p>
                  <p className="text-[10px] text-ink-400">Pago: {paymentMethodLabel(active.paymentMethod)} · {money(active.fare)}</p>
                </div>
                <Button variant="secondary" size="sm" icon={MessageSquare} onClick={() => setChatOpen(true)}>Chat</Button>
                <Button variant="secondary" size="sm" icon={Phone} onClick={() => toast(`Llamada simulada a ${activeCustomer?.name}. No se realiza ninguna llamada.`, 'info', 'Llamada demo')}>Llamar</Button>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="flex gap-2.5">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                  <div><p className="text-[9.5px] font-bold uppercase tracking-wider text-ink-400">Recogida</p><p className="text-[11.5px] font-semibold text-ink-800">{active.from.name}</p><p className="text-[10px] text-ink-400">{active.from.address}</p></div>
                </div>
                <div className="flex gap-2.5">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-navy-950" />
                  <div><p className="text-[9.5px] font-bold uppercase tracking-wider text-ink-400">Destino</p><p className="text-[11.5px] font-semibold text-ink-800">{active.to.name}</p><p className="text-[10px] text-ink-400">{active.to.address}</p></div>
                </div>
              </div>

              {active.note && <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-[10.5px] italic text-ink-500">“{active.note}”</p>}

              {active.status === 'in_progress' && (
                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-ink-500">
                    <span>Ruta simulada</span>
                    <span>{remainingKm} km · {remainingMin} min restantes</span>
                  </div>
                  <ProgressBar value={activeProgress} tone="bg-emerald-500" />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" icon={Zap} onClick={() => advanceBooking(active.id, 0.1)}>Avanzar 10%</Button>
                    <span className="self-center text-[9.5px] text-ink-400">El vehículo avanza automáticamente en la demo.</span>
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink-100 pt-3">
                {['accepted', 'arriving'].includes(active.status) && (
                  <Button icon={MapPin} onClick={() => driverArrived(active.id)}>He llegado al punto</Button>
                )}
                {active.status === 'arrived' && (
                  <Button icon={Navigation} onClick={() => startBooking(active.id)}>Iniciar viaje</Button>
                )}
                {active.status === 'in_progress' && (
                  <Button variant="success" icon={CheckCircle2} onClick={() => setCompleteOpen(true)}>Completar viaje</Button>
                )}
                <Button variant="ghost" size="sm" className="!text-red-600 hover:!bg-red-50" icon={X} onClick={() => navigate('/conductor/viajes')}>
                  Ver detalle
                </Button>
                <span className="ml-auto text-[9.5px] text-ink-400">Grabación simulada activa</span>
              </div>
            </div>
          )}

          {!active && !request && (
            <div className="card p-6">
              <EmptyState
                icon={CarFront}
                title={online ? 'Esperando solicitudes…' : 'Estás desconectado'}
                description={
                  online
                    ? 'No hay solicitudes pendientes ahora mismo. La simulación genera viajes cuando un cliente reserva desde la app de cliente.'
                    : 'Conéctate para recibir solicitudes de viaje simuladas.'
                }
                action={
                  online ? (
                    <Button variant="secondary" size="sm" onClick={() => navigate('/cliente')}>Crear un viaje como cliente</Button>
                  ) : (
                    <Button size="sm" icon={Power} onClick={toggleOnline}>Conectarme</Button>
                  )
                }
              />
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h3 className="section-title">Mi vehículo</h3>
              {vehicle && <Badge tone="green">{vehicle.status === 'available' ? 'Operativo' : vehicle.status === 'on_trip' ? 'En viaje' : 'No disponible'}</Badge>}
            </div>
            {vehicle ? (
              <>
                <div className="mt-3 flex items-center gap-3 rounded-xl bg-ink-50 p-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-ink-700 shadow-sm"><CarFront className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-bold text-ink-900">{vehicle.make} {vehicle.model}</p>
                    <p className="text-[10px] text-ink-400">{vehicle.color} · {vehicle.year} · {categoryById(vehicle.category).name}</p>
                  </div>
                  <span className="rounded-md border border-ink-200 bg-white px-1.5 py-1 font-mono text-[10px] font-bold text-ink-700">{vehicle.plate}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
                  <div className="rounded-lg bg-ink-50 p-2.5"><p className="text-ink-400">Kilómetros</p><p className="mt-0.5 font-bold text-ink-800">{vehicle.km.toLocaleString('es-ES')} km</p></div>
                  <div className="rounded-lg bg-ink-50 p-2.5"><p className="text-ink-400">Seguro</p><p className="mt-0.5 font-bold text-ink-800">{formatDate(vehicle.insuranceExpiry)}</p></div>
                </div>
              </>
            ) : (
              <p className="mt-2 text-[11px] text-ink-400">Sin vehículo asignado. Contacta con operaciones en la demo.</p>
            )}
          </div>

          <div className="card p-5">
            <h3 className="section-title">Últimos viajes</h3>
            {completed.length === 0 ? (
              <p className="mt-2 text-[11px] text-ink-400">Aún no has completado viajes en esta demo.</p>
            ) : (
              <div className="mt-2 space-y-1">
                {completed.slice(0, 5).map((b) => (
                  <div key={b.id} className="flex items-center gap-2.5 rounded-lg px-1.5 py-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600"><Check className="h-3.5 w-3.5" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-ink-800">{b.from.name} → {b.to.name}</p>
                      <p className="text-[9px] text-ink-400">{formatDate(b.completedAt || b.createdAt)} · {b.id}</p>
                    </div>
                    <span className="text-[11px] font-bold text-ink-900">{money(b.driverEarning || b.fare * 0.8)}</span>
                  </div>
                ))}
                <Button variant="ghost" size="sm" className="mt-1 w-full" onClick={() => navigate('/conductor/viajes')}>
                  Ver todos los viajes <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900"><ShieldCheck className="h-3.5 w-3.5" /> Conducción segura (demo)</p>
            <p className="mt-1 text-[10px] leading-relaxed text-emerald-800/70">
              No uses el móvil al volante. Esta app es una simulación y no debe utilizarse durante la conducción real.
            </p>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold text-ink-800">Simulación automática</p>
                <p className="text-[9.5px] text-ink-400">Aceptación y avance de viajes</p>
              </div>
              <Badge tone={settings.demoMode ? 'green' : 'slate'} dot>{settings.demoMode ? 'Activa' : 'Inactiva'}</Badge>
            </div>
          </div>
        </div>
      </div>

      <ChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        bookingId={active?.id}
        role="driver"
        partnerName={activeCustomer?.name || 'Cliente'}
      />

      <ConfirmModal
        open={completeOpen}
        onClose={() => setCompleteOpen(false)}
        onConfirm={() => {
          completeBooking(active.id)
          setCompleteOpen(false)
        }}
        title="¿Completar el viaje?"
        description="Se calculará el pago, la comisión y la grabación simulada."
        confirmLabel="Completar viaje"
      >
        {active && (
          <div className="rounded-xl bg-ink-50 p-3 text-[11.5px]">
            <p className="font-semibold text-ink-800">{active.from.name} → {active.to.name}</p>
            <div className="mt-1 flex justify-between text-ink-500"><span>Tarifa</span><span>{money(active.fare)}</span></div>
            <div className="flex justify-between text-ink-500"><span>Comisión plataforma</span><span>{money(active.commission || active.fare * 0.2)}</span></div>
            <div className="mt-1 flex justify-between border-t border-ink-200 pt-1 font-bold text-ink-800"><span>Tu ganancia</span><span>{money(active.driverEarning || active.fare * 0.8)}</span></div>
          </div>
        )}
      </ConfirmModal>

      <ConfirmModal
        open={!!rejectOpen}
        onClose={() => setRejectOpen(null)}
        onConfirm={() => reject(rejectOpen)}
        title="¿Rechazar esta solicitud?"
        description="La solicitud se ofrecerá a otro conductor de la demo."
        confirmLabel="Rechazar solicitud"
      >
        {rejectOpen && (
          <div className="rounded-xl bg-ink-50 p-3 text-[11.5px] text-ink-600">
            <p className="font-semibold text-ink-800">{rejectOpen.from.name} → {rejectOpen.to.name}</p>
            <p className="mt-0.5">{rejectOpen.id} · {money(rejectOpen.fare)} · {rejectOpen.distanceKm} km</p>
          </div>
        )}
      </ConfirmModal>
    </div>
  )
}

function totalDuration(booking) {
  if (booking.status === 'in_progress') return `${booking.durationMin} min estimados`
  if (booking.status === 'accepted' || booking.status === 'arriving') return 'Camino a la recogida'
  if (booking.status === 'arrived') return 'Esperando al cliente'
  return formatTime(booking.createdAt)
}
