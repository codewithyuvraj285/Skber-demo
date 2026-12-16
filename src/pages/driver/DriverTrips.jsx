import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  Camera,
  CarFront,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  MapPin,
  MessageSquare,
  Navigation,
  Route as RouteIcon,
  Search,
  Star,
  Wallet,
  X,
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
  statusLabel,
  tripStatus,
} from '../../lib/utils'
import {
  Avatar,
  Badge,
  Button,
  DataTable,
  Drawer,
  EmptyState,
  PageHeader,
  SearchInput,
  StatusBadge,
  Tabs,
} from '../../components/ui'
import MapView from '../../components/MapView'
import { ChatDrawer } from '../../components/Chat'

export default function DriverTrips() {
  const {
    session,
    drivers,
    bookings,
    customers,
    vehicles,
    driverArrived,
    startBooking,
    completeBooking,
    advanceBooking,
    toast,
  } = useApp()
  const navigate = useNavigate()
  const driver = drivers.find((d) => d.id === session.driverId) || drivers[0]
  const vehicle = vehicles.find((v) => v.id === driver?.vehicleId)
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [chatOpen, setChatOpen] = useState(false)

  const myBookings = useMemo(
    () =>
      bookings
        .filter((b) => b.driverId === driver?.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [bookings, driver],
  )
  const rows = myBookings.filter((b) => {
    if (tab === 'completed' && b.status !== 'completed') return false
    if (tab === 'cancelled' && b.status !== 'cancelled') return false
    if (tab === 'active' && !['accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status)) return false
    if (query) {
      const q = query.toLowerCase()
      return `${b.id} ${b.from.name} ${b.to.name} ${b.to.address}`.toLowerCase().includes(q)
    }
    return true
  })

  const completed = myBookings.filter((b) => b.status === 'completed')
  const earned = completed.reduce((s, b) => s + (b.driverEarning || b.fare * 0.8), 0)
  const km = completed.reduce((s, b) => s + b.distanceKm, 0)
  const avgRating = completed.filter((b) => b.rating).length
    ? completed.filter((b) => b.rating).reduce((s, b) => s + b.rating, 0) / completed.filter((b) => b.rating).length
    : 0

  const current = selected ? myBookings.find((b) => b.id === selected) : null
  const customer = current ? customers.find((c) => c.id === current.customerId) : null

  const exportCsv = () => {
    downloadCSV('movego-conductor-viajes.csv', [
      ['MOVEGO · Viajes del conductor (DEMO)'],
      ['Conductor', driver?.name],
      ['Vehículo', `${vehicle?.make || ''} ${vehicle?.model || ''} · ${vehicle?.plate || ''}`],
      [],
      ['ID', 'Fecha', 'Origen', 'Destino', 'Cliente', 'Categoría', 'Estado', 'Importe', 'Ganancia'],
      ...myBookings.map((b) => [
        b.id,
        formatDateTime(b.createdAt),
        b.from.name,
        b.to.name,
        customers.find((c) => c.id === b.customerId)?.name || '—',
        categoryById(b.category).name,
        statusLabel(tripStatus, b.status),
        b.fare.toFixed(2),
        (b.driverEarning || b.fare * 0.8).toFixed(2),
      ]),
      [],
      ['Documento de demostración sin validez fiscal.'],
    ])
    toast('Historial exportado en CSV.', 'success')
  }

  const columns = [
    {
      key: 'id',
      label: 'Viaje',
      sortable: true,
      render: (b) => (
        <div>
          <p className="font-bold text-ink-900">{b.id}</p>
          <p className="mt-0.5 text-[10.5px] text-ink-400">{formatDate(b.createdAt)} · {categoryById(b.category).name.replace('MOVEGO ', '')}</p>
        </div>
      ),
    },
    {
      key: 'route',
      label: 'Ruta',
      render: (b) => (
        <div className="min-w-[170px]">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-800"><span className="h-1.5 w-1.5 rounded-full bg-brand-500" /> {b.from.name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-500"><span className="h-1.5 w-1.5 rounded-full bg-navy-900" /> {b.to.name}</p>
        </div>
      ),
    },
    {
      key: 'customer',
      label: 'Cliente',
      render: (b) => <span className="text-[12px] text-ink-600">{customers.find((c) => c.id === b.customerId)?.name || '—'}</span>,
    },
    { key: 'distanceKm', label: 'Distancia', sortable: true, render: (b) => <span className="text-[11.5px] text-ink-500">{b.distanceKm} km</span> },
    {
      key: 'driverEarning',
      label: 'Ganancia',
      sortable: true,
      render: (b) => <span className="font-bold text-emerald-600">{money(b.driverEarning || b.fare * 0.8)}</span>,
    },
    { key: 'status', label: 'Estado', sortable: true, render: (b) => <StatusBadge map={tripStatus} value={b.status} /> },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Mis viajes"
        subtitle="Todos los servicios asignados a tu cuenta de conductor en la demo."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar CSV</Button>
            <Button icon={RouteIcon} onClick={() => navigate('/conductor')}>Ir al panel</Button>
          </div>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Viajes completados', value: completed.length, icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-600' },
          { label: 'Ganancias netas', value: money(earned), icon: Wallet, cls: 'bg-brand-50 text-brand-600' },
          { label: 'Kilómetros', value: `${km.toFixed(0)} km`, icon: MapPin, cls: 'bg-violet-50 text-violet-600' },
          { label: 'Valoración media', value: avgRating ? avgRating.toFixed(2).replace('.', ',') : '—', icon: Star, cls: 'bg-amber-50 text-amber-600' },
        ].map((s) => (
          <div key={s.label} className="card p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-semibold text-ink-500">{s.label}</p>
              <span className={cn('grid h-7 w-7 place-items-center rounded-lg', s.cls)}><s.icon className="h-3.5 w-3.5" /></span>
            </div>
            <p className="mt-2 text-[20px] font-extrabold tracking-tight text-ink-950">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'all', label: 'Todos', count: myBookings.length },
              { id: 'completed', label: 'Completados', count: completed.length },
              { id: 'active', label: 'Activos', count: myBookings.filter((b) => ['accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status)).length },
              { id: 'cancelled', label: 'Cancelados', count: myBookings.filter((b) => b.status === 'cancelled').length },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Buscar viaje o destino…" className="sm:w-64" />
        </div>
        <DataTable
          columns={columns}
          data={rows}
          onRowClick={(b) => setSelected(b.id)}
          pageSize={7}
          initialSort={{ key: 'id', dir: 'desc' }}
          empty={<EmptyState icon={RouteIcon} title="Sin viajes en esta vista" description="Los viajes aceptados y completados aparecerán aquí." />}
        />
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[10px] text-ink-400">
        <CalendarDays className="mt-0.5 h-3 w-3 shrink-0" />
        Los importes de esta sección son ganancias netas simuladas (tarifa menos comisión del 20 %). No se realiza ninguna transferencia real.
      </p>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current ? `Viaje ${current.id}` : ''}
        subtitle={current ? `${formatDateTime(current.createdAt)} · ${categoryById(current.category).name}` : ''}
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              {['accepted', 'arriving'].includes(current.status) && (
                <Button size="sm" icon={MapPin} onClick={() => { driverArrived(current.id); setSelected(null) }}>He llegado</Button>
              )}
              {current.status === 'arrived' && (
                <Button size="sm" icon={Navigation} onClick={() => { startBooking(current.id); setSelected(null) }}>Iniciar viaje</Button>
              )}
              {current.status === 'in_progress' && (
                <Button size="sm" variant="success" icon={Check} onClick={() => { completeBooking(current.id); setSelected(null) }}>Completar viaje</Button>
              )}
              {['accepted', 'arriving', 'arrived', 'in_progress'].includes(current.status) && (
                <Button size="sm" variant="secondary" icon={MessageSquare} onClick={() => setChatOpen(true)}>Chat con el cliente</Button>
              )}
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge map={tripStatus} value={current.status} />
              <Badge tone={current.paymentStatus === 'completed' ? 'green' : 'amber'}>{paymentMethodLabel(current.paymentMethod)}</Badge>
              {current.rating && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-600">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {current.rating}
                </span>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-ink-200">
              <MapView
                center={[current.from.lat, current.from.lng]}
                zoom={13}
                routes={[{ coords: current.route, color: current.status === 'completed' ? '#0f766e' : '#2563eb', weight: 4 }]}
                markers={[
                  { id: 'a', type: 'pickup', position: [current.from.lat, current.from.lng], label: current.from.name },
                  { id: 'b', type: 'destination', position: [current.to.lat, current.to.lng], label: current.to.name },
                  ...(current.driverPos ? [{ id: 'd', type: 'driver', position: current.driverPos, label: 'Vehículo' }] : []),
                ]}
                fitKey={`driver-drawer-${current.id}`}
                className="h-48"
                interactive={false}
              />
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-ink-100 p-3">
              <Avatar name={customer?.name || 'Cliente'} size={36} />
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-bold text-ink-900">{customer?.name || 'Cliente'}</p>
                <p className="text-[10px] text-ink-400">{customer?.phone} · {customer?.rating ? `${customer.rating} ★` : 'Sin valoraciones'}</p>
              </div>
              <Button size="sm" variant="secondary" icon={MessageSquare} onClick={() => setChatOpen(true)}>Chat</Button>
            </div>

            <div className="space-y-2.5">
              <div className="flex gap-2.5">
                <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-[8px] font-bold text-white">A</span>
                <div><p className="text-[12px] font-semibold text-ink-800">{current.from.name}</p><p className="text-[10.5px] text-ink-400">{current.from.address}</p></div>
              </div>
              <div className="ml-[9px] h-3 w-px bg-ink-200" />
              <div className="flex gap-2.5">
                <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-navy-950 text-[8px] font-bold text-white">B</span>
                <div><p className="text-[12px] font-semibold text-ink-800">{current.to.name}</p><p className="text-[10.5px] text-ink-400">{current.to.address}</p></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                ['Distancia', `${current.distanceKm} km`],
                ['Duración', `${current.durationMin} min`],
                ['Tarifa', money(current.fare)],
                ['Comisión', `${current.commissionRate || 20} %`],
                ['Tu ganancia', money(current.driverEarning || current.fare * 0.8)],
                ['Pago', paymentMethodLabel(current.paymentMethod)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-ink-50 p-2.5">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">{k}</p>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-ink-800">{v}</p>
                </div>
              ))}
            </div>

            {current.status === 'in_progress' && (
              <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 p-3">
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-emerald-800">
                  <span>Progreso simulado</span>
                  <span>{Math.round((current.progress || 0) * 100)}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(current.progress || 0) * 100}%` }} />
                </div>
                <Button size="sm" variant="secondary" className="mt-2" onClick={() => advanceBooking(current.id, 0.15)}>Avanzar 15%</Button>
              </div>
            )}

            <div className="flex items-center gap-2 rounded-xl bg-ink-50 p-2.5 text-[10px] text-ink-500">
              <Camera className="h-3.5 w-3.5 shrink-0" />
              Grabación de cabina simulada {current.status === 'completed' ? 'disponible 30 días' : 'activa durante el viaje'}.
            </div>
          </div>
        )}
      </Drawer>

      <ChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        bookingId={current?.id}
        role="driver"
        partnerName={customer?.name || 'Cliente'}
      />
    </div>
  )
}
