import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarCheck,
  Car,
  CarFront,
  Check,
  ChevronRight,
  CircleAlert,
  CircleDollarSign,
  Clock3,
  Download,
  Gauge,
  HandCoins,
  Handshake,
  LifeBuoy,
  MapPinned,
  Route as RouteIcon,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  Video,
  Wallet,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  categoryById,
  cn,
  downloadCSV,
  formatDate,
  formatDateTime,
  money,
  paymentMethodLabel,
  relativeTime,
  tripStatus,
} from '../../lib/utils'
import { RevenueAreaChart, DonutChart, DonutLegend, BookingsBarChart } from '../../components/Charts'
import MapView from '../../components/MapView'
import {
  Avatar,
  Badge,
  Button,
  CardHeader,
  EmptyState,
  ProgressBar,
  Rating,
  StatCard,
  StatusBadge,
} from '../../components/ui'

const PIN_COLORS = { lite: '#2563eb', comfort: '#0f766e', xl: '#7c3aed', premium: '#b45309', moto: '#e11d48' }

export default function AdminDashboard() {
  const { customers, drivers, vehicles, bookings, transactions, verificationRequests, tickets, payouts, collections, sponsors, recordings, settings, toast } = useApp()
  const navigate = useNavigate()
  const [range, setRange] = useState(7)

  const completed = bookings.filter((b) => b.status === 'completed')
  const activeTrips = bookings.filter((b) => ['searching', 'accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status))
  const onlineDrivers = drivers.filter((d) => d.status !== 'offline' && d.verification === 'approved')
  const pendingVerification = verificationRequests.filter((v) => v.status === 'pending')
  const openTickets = tickets.filter((t) => ['open', 'pending', 'in_progress'].includes(t.status))
  const pendingPayouts = payouts.filter((p) => p.status === 'pending')
  const pendingCollections = collections.filter((c) => ['pending', 'overdue'].includes(c.status))

  const revenue = completed.reduce((s, b) => s + b.fare, 0)
  const commission = completed.reduce((s, b) => s + b.commission, 0)
  const avgTicket = completed.length ? revenue / completed.length : 0

  const rangeBookings = bookings.filter(
    (b) => Date.now() - new Date(b.createdAt).getTime() < range * 86400000,
  )
  const rangeRevenue = completed
    .filter((b) => Date.now() - new Date(b.completedAt || b.createdAt).getTime() < range * 86400000)
    .reduce((s, b) => s + b.fare, 0)

  const chartData = useMemo(
    () =>
      Array.from({ length: range }).map((_, i) => {
        const date = new Date()
        date.setDate(date.getDate() - (range - 1 - i))
        const dayBookings = bookings.filter((b) => new Date(b.createdAt).toDateString() === date.toDateString())
        return {
          label: date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }).replace('.', ''),
          reservas: dayBookings.length,
          ingresos: Math.round(dayBookings.filter((b) => b.status === 'completed').reduce((s, b) => s + b.fare, 0)),
          comisiones: Math.round(dayBookings.filter((b) => b.status === 'completed').reduce((s, b) => s + b.commission, 0)),
        }
      }),
    [bookings, range],
  )

  const categoryData = useMemo(() => {
    const counts = {}
    bookings.forEach((b) => { counts[b.category] = (counts[b.category] || 0) + 1 })
    return Object.entries(counts)
      .map(([id, value]) => ({ name: categoryById(id).name.replace('MOVEGO ', ''), value, color: PIN_COLORS[id] || '#64748b' }))
      .sort((a, b) => b.value - a.value)
  }, [bookings])

  const markers = useMemo(() => {
    const positions = [
      [40.4168, -3.7038], [40.425, -3.69], [40.432, -3.712], [40.407, -3.69],
      [40.423, -3.72], [40.435, -3.70], [40.40, -3.71], [40.418, -3.68],
    ]
    return drivers
      .map((d, i) => {
        const vehicle = vehicles.find((v) => v.id === d.vehicleId)
        const inTrip = bookings.find((b) => b.driverId === d.id && ['accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status))
        const pos = d.simulatedPos || inTrip?.driverPos || positions[i % positions.length]
        return {
          id: d.id,
          type: 'driver',
          position: pos,
          label: d.name,
          color: d.status === 'offline' ? '#94a3b8' : inTrip ? PIN_COLORS[vehicle?.category] || '#0f766e' : '#0f766e',
          popup: `<b>${d.name}</b><br/>${vehicle?.make || ''} ${vehicle?.model || ''} · ${vehicle?.plate || ''}<br/>${d.status === 'offline' ? 'Desconectado' : d.status === 'on_trip' ? 'En viaje' : 'Disponible'}`,
        }
      })
      .concat(
        bookings
          .filter((b) => b.status === 'in_progress')
          .map((b) => ({ id: `trip-${b.id}`, type: 'pickup', position: b.driverPos || [b.from.lat, b.from.lng], label: b.id, popup: `<b>Viaje ${b.id}</b><br/>${b.from.name} → ${b.to.name}` })),
      )
  }, [drivers, vehicles, bookings])

  const recent = [...bookings]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 6)

  const exportReport = () => {
    downloadCSV('movego-panel-general.csv', [
      ['MOVEGO · Panel general (DEMO)'],
      ['Generado', formatDateTime(new Date().toISOString())],
      [],
      ['Métrica', 'Valor'],
      ['Ingresos históricos', revenue.toFixed(2)],
      ['Comisión plataforma', commission.toFixed(2)],
      ['Reservas totales', bookings.length],
      ['Viajes completados', completed.length],
      ['Clientes', customers.length],
      ['Conductores', drivers.length],
      ['Vehículos', vehicles.length],
      ['Verificaciones pendientes', pendingVerification.length],
      ['Tickets abiertos', openTickets.length],
      [],
      ['Datos ficticios sin validez fiscal.'],
    ])
    toast('Informe del panel descargado.', 'success')
  }

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-brand-100 bg-brand-50 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-brand-700">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" /> Panel general
            </span>
            <span className="text-[10.5px] text-ink-400">Madrid · {new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          </div>
          <h1 className="mt-2 text-[26px] font-extrabold tracking-[-0.04em] text-ink-950 sm:text-[32px]">Buenos días, Admin</h1>
          <p className="mt-1 text-[12.5px] text-ink-500">Resumen operativo y financiero de la plataforma de demostración.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-ink-200 bg-white p-0.5">
            {[7, 14, 30].map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={cn('rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold transition', range === r ? 'bg-navy-950 text-white' : 'text-ink-500 hover:text-ink-900')}
              >
                {r} días
              </button>
            ))}
          </div>
          <Button variant="secondary" icon={Download} onClick={exportReport}>Exportar</Button>
          <Button icon={Sparkles} onClick={() => navigate('/admin/gps')}>Ver mapa en vivo</Button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={`Ingresos (${range} días)`} value={money(rangeRevenue)} icon={Wallet} tone="green" trend={12.4} sub="vs. periodo anterior" />
        <StatCard label="Reservas del periodo" value={rangeBookings.length} icon={CalendarCheck} tone="brand" trend={8.1} sub={`${activeTrips.length} activas ahora`} />
        <StatCard label="Conductores en línea" value={`${onlineDrivers.length}/${drivers.length}`} icon={Car} tone="violet" sub="Flota simulada" />
        <StatCard label="Ticket medio" value={money(avgTicket)} icon={CircleDollarSign} tone="amber" sub="Sobre viajes completados" />
      </div>

      {pendingVerification.length > 0 && (
        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50/40 p-4 sm:flex-row sm:items-center">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-amber-600 shadow-sm"><BadgeCheck className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-bold text-amber-900">{pendingVerification.length} verificaciones pendientes de revisión</p>
            <p className="text-[10.5px] text-amber-700/70">Hay conductores y clientes esperando aprobación simulada de documentación.</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => navigate('/admin/soporte')}>Ver soporte</Button>
            <Button size="sm" onClick={() => navigate('/admin/verificacion')}>Revisar ahora</Button>
          </div>
        </div>
      )}

      <div className="mb-4 grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="card p-5">
          <CardHeader
            title="Ingresos y reservas"
            subtitle={`Evolución de los últimos ${range} días · datos simulados`}
            icon={TrendingUp}
            action={<Badge tone="green">{money(rangeRevenue)}</Badge>}
          />
          <div className="mt-4 flex flex-wrap gap-4 text-[10px]">
            <span className="flex items-center gap-1.5 text-ink-500"><span className="h-2 w-2 rounded-full bg-brand-600" /> Ingresos</span>
            <span className="flex items-center gap-1.5 text-ink-500"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Comisión</span>
          </div>
          <div className="mt-2">
            <RevenueAreaChart
              data={chartData}
              height={250}
              keys={[
                { key: 'ingresos', name: 'Ingresos', color: '#2563eb' },
                { key: 'comisiones', name: 'Comisiones', color: '#0f766e' },
              ]}
            />
          </div>
        </div>

        <div className="card p-5">
          <CardHeader title="Mix de categorías" subtitle="Reservas por tipo de servicio" icon={CarFront} />
          <div className="mt-2">
            <DonutChart
              data={categoryData}
              height={190}
              colors={categoryData.map((c) => c.color)}
              centerLabel="Reservas"
              centerValue={bookings.length}
            />
          </div>
          <div className="mt-2"><DonutLegend data={categoryData} colors={categoryData.map((c) => c.color)} /></div>
        </div>
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-[1.15fr_1fr]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
            <div>
              <h3 className="text-[13px] font-bold text-ink-900">Reservas recientes</h3>
              <p className="text-[10.5px] text-ink-400">Últimos movimientos de la demo</p>
            </div>
            <Link to="/admin/reservas" className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:text-brand-800">
              Ver todas <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-ink-50">
            {recent.map((b) => {
              const customer = customers.find((c) => c.id === b.customerId)
              const driver = drivers.find((d) => d.id === b.driverId)
              return (
                <button key={b.id} onClick={() => navigate('/admin/viajes')} className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-ink-50/60">
                  <Avatar name={customer?.name || 'Cliente'} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-[11.5px] font-semibold text-ink-800">
                      <span className="truncate">{customer?.name || 'Cliente'}</span>
                      <span className="shrink-0 text-[9.5px] font-normal text-ink-400">{b.id}</span>
                    </p>
                    <p className="truncate text-[10px] text-ink-400">{b.from.name} → {b.to.name} · {driver?.name || 'Sin asignar'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11.5px] font-bold text-ink-900">{money(b.fare)}</p>
                    <p className="text-[9px] text-ink-400">{relativeTime(b.createdAt)}</p>
                  </div>
                  <StatusBadge map={tripStatus} value={b.status} />
                </button>
              )
            })}
          </div>
        </div>

        <div className="card p-5">
          <CardHeader title="Actividad de la plataforma" subtitle="Reservas diarias" icon={CalendarCheck} />
          <div className="mt-3">
            <BookingsBarChart data={chartData} height={230} keys={[{ key: 'reservas', name: 'Reservas', color: '#7c3aed' }]} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1.2fr]">
        <div className="card p-5">
          <CardHeader
            title="Pendientes de revisión"
            subtitle="Tareas operativas abiertas"
            icon={CircleAlert}
            action={<Badge tone="amber">{pendingVerification.length + openTickets.length}</Badge>}
          />
          <div className="mt-3 space-y-2">
            {[
              { icon: BadgeCheck, label: 'Verificaciones documentales', value: pendingVerification.length, to: '/admin/verificacion', tone: 'bg-violet-50 text-violet-600' },
              { icon: LifeBuoy, label: 'Tickets de soporte abiertos', value: openTickets.length, to: '/admin/soporte', tone: 'bg-rose-50 text-rose-600' },
              { icon: HandCoins, label: 'Pagos a conductores pendientes', value: pendingPayouts.length, to: '/admin/pagos', tone: 'bg-amber-50 text-amber-600' },
              { icon: Wallet, label: 'Cobros en efectivo pendientes', value: pendingCollections.length, to: '/admin/cobros', tone: 'bg-emerald-50 text-emerald-600' },
              { icon: Video, label: 'Grabaciones por revisar', value: recordings.filter((r) => r.incident).length, to: '/admin/grabaciones', tone: 'bg-navy-100 text-navy-700' },
            ].map((item) => (
              <button key={item.label} onClick={() => navigate(item.to)} className="flex w-full items-center gap-3 rounded-xl border border-ink-100 p-3 text-left transition hover:border-ink-300 hover:bg-ink-50/60">
                <span className={cn('grid h-8 w-8 place-items-center rounded-lg', item.tone)}><item.icon className="h-4 w-4" /></span>
                <span className="flex-1 text-[11.5px] font-semibold text-ink-700">{item.label}</span>
                <span className="text-[13px] font-extrabold text-ink-900">{item.value}</span>
                <ChevronRight className="h-3.5 w-3.5 text-ink-300" />
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-ink-100 pt-3">
            {[
              ['Clientes', customers.length, '/admin/clientes'],
              ['Conductores', drivers.length, '/admin/conductores'],
              ['Vehículos', vehicles.length, '/admin/vehiculos'],
            ].map(([label, value, to]) => (
              <button key={label} onClick={() => navigate(to)} className="rounded-xl bg-ink-50 p-2.5 text-left transition hover:bg-ink-100">
                <p className="text-[15px] font-extrabold text-ink-950">{value}</p>
                <p className="text-[9.5px] text-ink-400">{label}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
            <div>
              <h3 className="flex items-center gap-1.5 text-[13px] font-bold text-ink-900"><MapPinned className="h-4 w-4 text-brand-600" /> Flota en vivo</h3>
              <p className="text-[10.5px] text-ink-400">Posiciones simuladas · {onlineDrivers.length} conductores activos</p>
            </div>
            <Link to="/admin/gps" className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:text-brand-800">
              Abrir GPS <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="relative">
            <MapView
              center={[40.418, -3.702]}
              zoom={13}
              markers={markers}
              className="h-[320px]"
            >
              <div className="absolute left-3 top-3 z-[400] rounded-full border border-white/70 bg-white/95 px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider text-ink-600 shadow-sm backdrop-blur">
                <span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> Actualización simulada
              </div>
              <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap gap-1.5">
                {[
                  ['Disponible', '#0f766e'],
                  ['En viaje', '#7c3aed'],
                  ['Desconectado', '#94a3b8'],
                ].map(([label, color]) => (
                  <span key={label} className="rounded-full border border-white/70 bg-white/95 px-2 py-1 text-[9px] font-semibold text-ink-600 shadow-sm backdrop-blur">
                    <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full" style={{ background: color }} /> {label}
                  </span>
                ))}
              </div>
            </MapView>
          </div>
          <div className="flex items-center justify-between border-t border-ink-100 px-4 py-2.5 text-[10px] text-ink-400">
            <span>{activeTrips.length} viajes activos · {vehicles.length} vehículos</span>
            <span className="inline-flex items-center gap-1"><Gauge className="h-3 w-3" /> Datos simulados</span>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600"><Users className="h-4 w-4" /></span>
            <div>
              <p className="text-[11.5px] font-bold text-ink-900">Top conductores</p>
              <p className="text-[9.5px] text-ink-400">Por valoración simulada</p>
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {[...drivers].sort((a, b) => b.rating - a.rating).slice(0, 4).map((d, i) => (
              <div key={d.id} className="flex items-center gap-2.5">
                <span className="w-3 text-[10px] font-bold text-ink-300">{i + 1}</span>
                <Avatar name={d.name} size={26} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-ink-800">{d.name}</p>
                  <p className="text-[9px] text-ink-400">{d.trips.toLocaleString('es-ES')} viajes</p>
                </div>
                <Rating value={d.rating} size={9} showValue />
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><Handshake className="h-4 w-4" /></span>
            <div>
              <p className="text-[11.5px] font-bold text-ink-900">Patrocinadores</p>
              <p className="text-[9.5px] text-ink-400">{sponsors.filter((s) => s.status === 'active').length} acuerdos activos</p>
            </div>
          </div>
          <p className="mt-3 text-[22px] font-extrabold text-ink-950">{money(sponsors.reduce((s, x) => s + (x.monthlyFee || 0), 0))}<span className="text-[10px] font-medium text-ink-400"> /mes</span></p>
          <div className="mt-2 space-y-1.5">
            {sponsors.slice(0, 3).map((s) => (
              <div key={s.id} className="flex items-center justify-between text-[10px]">
                <span className="truncate text-ink-500">{s.company}</span>
                <span className="font-semibold text-ink-800">{s.tier}</span>
              </div>
            ))}
          </div>
          <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => navigate('/admin/patrocinadores')}>Gestionar patrocinios</Button>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-50 text-violet-600"><ShieldCheck className="h-4 w-4" /></span>
            <div>
              <p className="text-[11.5px] font-bold text-ink-900">Salud de la plataforma</p>
              <p className="text-[9.5px] text-ink-400">Estado de la demo</p>
            </div>
          </div>
          <div className="mt-3 space-y-2.5">
            {[
              ['Verificaciones aprobadas', `${verificationRequests.filter((v) => v.status === 'approved').length}/${verificationRequests.length}`, 70],
              ['Reservas completadas', `${completed.length}/${bookings.length}`, bookings.length ? (completed.length / bookings.length) * 100 : 0],
              ['Tickets resueltos', `${tickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length}/${tickets.length}`, tickets.length ? (tickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length / tickets.length) * 100 : 0],
            ].map(([label, value, pct]) => (
              <div key={label}>
                <div className="flex items-center justify-between text-[10px] text-ink-500"><span>{label}</span><span className="font-semibold text-ink-800">{value}</span></div>
                <div className="mt-1"><ProgressBar value={pct / 100} /></div>
              </div>
            ))}
          </div>
          <p className="mt-3 inline-flex items-center gap-1 text-[9.5px] text-ink-400"><Check className="h-3 w-3 text-emerald-500" /> Sin incidencias críticas en la demo</p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 rounded-xl border border-ink-200 bg-white/60 p-3 text-[10px] text-ink-400 sm:flex-row sm:items-center sm:justify-between">
        <span>Los KPIs, importes y estados se calculan a partir de datos ficticios guardados en LocalStorage.</span>
        <button onClick={() => navigate('/admin/ajustes')} className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-800">
          Reiniciar la demo <ChevronRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  )
}
