import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpDown,
  CalendarDays,
  Car,
  CarFront,
  Check,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  CreditCard,
  MapPin,
  MessageSquare,
  Navigation,
  Route as RouteIcon,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Wallet,
  X,
  Bike,
  Zap,
  BadgeCheck,
  CircleAlert,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PLACES, searchPlaces } from '../../lib/places'
import {
  categoryById,
  cn,
  estimateTrip,
  formatDate,
  money,
  paymentMethodLabel,
  priceBreakdown,
  statusLabel,
  tripStatus,
} from '../../lib/utils'
import { VEHICLE_CATEGORIES } from '../../config/brand'
import MapView from '../../components/MapView'
import { Badge, Button, CardHeader, Modal, StatusBadge, Tabs } from '../../components/ui'
import { ChatDrawer } from '../../components/Chat'
import { buildRoute } from '../../lib/utils'

const CATEGORY_ICONS = { lite: Car, comfort: CarFront, xl: Users, premium: Sparkles, moto: Bike }

function LocationPicker({ value, onChange, label, dot, placeholder, other, active, onActivate, onClose }) {
  const [query, setQuery] = useState('')
  const results = searchPlaces(query)
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onActivate}
        className={cn(
          'flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition',
          active ? 'border-brand-400 bg-brand-50/30 ring-4 ring-brand-100' : 'border-ink-200 bg-white hover:border-ink-300',
        )}
      >
        <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-extrabold text-white', dot === 'A' ? 'bg-brand-600' : 'bg-navy-950')}>{dot}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] font-semibold text-ink-900">
            {value ? value.name : placeholder}
          </span>
          <span className="block truncate text-[10px] text-ink-400">{value ? value.address : 'Toca para buscar una dirección'}</span>
        </span>
        <MapPin className={cn('h-4 w-4', active ? 'text-brand-500' : 'text-ink-300')} />
      </button>
      {active && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 animate-rise-in overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-lift">
          <div className="border-b border-ink-100 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar calle, zona o lugar…"
                className="w-full rounded-lg bg-ink-50 py-2 pl-8 pr-8 text-[12px] outline-none placeholder:text-ink-400 focus:bg-white focus:ring-2 focus:ring-brand-100"
              />
              <button type="button" onClick={onClose} className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-300 hover:text-ink-600" aria-label="Cerrar búsqueda">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="max-h-56 overflow-y-auto p-1.5">
            {results.length === 0 && <p className="px-3 py-4 text-center text-[11px] text-ink-400">No encontramos ese lugar en la demo.</p>}
            {results.map((place) => (
              <button
                key={place.id}
                type="button"
                disabled={other?.id === place.id}
                onClick={() => {
                  onChange(place)
                  setQuery('')
                  onClose()
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-ink-50 disabled:opacity-40"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-ink-100 text-ink-500"><MapPin className="h-3.5 w-3.5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-semibold text-ink-800">{place.name}</span>
                  <span className="block truncate text-[10px] text-ink-400">{place.address}</span>
                </span>
                <span className="rounded bg-ink-50 px-1.5 py-0.5 text-[9px] font-semibold text-ink-400">{place.zone}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function CustomerHome() {
  const { session, customers, bookings, settings, createBooking, toast, drivers, vehicles } = useApp()
  const navigate = useNavigate()
  const customer = customers.find((c) => c.id === session.customerId) || customers[0]
  const [pickup, setPickup] = useState(PLACES.find((p) => p.id === 'sol'))
  const [destination, setDestination] = useState(null)
  const [activeField, setActiveField] = useState('destination')
  const [category, setCategory] = useState('comfort')
  const [method, setMethod] = useState('card')
  const [note, setNote] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)

  const myBookings = bookings.filter((b) => b.customerId === customer?.id)
  const active = myBookings.find((b) => ['searching', 'accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status))
  const recent = myBookings.filter((b) => b.status === 'completed').slice(0, 3)
  const driver = active ? drivers.find((d) => d.id === active.driverId) : null
  const vehicle = active ? vehicles.find((v) => v.id === active.vehicleId) : null

  const estimates = useMemo(() => {
    if (!pickup || !destination) return {}
    return Object.fromEntries(
      VEHICLE_CATEGORIES.map((c) => [c.id, estimateTrip(pickup, destination, c.id)]),
    )
  }, [pickup, destination])
  const selectedEstimate = estimates[category]
  const breakdown = selectedEstimate ? priceBreakdown(category, selectedEstimate.distanceKm, selectedEstimate.durationMin) : null
  const route = useMemo(() => (pickup && destination ? buildRoute(pickup, destination) : []), [pickup, destination])

  const markers = [
    pickup && { id: 'pickup', type: 'pickup', position: [pickup.lat, pickup.lng], label: pickup.name, popup: `<b>Recogida</b><br/>${pickup.name}` },
    destination && { id: 'dest', type: 'destination', position: [destination.lat, destination.lng], label: destination.name, popup: `<b>Destino</b><br/>${destination.name}` },
  ].filter(Boolean)

  const swap = () => {
    if (!destination) {
      setDestination(pickup)
      setPickup(PLACES.find((p) => p.id === 'retiro'))
      return
    }
    const a = pickup
    setPickup(destination)
    setDestination(a)
  }

  const confirm = () => {
    if (!pickup || !destination) {
      toast('Selecciona un origen y un destino para continuar.', 'warning')
      return
    }
    if (pickup.id === destination.id) {
      toast('El origen y el destino deben ser diferentes.', 'warning')
      return
    }
    const booking = createBooking({
      customerId: customer.id,
      from: pickup,
      to: destination,
      category,
      paymentMethod: method,
      note,
    })
    setConfirmOpen(false)
    toast('Reserva creada. Buscando un conductor cercano…', 'success', '¡Viaje solicitado!')
    navigate(`/cliente/viaje/${booking.id}`)
  }

  const initials = customer?.name?.split(' ').map((p) => p[0]).slice(0, 2).join('')

  return (
    <div>
      {/* Greeting */}
      <div className="mb-5 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-brand-100 bg-brand-50 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-brand-700">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" /> Cliente · demo
            </span>
            <span className="text-[10.5px] text-ink-400">Madrid · ahora</span>
          </div>
          <h1 className="mt-2 text-[26px] font-extrabold tracking-[-0.04em] text-ink-950 sm:text-[32px]">
            Hola, {customer?.name?.split(' ')[0] || 'Lucía'} <span className="inline-block origin-bottom-right animate-[wave_1.8s_ease-in-out_infinite]">👋</span>
          </h1>
          <p className="mt-1 text-[13px] text-ink-500">¿A dónde vamos hoy? Tu próximo viaje está a un par de toques.</p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-ink-200 bg-white px-3.5 py-2.5 shadow-sm">
          <div className="flex items-center gap-2 border-r border-ink-100 pr-3">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <div>
              <p className="text-[12.5px] font-bold leading-none text-ink-900">{customer?.rating?.toFixed(1).replace('.', ',') || '—'}</p>
              <p className="mt-0.5 text-[9px] text-ink-400">Tu valoración</p>
            </div>
          </div>
          <div className="flex items-center gap-2 border-r border-ink-100 pr-3">
            <RouteIcon className="h-4 w-4 text-brand-500" />
            <div>
              <p className="text-[12.5px] font-bold leading-none text-ink-900">{customer?.trips || 0}</p>
              <p className="mt-0.5 text-[9px] text-ink-400">Viajes</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-emerald-500" />
            <div>
              <p className="text-[12.5px] font-bold leading-none text-ink-900">{money(customer?.spend || 0)}</p>
              <p className="mt-0.5 text-[9px] text-ink-400">Gasto total</p>
            </div>
          </div>
        </div>
      </div>

      {/* Active trip alert */}
      {active && (
        <div className="mb-5 overflow-hidden rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-600 to-blue-500 p-4 text-white shadow-glow sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15 backdrop-blur">
              <Navigation className="h-5 w-5" />
              <span className="absolute -right-1 -top-1 h-3 w-3 animate-pulse rounded-full border-2 border-brand-500 bg-emerald-300" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">{tripStatus[active.status]?.es}</span>
                <span className="text-[10px] text-white/60">{active.id}</span>
              </div>
              <p className="mt-1 text-[15px] font-bold">
                {active.from.name} <ArrowRight className="inline h-3.5 w-3.5" /> {active.to.name}
              </p>
              <p className="text-[11px] text-white/60">
                {driver ? `${driver.name} · ${vehicle?.make} ${vehicle?.model} · ${vehicle?.plate}` : 'Buscando un conductor disponible…'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                className="!bg-white !text-brand-700 hover:!bg-blue-50"
                iconRight={ArrowRight}
                onClick={() => navigate(`/cliente/viaje/${active.id}`)}
              >
                Ver en directo
              </Button>
              {driver && (
                <button onClick={() => setChatOpen(true)} className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 transition hover:bg-white/25" aria-label="Abrir chat">
                  <MessageSquare className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,430px)_1fr] xl:grid-cols-[460px_1fr]">
        {/* Booking form */}
        <section className="card overflow-visible">
          <div className="border-b border-ink-100 px-5 pb-4 pt-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-extrabold tracking-tight text-ink-950">Solicita un viaje</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-emerald-700">
                <Zap className="h-2.5 w-2.5" /> Servicio inmediato
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              {['Origen', 'Destino', 'Vehículo', 'Confirmar'].map((step, i) => {
                const done = i === 0 ? !!pickup : i === 1 ? !!destination : i === 2 ? !!selectedEstimate : false
                return (
                  <div key={step} className="flex items-center gap-1.5">
                    <span className={cn('flex items-center gap-1 text-[9.5px] font-semibold', done ? 'text-brand-700' : 'text-ink-400')}>
                      <span className={cn('grid h-4 w-4 place-items-center rounded-full text-[8px]', done ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-400')}>
                        {done ? <Check className="h-2.5 w-2.5" /> : i + 1}
                      </span>
                      {step}
                    </span>
                    {i < 3 && <ChevronRight className="h-2.5 w-2.5 text-ink-300" />}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="space-y-3.5 p-5">
            <div className="relative space-y-2">
              <LocationPicker
                label="Origen"
                dot="A"
                value={pickup}
                onChange={setPickup}
                other={destination}
                active={activeField === 'pickup'}
                onActivate={() => setActiveField(activeField === 'pickup' ? null : 'pickup')}
                onClose={() => setActiveField(null)}
                placeholder="¿Dónde te recogemos?"
              />
              <button
                type="button"
                onClick={swap}
                className="absolute -right-1 top-[46px] z-10 grid h-8 w-8 place-items-center rounded-full border border-ink-200 bg-white text-ink-500 shadow-sm transition hover:border-brand-300 hover:text-brand-600"
                aria-label="Intercambiar origen y destino"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
              </button>
              <LocationPicker
                label="Destino"
                dot="B"
                value={destination}
                onChange={setDestination}
                other={pickup}
                active={activeField === 'destination'}
                onActivate={() => setActiveField(activeField === 'destination' ? null : 'destination')}
                onClose={() => setActiveField(null)}
                placeholder="¿A dónde vas?"
              />
            </div>

            <div>
              <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-ink-400">Destinos frecuentes</p>
              <div className="flex flex-wrap gap-1.5">
                {['retiro', 'barajas', 'atocha', 'salamanca'].map((id) => {
                  const p = PLACES.find((x) => x.id === id)
                  return (
                    <button
                      key={id}
                      onClick={() => {
                        setDestination(p)
                        setActiveField(null)
                      }}
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition',
                        destination?.id === id
                          ? 'border-brand-300 bg-brand-50 text-brand-700'
                          : 'border-ink-200 text-ink-500 hover:border-ink-300 hover:bg-ink-50',
                      )}
                    >
                      {p.name}
                    </button>
                  )
                })}
              </div>
            </div>

            {pickup && destination ? (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-ink-400">Elige tu vehículo</p>
                  <span className="text-[10px] text-ink-400">{selectedEstimate?.distanceKm} km · {selectedEstimate?.durationMin} min</span>
                </div>
                <div className="space-y-1.5">
                  {VEHICLE_CATEGORIES.map((cat) => {
                    const est = estimates[cat.id]
                    const Icon = CATEGORY_ICONS[cat.id] || Car
                    const selected = category === cat.id
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition',
                          selected
                            ? 'border-brand-400 bg-brand-50/50 ring-2 ring-brand-100'
                            : 'border-ink-200 bg-white hover:border-ink-300 hover:bg-ink-50/50',
                        )}
                      >
                        <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg', selected ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-600')}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="text-[12px] font-bold text-ink-900">{cat.name}</span>
                            <span className="inline-flex items-center gap-0.5 text-[9px] text-ink-400"><Users className="h-2.5 w-2.5" />{cat.seats}</span>
                          </span>
                          <span className="block truncate text-[10px] text-ink-400">{cat.description}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-[12.5px] font-extrabold text-ink-900">{est ? money(est.fare) : '—'}</span>
                          <span className="block text-[9px] text-ink-400">{cat.eta} min</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-ink-200 bg-ink-50/60 px-4 py-4 text-center">
                <span className="mx-auto grid h-8 w-8 place-items-center rounded-full bg-white text-ink-400 shadow-sm"><MapPin className="h-3.5 w-3.5" /></span>
                <p className="mt-1.5 text-[11.5px] font-semibold text-ink-600">Selecciona tu destino</p>
                <p className="text-[10px] text-ink-400">Verás la ruta, las categorías y la tarifa estimada.</p>
              </div>
            )}

            <div>
              <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-ink-400">Método de pago</p>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'card', label: 'Tarjeta', icon: CreditCard, sub: '•••• 4242' },
                  { id: 'wallet', label: 'Monedero', icon: Wallet, sub: money(48.5) },
                  { id: 'cash', label: 'Efectivo', icon: CircleDollarSign, sub: 'Al conductor' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={cn(
                      'rounded-xl border px-2 py-2 text-left transition',
                      method === m.id ? 'border-brand-400 bg-brand-50/50 ring-2 ring-brand-100' : 'border-ink-200 hover:border-ink-300',
                    )}
                  >
                    <m.icon className={cn('h-3.5 w-3.5', method === m.id ? 'text-brand-600' : 'text-ink-400')} />
                    <span className="mt-1 block text-[10.5px] font-bold text-ink-800">{m.label}</span>
                    <span className="block truncate text-[8.5px] text-ink-400">{m.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-ink-50 px-3 py-2">
              <MessageSquare className="h-3.5 w-3.5 shrink-0 text-ink-400" />
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nota para el conductor (opcional)"
                className="w-full bg-transparent text-[11px] text-ink-700 outline-none placeholder:text-ink-400"
              />
            </div>

            <Button
              className="w-full"
              size="lg"
              disabled={!pickup || !destination}
              iconRight={ArrowRight}
              onClick={() => setConfirmOpen(true)}
            >
              Continuar con {categoryById(category).name.replace('MOVEGO ', '')}
              {selectedEstimate ? ` · ${money(selectedEstimate.fare)}` : ''}
            </Button>
            <p className="text-center text-[9.5px] leading-relaxed text-ink-400">
              Tarifa estimada · Pago simulado, no se realizará ningún cargo real.
            </p>
          </div>
        </section>

        {/* Map + summary */}
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-card">
            <MapView
              center={[40.4168, -3.7038]}
              zoom={13}
              routes={route.length ? [{ coords: route, color: '#2563eb', weight: 5 }] : []}
              markers={markers}
              fitKey={`${pickup?.id}-${destination?.id}-home`}
              className="h-[300px] sm:h-[380px] lg:h-[430px]"
            >
              <div className="pointer-events-none absolute left-3 top-3 z-[400] flex items-center gap-1.5 rounded-full border border-white/70 bg-white/95 px-2.5 py-1.5 text-[9.5px] font-semibold text-ink-600 shadow-sm backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Madrid · OpenStreetMap
              </div>
              {pickup && destination && (
                <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex items-center divide-x divide-ink-100 rounded-xl border border-white/70 bg-white/95 text-[10px] shadow-sm backdrop-blur">
                  <span className="px-2.5 py-1.5"><Navigation className="mr-1 inline h-3 w-3 text-brand-500" />{selectedEstimate?.distanceKm} km</span>
                  <span className="px-2.5 py-1.5"><Clock3 className="mr-1 inline h-3 w-3 text-ink-400" />{selectedEstimate?.durationMin} min</span>
                </div>
              )}
            </MapView>
          </div>

          {pickup && destination && selectedEstimate ? (
            <div className="card p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-brand-600">Resumen del viaje</p>
                  <h3 className="mt-1 flex flex-wrap items-center gap-1.5 text-[15px] font-bold text-ink-950">
                    {pickup.name} <ArrowRight className="h-3.5 w-3.5 text-ink-300" /> {destination.name}
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-500">
                    <span className="inline-flex items-center gap-1"><RouteIcon className="h-3 w-3" /> {selectedEstimate.distanceKm} km</span>
                    <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> {selectedEstimate.durationMin} min aprox.</span>
                    <span className="inline-flex items-center gap-1"><Car className="h-3 w-3" /> {categoryById(category).name}</span>
                  </div>
                </div>
                <div className="flex items-end justify-between gap-4 sm:block sm:text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Estimado</p>
                  <p className="text-[28px] font-extrabold leading-none tracking-tight text-ink-950">{money(selectedEstimate.fare)}</p>
                  <p className="mt-1 text-[9.5px] text-ink-400">{paymentMethodLabel(method)}</p>
                </div>
              </div>
              <div className="mt-3 grid gap-2 border-t border-ink-100 pt-3 text-[10.5px] text-ink-500 sm:grid-cols-3">
                <span className="flex justify-between sm:block">Base <b className="text-ink-700">{money(breakdown.base)}</b></span>
                <span className="flex justify-between sm:block">Distancia <b className="text-ink-700">{money(breakdown.distance)}</b></span>
                <span className="flex justify-between sm:block">Tiempo <b className="text-ink-700">{money(breakdown.time)}</b></span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-emerald-50/60 px-3 py-2 text-[10px] text-emerald-800">
                <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> Conductor verificado</span>
                <span className="inline-flex items-center gap-1"><BadgeCheck className="h-3 w-3" /> Grabación de viaje simulada</span>
                <span className="inline-flex items-center gap-1"><Check className="h-3 w-3" /> Cancelación gratuita 2 min</span>
              </div>
            </div>
          ) : (
            <div className="card p-5">
              <CardHeader title="Tu movilidad, sin sorpresas" subtitle="Precios claros antes de reservar y soporte en cada viaje." icon={ShieldCheck} />
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {[
                  { icon: Clock3, title: 'Recogida media', value: '4 min' },
                  { icon: Star, title: 'Valoración flota', value: '4,92' },
                  { icon: ShieldCheck, title: 'Viajes seguros', value: '100%' },
                ].map((i) => (
                  <div key={i.title} className="rounded-xl bg-ink-50 p-3">
                    <i.icon className="h-3.5 w-3.5 text-brand-500" />
                    <p className="mt-1.5 text-[15px] font-extrabold text-ink-900">{i.value}</p>
                    <p className="text-[9.5px] text-ink-400">{i.title}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {recent.length > 0 && (
            <div className="card p-5">
              <CardHeader
                title="Tus últimos viajes"
                subtitle="Accede a recibos, valoraciones y detalles"
                action={<button onClick={() => navigate('/cliente/viajes')} className="text-[11px] font-bold text-brand-600 hover:text-brand-800">Ver todos</button>}
              />
              <div className="mt-3 space-y-1">
                {recent.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => navigate(`/cliente/viaje/${b.id}`)}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-ink-50"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-100 text-ink-500"><RouteIcon className="h-3.5 w-3.5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11.5px] font-semibold text-ink-800">{b.from.name} → {b.to.name}</span>
                      <span className="block text-[9.5px] text-ink-400">{formatDate(b.completedAt || b.createdAt, 'es-ES')} · {b.paymentMethod === 'cash' ? 'Efectivo' : 'Tarjeta'}</span>
                    </span>
                    <span className="text-right">
                      <span className="block text-[11.5px] font-bold text-ink-900">{money(b.fare)}</span>
                      <span className="text-[9px] text-ink-400">{b.rating ? `${b.rating} ★` : 'Valorar'}</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-ink-300" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirma tu reserva"
        description="Revisa los detalles antes de solicitar el viaje. El pago es simulado."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancelar</Button>
            <Button icon={Check} onClick={confirm}>Confirmar y buscar conductor</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="rounded-2xl border border-ink-200 bg-ink-50/60 p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white"><CarFront className="h-4 w-4" /></span>
              <div>
                <p className="text-[13px] font-bold text-ink-900">{categoryById(category).name}</p>
                <p className="text-[10.5px] text-ink-400">{categoryById(category).seats} plazas · Llegada en {categoryById(category).eta} min</p>
              </div>
              <p className="ml-auto text-[17px] font-extrabold text-ink-950">{money(selectedEstimate?.fare || 0)}</p>
            </div>
          </div>
          <div className="space-y-2.5 text-[12px]">
            <div className="flex gap-2.5"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" /><div><p className="font-semibold text-ink-800">{pickup?.name}</p><p className="text-[10.5px] text-ink-400">{pickup?.address}</p></div></div>
            <div className="ml-[3.5px] h-3 w-px bg-ink-200" />
            <div className="flex gap-2.5"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-navy-950" /><div><p className="font-semibold text-ink-800">{destination?.name}</p><p className="text-[10.5px] text-ink-400">{destination?.address}</p></div></div>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-ink-100 px-3.5 py-2.5 text-[11.5px]">
            <span className="text-ink-500">Método de pago</span>
            <span className="font-semibold text-ink-800">{paymentMethodLabel(method)}</span>
          </div>
          <p className="text-[10px] leading-relaxed text-ink-400">
            Al confirmar se creará una reserva simulada. Un conductor de demo la aceptará automáticamente si la simulación está activa.
          </p>
        </div>
      </Modal>

      <ChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        bookingId={active?.id}
        role="customer"
        partnerName={driver?.name || 'Conductor MOVEGO'}
      />
    </div>
  )
}

