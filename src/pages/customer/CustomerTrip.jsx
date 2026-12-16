import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Camera,
  CarFront,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock3,
  CreditCard,
  Download,
  Headphones,
  MapPin,
  MapPinned,
  MessageSquare,
  Navigation,
  Phone,
  Route as RouteIcon,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Timer,
  UserRound,
  Wallet,
  XCircle,
  Zap,
  PlayCircle,
  PauseCircle,
  Gauge,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  categoryById,
  cn,
  downloadCSV,
  formatDateTime,
  haversineKm,
  money,
  paymentMethodLabel,
  statusLabel,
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
} from '../../components/ui'
import { ChatDrawer } from '../../components/Chat'

const STEPS = [
  { key: 'searching', label: 'Solicitado' },
  { key: 'accepted', label: 'Asignado' },
  { key: 'pickup', label: 'Recogida' },
  { key: 'in_progress', label: 'En curso' },
  { key: 'completed', label: 'Completado' },
]

const stepIndex = (status) => {
  if (status === 'searching') return 0
  if (status === 'accepted') return 1
  if (status === 'arriving' || status === 'arrived') return 2
  if (status === 'in_progress') return 3
  if (status === 'completed') return 4
  return -1
}

function TripTimeline({ status }) {
  const current = stepIndex(status)
  return (
    <div className="flex items-center">
      {STEPS.map((step, i) => {
        const done = i <= current
        const active = i === current
        return (
          <div key={step.key} className={cn('flex items-center', i < STEPS.length - 1 && 'flex-1')}>
            <div className="flex flex-col items-center gap-1.5">
              <span
                className={cn(
                  'grid h-7 w-7 place-items-center rounded-full border-2 text-[10px] font-bold transition',
                  done ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-200 bg-white text-ink-400',
                  active && 'ring-4 ring-brand-100',
                )}
              >
                {i < current ? <Check className="h-3 w-3" /> : i === current ? <span className="h-2 w-2 rounded-full bg-white" /> : i + 1}
              </span>
              <span className={cn('whitespace-nowrap text-[9px] font-semibold', done ? 'text-ink-800' : 'text-ink-400')}>{step.label}</span>
            </div>
            {i < STEPS.length - 1 && <div className={cn('mx-1 mb-4 h-0.5 flex-1 rounded-full', i < current ? 'bg-brand-600' : 'bg-ink-100')} />}
          </div>
        )
      })}
    </div>
  )
}

export default function CustomerTrip() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    bookings,
    customers,
    drivers,
    vehicles,
    session,
    chats,
    cancelBooking,
    advanceBooking,
    rateBooking,
    toast,
  } = useApp()
  const booking = bookings.find((b) => b.id === id)
  const customer = customers.find((c) => c.id === booking?.customerId) || customers[0]
  const driver = drivers.find((d) => d.id === booking?.driverId)
  const vehicle = vehicles.find((v) => v.id === booking?.vehicleId)
  const [chatOpen, setChatOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [safetyOpen, setSafetyOpen] = useState(false)
  const [rating, setRating] = useState(booking?.rating || 0)
  const [hoverRating, setHoverRating] = useState(0)
  const [review, setReview] = useState(booking?.review || '')
  const [rated, setRated] = useState(!!booking?.rating)

  const markers = useMemo(() => {
    if (!booking) return []
    const list = [
      { id: 'pickup', type: 'pickup', position: [booking.from.lat, booking.from.lng], label: booking.from.name, popup: `<b>Recogida</b><br/>${booking.from.name}` },
      { id: 'dest', type: 'destination', position: [booking.to.lat, booking.to.lng], label: booking.to.name, popup: `<b>Destino</b><br/>${booking.to.name}` },
    ]
    const pos =
      booking.driverPos ||
      (booking.status === 'completed' ? [booking.to.lat, booking.to.lng] : null) ||
      (driver?.simulatedPos || null)
    if (pos && booking.status !== 'searching' && booking.status !== 'cancelled') {
      list.push({
        id: 'driver',
        type: 'driver',
        position: pos,
        label: driver?.name || 'Conductor',
        color: booking.status === 'in_progress' ? '#0f766e' : '#0b1424',
        popup: `<b>${driver?.name || 'Conductor'}</b><br/>${vehicle?.make || ''} ${vehicle?.model || ''} · ${vehicle?.plate || ''}`,
      })
    }
    return list
  }, [booking, driver, vehicle])

  if (!booking) {
    return (
      <div className="card">
        <EmptyState
          icon={RouteIcon}
          title="Viaje no encontrado"
          description="Este viaje no existe en la demo o los datos se han restablecido."
          action={<Button onClick={() => navigate('/cliente')}>Volver al inicio</Button>}
        />
      </div>
    )
  }

  const isActive = ['searching', 'accepted', 'arriving', 'arrived', 'in_progress'].includes(booking.status)
  const isCompleted = booking.status === 'completed'
  const isCancelled = booking.status === 'cancelled'
  const progress = booking.progress || 0
  const remainingKm = Math.max(0, (booking.distanceKm * (1 - progress))).toFixed(1)
  const remainingMin = Math.max(1, Math.round(booking.durationMin * (1 - progress)))
  const pickupDistance = driver ? haversineKm(driver.simulatedPos || booking.driverPos || [booking.from.lat, booking.from.lng], booking.from) : 0
  const messages = chats[booking.id]?.length || 0

  const eta = (() => {
    if (booking.status === 'searching') return 'Buscando…'
    if (booking.status === 'accepted') return `${Math.max(2, Math.round(pickupDistance * 2.4))} min`
    if (booking.status === 'arriving') return `${Math.max(1, Math.round((1 - (booking.approachProgress || 0)) * 6))} min`
    if (booking.status === 'arrived') return 'En el punto'
    if (booking.status === 'in_progress') return `${remainingMin} min`
    if (booking.status === 'completed') return 'Finalizado'
    return '—'
  })()

  const statusCopy = {
    searching: { title: 'Buscando tu conductor', text: 'Estamos localizando al conductor más cercano para tu ruta. Suele tardar menos de un minuto.' },
    accepted: { title: 'Conductor asignado', text: `${driver?.name || 'Tu conductor'} se dirige al punto de recogida. Puedes seguir su posición en el mapa.` },
    arriving: { title: 'Tu conductor está en camino', text: `Llegará a ${booking.from.name} en aproximadamente ${eta}. Mantente atento al mapa.` },
    arrived: { title: 'Tu conductor ha llegado', text: 'Dirígete al punto de recogida. El conductor te está esperando.' },
    in_progress: { title: 'Viaje en curso', text: `Te quedan ${remainingKm} km y ${remainingMin} min hasta ${booking.to.name}. Sigue la ruta en directo.` },
    completed: { title: 'Has llegado a tu destino', text: 'Gracias por viajar con MOVEGO. Revisa tu recibo y valora a tu conductor.' },
    cancelled: { title: 'Viaje cancelado', text: booking.cancelReason || 'Este viaje fue cancelado.' },
  }[booking.status]

  const cancel = () => {
    cancelBooking(booking.id, 'Cancelado por el cliente desde la app')
    setCancelOpen(false)
  }

  const share = async () => {
    const text = `Estoy en un viaje MOVEGO ${booking.id}: ${booking.from.name} → ${booking.to.name}.`
    try {
      await navigator.clipboard.writeText(`${text} ${window.location.href}`)
      toast('Enlace del viaje copiado al portapapeles.', 'success', 'Compartir viaje')
    } catch {
      toast('Comparte el ID del viaje: ' + booking.id, 'info', 'Compartir viaje')
    }
    setSafetyOpen(false)
  }

  const submitRating = () => {
    if (!rating) {
      toast('Selecciona al menos una estrella.', 'warning')
      return
    }
    rateBooking(booking.id, rating, review)
    setRated(true)
  }

  const downloadReceipt = () => {
    downloadCSV(`movego-recibo-${booking.id}.csv`, [
      ['MOVEGO · Recibo de viaje (demo)'],
      ['Viaje', booking.id],
      ['Fecha', formatDateTime(booking.completedAt || booking.createdAt)],
      ['Cliente', customer?.name],
      ['Conductor', driver?.name || '—'],
      ['Vehículo', `${vehicle?.make || ''} ${vehicle?.model || ''} · ${vehicle?.plate || ''}`],
      ['Origen', `${booking.from.name} — ${booking.from.address}`],
      ['Destino', `${booking.to.name} — ${booking.to.address}`],
      ['Distancia', `${booking.distanceKm} km`],
      ['Duración', `${booking.durationMin} min`],
      ['Tarifa', `${booking.fare.toFixed(2)} €`],
      ['Método de pago', paymentMethodLabel(booking.paymentMethod)],
      ['Estado del pago', booking.paymentStatus],
      ['Documento generado en modo demo. No válido fiscalmente.'],
    ])
    toast('Recibo de demostración descargado.', 'success')
  }

  return (
    <div>
      <button onClick={() => navigate('/cliente')} className="mb-3 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-500 transition hover:text-ink-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Volver al inicio
      </button>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[23px] font-extrabold tracking-[-0.035em] text-ink-950 sm:text-[27px]">{statusCopy.title}</h1>
            <StatusBadge map={tripStatus} value={booking.status} />
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-ink-500">
            <span>{booking.id}</span>
            <span className="h-1 w-1 rounded-full bg-ink-300" />
            <span>{formatDateTime(booking.createdAt)}</span>
            <span className="h-1 w-1 rounded-full bg-ink-300" />
            <span>{categoryById(booking.category).name}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isActive && booking.status !== 'searching' && (
            <Button variant="secondary" size="sm" icon={MessageSquare} onClick={() => setChatOpen(true)}>
              Chat {messages > 0 && <span className="ml-0.5 rounded-full bg-brand-600 px-1.5 text-[9px] text-white">{messages}</span>}
            </Button>
          )}
          {isActive && (
            <Button variant="secondary" size="sm" icon={ShieldCheck} onClick={() => setSafetyOpen(true)}>
              Seguridad
            </Button>
          )}
          {isActive && booking.status !== 'in_progress' && (
            <Button variant="ghost" size="sm" className="!text-red-600 hover:!bg-red-50" icon={XCircle} onClick={() => setCancelOpen(true)}>
              Cancelar
            </Button>
          )}
          {isCompleted && (
            <Button variant="secondary" size="sm" icon={Download} onClick={downloadReceipt}>Recibo</Button>
          )}
        </div>
      </div>

      <div className="card mb-4 p-4 sm:px-5">
        <TripTimeline status={booking.status} />
        {booking.status === 'searching' && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-[11px] font-medium text-brand-800">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-600" />
            </span>
            Buscando conductor · esto puede tardar unos segundos en la simulación
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_390px]">
        <div className="space-y-4">
          {/* Map */}
          <div className="relative overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-card">
            <MapView
              center={[booking.from.lat, booking.from.lng]}
              zoom={14}
              routes={[
                { coords: booking.route, color: booking.status === 'completed' ? '#0f766e' : '#2563eb', weight: 5 },
              ]}
              markers={markers}
              fitKey={`${booking.id}-trip-map`}
              className="h-[330px] sm:h-[430px]"
            >
              <div className="absolute left-3 top-3 z-[400] flex items-center gap-2">
                <span className="rounded-full border border-white/70 bg-white/95 px-2.5 py-1.5 text-[9.5px] font-bold text-ink-700 shadow-sm backdrop-blur">
                  <span className={cn('mr-1.5 inline-block h-1.5 w-1.5 rounded-full', isActive ? 'animate-pulse bg-emerald-500' : isCancelled ? 'bg-red-500' : 'bg-ink-400')} />
                  {isActive ? 'Seguimiento en directo (simulado)' : booking.status === 'completed' ? 'Viaje completado' : 'Viaje cancelado'}
                </span>
              </div>
              {booking.status === 'searching' && (
                <div className="pointer-events-none absolute inset-0 z-[300] grid place-items-center bg-white/30 backdrop-blur-[1px]">
                  <div className="relative grid h-24 w-24 place-items-center">
                    <span className="absolute inset-0 rounded-full border border-brand-400/50 bg-brand-500/10" />
                    <span className="absolute inset-4 animate-ping rounded-full border border-brand-400/40" />
                    <span className="relative grid h-12 w-12 place-items-center rounded-full bg-brand-600 text-white shadow-glow">
                      <Search className="h-5 w-5" />
                    </span>
                  </div>
                </div>
              )}
              <div className="absolute inset-x-3 bottom-3 z-[400] flex items-center justify-between gap-3 rounded-xl border border-white/70 bg-white/95 p-3 shadow-sm backdrop-blur">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-600"><Clock3 className="h-4 w-4" /></span>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">{booking.status === 'in_progress' ? 'Llegada al destino' : booking.status === 'completed' ? 'Duración real' : 'Llegada estimada'}</p>
                    <p className="text-[13px] font-extrabold text-ink-900">{booking.status === 'in_progress' ? `${remainingMin} min` : booking.status === 'completed' ? `${booking.durationMin} min` : eta}</p>
                  </div>
                </div>
                <div className="h-8 w-px bg-ink-100" />
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">{booking.status === 'in_progress' ? 'Distancia restante' : 'Distancia'}</p>
                  <p className="text-[13px] font-extrabold text-ink-900">{booking.status === 'in_progress' ? `${remainingKm} km` : `${booking.distanceKm} km`}</p>
                </div>
                <div className="h-8 w-px bg-ink-100" />
                <div className="hidden text-right sm:block">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Tarifa</p>
                  <p className="text-[13px] font-extrabold text-ink-900">{money(booking.fare)}</p>
                </div>
              </div>
            </MapView>
          </div>

          {/* Status card */}
          <div className="card p-5">
            <div className="flex items-start gap-3">
              <span className={cn(
                'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
                isCompleted ? 'bg-emerald-50 text-emerald-600' : isCancelled ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-600',
              )}>
                {booking.status === 'searching' ? <Search className="h-5 w-5 animate-pulse" /> : isCompleted ? <CheckCircle2 className="h-5 w-5" /> : isCancelled ? <XCircle className="h-5 w-5" /> : booking.status === 'in_progress' ? <Navigation className="h-5 w-5" /> : <CarFront className="h-5 w-5" />}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[14.5px] font-bold text-ink-900">{statusCopy.title}</h2>
                <p className="mt-0.5 text-[12px] leading-relaxed text-ink-500">{statusCopy.text}</p>
                {booking.status === 'in_progress' && (
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-ink-500">
                      <span>Progreso del viaje</span>
                      <span>{Math.round(progress * 100)}%</span>
                    </div>
                    <ProgressBar value={progress} tone="bg-emerald-500" />
                  </div>
                )}
                {booking.status === 'arriving' && (
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-ink-500">
                      <span>Acercándose al punto de recogida</span>
                      <span>{Math.round((booking.approachProgress || 0) * 100)}%</span>
                    </div>
                    <ProgressBar value={booking.approachProgress || 0} tone="bg-amber-500" />
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 grid gap-3 border-t border-ink-100 pt-4 sm:grid-cols-2">
              <div className="flex gap-2.5">
                <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-[8px] font-bold text-white">A</span>
                <div>
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-ink-400">Origen</p>
                  <p className="text-[12px] font-semibold text-ink-800">{booking.from.name}</p>
                  <p className="text-[10px] text-ink-400">{booking.from.address}</p>
                </div>
              </div>
              <div className="flex gap-2.5">
                <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-navy-950 text-[8px] font-bold text-white">B</span>
                <div>
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-ink-400">Destino</p>
                  <p className="text-[12px] font-semibold text-ink-800">{booking.to.name}</p>
                  <p className="text-[10px] text-ink-400">{booking.to.address}</p>
                </div>
              </div>
            </div>
            {booking.note && (
              <div className="mt-3 rounded-xl bg-ink-50 px-3 py-2 text-[11px] italic text-ink-500">“{booking.note}”</div>
            )}
          </div>

          {/* Demo GPS controls */}
          {booking.status === 'in_progress' && (
            <div className="rounded-2xl border border-dashed border-brand-200 bg-brand-50/40 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-brand-600 shadow-sm"><Gauge className="h-4 w-4" /></span>
                  <div>
                    <p className="text-[11.5px] font-bold text-brand-900">Simulación GPS de demostración</p>
                    <p className="text-[10px] leading-relaxed text-brand-700/70">El vehículo avanza automáticamente por la ruta simulada. Puedes acelerar el recorrido.</p>
                  </div>
                </div>
                <Button size="sm" variant="secondary" icon={Zap} onClick={() => advanceBooking(booking.id, 0.15)}>
                  Avanzar 15%
                </Button>
              </div>
            </div>
          )}

          {/* Completed summary + rating */}
          {isCompleted && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="card p-5">
                <h3 className="section-title">Resumen del viaje</h3>
                <div className="mt-3 space-y-2 text-[11.5px]">
                  {[
                    ['Distancia', `${booking.distanceKm} km`],
                    ['Duración', `${booking.durationMin} min`],
                    ['Método de pago', paymentMethodLabel(booking.paymentMethod)],
                    ['Estado del pago', booking.paymentStatus === 'completed' ? 'Pagado' : 'Pendiente de cobro'],
                    ['Conductor', driver?.name || '—'],
                    ['Vehículo', `${vehicle?.make || ''} ${vehicle?.model || ''} · ${vehicle?.plate || ''}`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-3 border-b border-ink-50 pb-1.5 last:border-0">
                      <span className="text-ink-400">{k}</span>
                      <span className="text-right font-semibold text-ink-800">{v}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between rounded-xl bg-ink-50 px-3 py-2.5">
                  <span className="text-[11px] font-semibold text-ink-500">Total del viaje</span>
                  <span className="text-[18px] font-extrabold text-ink-950">{money(booking.fare)}</span>
                </div>
                <Button variant="secondary" size="sm" className="mt-3 w-full" icon={Download} onClick={downloadReceipt}>
                  Descargar recibo
                </Button>
              </div>

              <div className="card p-5">
                <h3 className="section-title">Valora tu experiencia</h3>
                {rated || booking.rating ? (
                  <div className="mt-4 flex flex-col items-center justify-center rounded-2xl bg-amber-50/60 px-4 py-6 text-center">
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-amber-500 shadow-sm"><Star className="h-5 w-5 fill-amber-400" /></span>
                    <p className="mt-2 text-[13px] font-bold text-ink-900">¡Gracias por tu valoración!</p>
                    <Rating value={booking.rating || rating} size={18} className="mt-1.5" />
                    {booking.review && <p className="mt-2 text-[11px] italic text-ink-500">“{booking.review}”</p>}
                  </div>
                ) : (
                  <>
                    <p className="mt-0.5 text-[11.5px] text-ink-500">Tu opinión ayuda a mantener la calidad de la flota.</p>
                    <div className="mt-4 flex justify-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => setRating(star)}
                          aria-label={`${star} estrellas`}
                          className="transition hover:scale-110"
                        >
                          <Star className={cn('h-8 w-8', star <= (hoverRating || rating) ? 'fill-amber-400 text-amber-400' : 'text-ink-200')} />
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={review}
                      onChange={(e) => setReview(e.target.value)}
                      rows={3}
                      placeholder="Cuéntanos cómo fue el viaje (opcional)"
                      className="input mt-3 text-[12px]"
                    />
                    <Button className="mt-3 w-full" onClick={submitRating} disabled={!rating}>
                      Enviar valoración
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}

          {isCancelled && (
            <div className="card p-5">
              <InfoBanner tone="red" icon={XCircle}>
                <p className="font-semibold">Reserva cancelada</p>
                <p className="mt-0.5">{booking.cancelReason || 'No se ha completado el viaje.'}</p>
              </InfoBanner>
              <Button className="mt-3" icon={ArrowRight} onClick={() => navigate('/cliente')}>Solicitar otro viaje</Button>
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {driver ? (
            <div className="card overflow-hidden">
              <div className="bg-navy-950 px-5 py-4 text-white">
                <div className="flex items-center justify-between">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-white/40">Tu conductor</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-emerald-300">
                    <BadgeCheck className="h-2.5 w-2.5" /> Verificado
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <Avatar name={driver.name} size={48} src={driver.faceSnapshot || undefined} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-bold">{driver.name}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-white/50">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {driver.rating} · {driver.trips} viajes
                    </p>
                  </div>
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-white/10"><UserRound className="h-4 w-4 text-white/70" /></div>
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-center gap-3 rounded-xl border border-ink-100 bg-ink-50/60 p-3">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-ink-700 shadow-sm"><CarFront className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-bold text-ink-900">{vehicle?.make} {vehicle?.model}</p>
                    <p className="text-[10px] text-ink-400">{vehicle?.color} · {categoryById(booking.category).name}</p>
                  </div>
                  <span className="rounded-md border border-ink-200 bg-white px-1.5 py-1 font-mono text-[10px] font-bold text-ink-700">{vehicle?.plate}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button variant="secondary" size="sm" icon={Phone} onClick={() => toast(`Llamada simulada a ${driver.name}. No se realiza ninguna llamada real.`, 'info', 'Llamada demo')}>
                    Llamar
                  </Button>
                  <Button variant="dark" size="sm" icon={MessageSquare} onClick={() => setChatOpen(true)}>
                    Mensaje
                  </Button>
                </div>
                <div className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50/70 p-2.5 text-[10px] leading-relaxed text-emerald-800">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Identidad verificada, seguro del vehículo en vigor y grabación de viaje simulada.
                </div>
              </div>
            </div>
          ) : (
            <div className="card p-5">
              <div className="flex items-center gap-3">
                <span className="relative grid h-10 w-10 place-items-center rounded-full bg-brand-50 text-brand-600">
                  <Search className="h-4 w-4" />
                  <span className="absolute inset-0 animate-ping rounded-full border border-brand-300 opacity-40" />
                </span>
                <div>
                  <p className="text-[12.5px] font-bold text-ink-900">{isCancelled ? 'Sin conductor asignado' : 'Buscando conductor…'}</p>
                  <p className="text-[10.5px] text-ink-400">{isCancelled ? 'La reserva se canceló antes de asignarse.' : 'Asignación automática de la demo en unos segundos.'}</p>
                </div>
              </div>
            </div>
          )}

          {/* Payment */}
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h3 className="section-title">Pago del viaje</h3>
              <Badge tone={booking.paymentStatus === 'completed' ? 'green' : booking.paymentStatus === 'refunded' ? 'slate' : 'amber'}>
                {booking.paymentStatus === 'completed' ? 'Pagado' : booking.paymentStatus === 'refunded' ? 'Reembolsado' : 'Pendiente'}
              </Badge>
            </div>
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-ink-100 p-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-100 text-ink-600">
                {booking.paymentMethod === 'cash' ? <Wallet className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}
              </span>
              <div className="flex-1">
                <p className="text-[11.5px] font-semibold text-ink-800">{paymentMethodLabel(booking.paymentMethod)}</p>
                <p className="text-[9.5px] text-ink-400">Procesamiento simulado</p>
              </div>
              <p className="text-[17px] font-extrabold text-ink-950">{money(booking.fare)}</p>
            </div>
            <div className="mt-3 space-y-1.5 text-[10.5px]">
              <div className="flex justify-between text-ink-500"><span>Tarifa base + distancia + tiempo</span><span>{money(booking.fare)}</span></div>
              <div className="flex justify-between text-ink-500"><span>Comisión plataforma (informativa)</span><span>{money(booking.commission)}</span></div>
              <div className="flex justify-between border-t border-ink-100 pt-1.5 font-bold text-ink-800"><span>Total</span><span>{money(booking.fare)}</span></div>
            </div>
            <p className="mt-2.5 text-[9px] leading-relaxed text-ink-400">
              Ningún cargo real. El desglose de comisión es informativo para la demo.
            </p>
          </div>

          {/* Recording */}
          <div className="card p-4">
            <div className="flex items-start gap-3">
              <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-xl', isActive ? 'bg-red-50 text-red-600' : 'bg-ink-100 text-ink-500')}>
                <Camera className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-[11.5px] font-bold text-ink-900">Grabación del viaje</p>
                  <span className="rounded bg-amber-50 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wider text-amber-700">Demo</span>
                </div>
                <p className="mt-0.5 text-[10px] leading-relaxed text-ink-500">
                  {isActive ? 'Cámara de cabina simulada activa durante el trayecto.' : isCompleted ? 'Grabación simulada disponible durante 30 días.' : 'No hay grabación en este viaje.'}
                </p>
                <p className="mt-1.5 inline-flex items-center gap-1 text-[9px] font-semibold text-emerald-700"><ShieldCheck className="h-2.5 w-2.5" /> Acceso seguro · no se graba vídeo real</p>
              </div>
              {isActive && <span className="mt-1 h-2 w-2 animate-pulse rounded-full bg-red-500" />}
            </div>
          </div>

          {/* Support */}
          <button
            onClick={() => navigate('/cliente/soporte')}
            className="flex w-full items-center gap-3 rounded-2xl border border-ink-200 bg-white p-4 text-left transition hover:border-ink-300 hover:shadow-sm"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-50 text-violet-600"><Headphones className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11.5px] font-bold text-ink-900">¿Necesitas ayuda?</span>
              <span className="block text-[10px] text-ink-400">Soporte 24/7 simulado desde la app</span>
            </span>
            <ChevronRight className="h-4 w-4 text-ink-300" />
          </button>

          {isActive && booking.status === 'in_progress' && (
            <Button variant="ghost" size="sm" className="w-full !text-ink-500" icon={CarFront} onClick={() => navigate('/conductor')}>
              Ver este viaje en la app del conductor
            </Button>
          )}
        </div>
      </div>

      <ChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        bookingId={booking.id}
        role="customer"
        partnerName={driver?.name || 'Conductor MOVEGO'}
      />

      <ConfirmModal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={cancel}
        title="¿Cancelar este viaje?"
        description="La cancelación es simulada y se reflejará en todas las interfaces de la demo."
        confirmLabel="Sí, cancelar viaje"
        cancelLabel="Mantener viaje"
      >
        <div className="space-y-3">
          <InfoBanner tone="amber" icon={CircleAlert}>
            Si ya se ha asignado un conductor, se le notificará la cancelación. En un servicio real podrían aplicarse cargos según la política vigente.
          </InfoBanner>
          <div className="rounded-xl border border-ink-200 bg-ink-50 p-3 text-[11px] text-ink-600">
            <p className="font-semibold text-ink-800">{booking.from.name} → {booking.to.name}</p>
            <p className="mt-0.5">{booking.id} · {money(booking.fare)}</p>
          </div>
        </div>
      </ConfirmModal>

      <Modal
        open={safetyOpen}
        onClose={() => setSafetyOpen(false)}
        title="Herramientas de seguridad"
        description="Funciones de confianza de la demo. No se contacta con servicios reales."
        size="sm"
        footer={<Button variant="secondary" onClick={() => setSafetyOpen(false)}>Cerrar</Button>}
      >
        <div className="space-y-2">
          <button onClick={share} className="flex w-full items-center gap-3 rounded-xl border border-ink-200 p-3 text-left transition hover:bg-ink-50">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-600"><Share2 className="h-4 w-4" /></span>
            <span><span className="block text-[12px] font-semibold text-ink-800">Compartir mi viaje</span><span className="text-[10px] text-ink-400">Copia un enlace de seguimiento simulado</span></span>
          </button>
          <button onClick={() => { setSafetyOpen(false); toast('Contacto de emergencia simulado. No se ha llamado a ningún servicio real.', 'warning', 'Emergencias (demo)') }} className="flex w-full items-center gap-3 rounded-xl border border-red-200 bg-red-50/50 p-3 text-left transition hover:bg-red-50">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-red-600"><CircleAlert className="h-4 w-4" /></span>
            <span><span className="block text-[12px] font-semibold text-red-800">Emergencia</span><span className="text-[10px] text-red-600/70">Botón de emergencia simulado</span></span>
          </button>
          <button onClick={() => { setSafetyOpen(false); navigate('/cliente/soporte') }} className="flex w-full items-center gap-3 rounded-xl border border-ink-200 p-3 text-left transition hover:bg-ink-50">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-50 text-violet-600"><Headphones className="h-4 w-4" /></span>
            <span><span className="block text-[12px] font-semibold text-ink-800">Contactar soporte</span><span className="text-[10px] text-ink-400">Abre una conversación con el equipo</span></span>
          </button>
        </div>
      </Modal>
    </div>
  )
}
