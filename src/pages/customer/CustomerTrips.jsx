import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  CarFront,
  ChevronRight,
  Download,
  Filter,
  MapPin,
  Receipt,
  RotateCcw,
  Route as RouteIcon,
  Search,
  Star,
  Wallet,
  XCircle,
  Clock3,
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
  Rating,
  SearchInput,
  StatusBadge,
  Tabs,
} from '../../components/ui'
import MapView from '../../components/MapView'

export default function CustomerTrips() {
  const { session, customers, bookings, drivers, vehicles, createBooking, toast } = useApp()
  const navigate = useNavigate()
  const customer = customers.find((c) => c.id === session.customerId) || customers[0]
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)

  const myBookings = useMemo(
    () =>
      bookings
        .filter((b) => b.customerId === customer?.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [bookings, customer],
  )
  const filtered = myBookings.filter((b) => {
    if (tab === 'completed' && b.status !== 'completed') return false
    if (tab === 'cancelled' && b.status !== 'cancelled') return false
    if (tab === 'active' && !['searching', 'accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status)) return false
    if (query) {
      const q = query.toLowerCase()
      return `${b.id} ${b.from.name} ${b.to.name} ${b.to.address}`.toLowerCase().includes(q)
    }
    return true
  })

  const spent = myBookings.filter((b) => b.status === 'completed').reduce((sum, b) => sum + b.fare, 0)
  const avg = myBookings.filter((b) => b.status === 'completed').length
    ? spent / myBookings.filter((b) => b.status === 'completed').length
    : 0
  const km = myBookings.filter((b) => b.status === 'completed').reduce((sum, b) => sum + b.distanceKm, 0)
  const rows = filtered.map((b) => ({
    ...b,
    driverName: drivers.find((d) => d.id === b.driverId)?.name || '—',
    vehiclePlate: vehicles.find((v) => v.id === b.vehicleId)?.plate || '—',
  }))
  const activeCount = myBookings.filter((b) => ['searching', 'accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status)).length

  const rebook = (b, close) => {
    const booking = createBooking({
      customerId: customer.id,
      from: b.from,
      to: b.to,
      category: b.category,
      paymentMethod: b.paymentMethod,
      note: 'Repetición de un viaje anterior (demo)',
    })
    toast('Viaje repetido. Buscando conductor…', 'success', 'Reserva creada')
    close?.()
    navigate(`/cliente/viaje/${booking.id}`)
  }

  const receipt = (b) => {
    const driver = drivers.find((d) => d.id === b.driverId)
    const vehicle = vehicles.find((v) => v.id === b.vehicleId)
    downloadCSV(`movego-recibo-${b.id}.csv`, [
      ['MOVEGO · Recibo de viaje (DEMO)'],
      ['ID', b.id],
      ['Fecha', formatDateTime(b.completedAt || b.createdAt)],
      ['Cliente', customer?.name],
      ['Conductor', driver?.name || '—'],
      ['Vehículo', `${vehicle?.make || ''} ${vehicle?.model || ''} · ${vehicle?.plate || ''}`],
      ['Origen', `${b.from.name} — ${b.from.address}`],
      ['Destino', `${b.to.name} — ${b.to.address}`],
      ['Distancia', `${b.distanceKm} km`],
      ['Duración', `${b.durationMin} min`],
      ['Importe', `${b.fare.toFixed(2)} €`],
      ['Pago', `${paymentMethodLabel(b.paymentMethod)} · ${b.paymentStatus}`],
      ['Documento no válido fiscalmente. Generado en modo demo.'],
    ])
    toast('Recibo descargado.', 'success')
  }

  const columns = [
    {
      key: 'id',
      label: 'Viaje',
      sortable: true,
      render: (b) => (
        <div>
          <p className="font-bold text-ink-900">{b.id}</p>
          <p className="mt-0.5 text-[10.5px] text-ink-400">{formatDate(b.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'route',
      label: 'Ruta',
      render: (b) => (
        <div className="min-w-[180px]">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-800">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" /> {b.from.name}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-500">
            <span className="h-1.5 w-1.5 rounded-full bg-navy-900" /> {b.to.name}
          </p>
        </div>
      ),
    },
    { key: 'driverName', label: 'Conductor', render: (b) => <span className="text-[12px]">{b.driverName}</span> },
    {
      key: 'fare',
      label: 'Importe',
      sortable: true,
      render: (b) => <span className="font-bold text-ink-900">{money(b.fare)}</span>,
    },
    {
      key: 'status',
      label: 'Estado',
      sortable: true,
      render: (b) => <StatusBadge map={tripStatus} value={b.status} />,
    },
    {
      key: 'rating',
      label: 'Valoración',
      render: (b) => (b.rating ? <Rating value={b.rating} size={11} showValue={false} /> : <span className="text-[11px] text-ink-300">—</span>),
    },
    {
      key: 'actions',
      label: '',
      render: (b) => <ChevronRight className="h-4 w-4 text-ink-300" />,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Mis viajes"
        subtitle="Historial completo de tus reservas, recibos y valoraciones en la demo."
        actions={
          <Button icon={RouteIcon} onClick={() => navigate('/cliente')}>Pedir un viaje</Button>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Viajes completados', value: myBookings.filter((b) => b.status === 'completed').length, icon: RouteIcon, tone: 'text-brand-600 bg-brand-50' },
          { label: 'Gasto acumulado', value: money(spent), icon: Wallet, tone: 'text-emerald-600 bg-emerald-50' },
          { label: 'Media por viaje', value: money(avg), icon: Receipt, tone: 'text-violet-600 bg-violet-50' },
          { label: 'Kilómetros', value: `${km.toFixed(1)} km`, icon: MapPin, tone: 'text-amber-600 bg-amber-50' },
        ].map((s) => (
          <div key={s.label} className="card p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-semibold text-ink-500">{s.label}</p>
              <span className={cn('grid h-7 w-7 place-items-center rounded-lg', s.tone)}><s.icon className="h-3.5 w-3.5" /></span>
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
              { id: 'completed', label: 'Completados', count: myBookings.filter((b) => b.status === 'completed').length },
              { id: 'active', label: 'Activos', count: activeCount },
              { id: 'cancelled', label: 'Cancelados', count: myBookings.filter((b) => b.status === 'cancelled').length },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Buscar viaje o destino…" className="sm:w-64" />
        </div>
        <DataTable
          columns={columns}
          data={rows}
          onRowClick={(b) => setSelected(b)}
          pageSize={7}
          initialSort={{ key: 'id', dir: 'desc' }}
          empty={
            <EmptyState
              icon={RouteIcon}
              title="Todavía no hay viajes aquí"
              description="Cuando reserves y completes un viaje aparecerá en tu historial."
              action={<Button size="sm" onClick={() => navigate('/cliente')}>Solicitar un viaje</Button>}
            />
          }
        />
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-ink-200 bg-white/60 p-3 text-[10.5px] leading-relaxed text-ink-400">
        <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Todos los viajes, importes y valoraciones de esta sección son ficticios y se guardan en este navegador. Los recibos son documentos de demostración no válidos fiscalmente.
      </div>

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Viaje ${selected.id}` : ''}
        subtitle={selected ? `${formatDateTime(selected.createdAt)} · ${categoryById(selected.category).name}` : ''}
        footer={
          selected && (
            <div className="flex flex-wrap justify-end gap-2">
              {selected.status === 'completed' && (
                <Button variant="secondary" icon={Download} onClick={() => receipt(selected)}>Recibo</Button>
              )}
              <Button icon={RotateCcw} onClick={() => rebook(selected, () => setSelected(null))}>Repetir viaje</Button>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <StatusBadge map={tripStatus} value={selected.status} />
              <Badge tone={selected.paymentStatus === 'completed' ? 'green' : 'amber'}>
                {selected.paymentStatus === 'completed' ? 'Pagado' : selected.paymentStatus === 'refunded' ? 'Reembolsado' : 'Pago pendiente'}
              </Badge>
              {selected.rating && <Rating value={selected.rating} size={11} />}
            </div>
            <div className="overflow-hidden rounded-2xl border border-ink-200">
              <MapView
                center={[selected.from.lat, selected.from.lng]}
                zoom={13}
                routes={[{ coords: selected.route, color: selected.status === 'completed' ? '#0f766e' : '#94a3b8', weight: 4 }]}
                markers={[
                  { id: 'a', type: 'pickup', position: [selected.from.lat, selected.from.lng], label: selected.from.name },
                  { id: 'b', type: 'destination', position: [selected.to.lat, selected.to.lng], label: selected.to.name },
                ]}
                fitKey={`drawer-${selected.id}`}
                className="h-52"
                interactive={false}
              />
            </div>
            <div className="space-y-2.5">
              <div className="flex gap-2.5">
                <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-[8px] font-bold text-white">A</span>
                <div><p className="text-[12px] font-semibold text-ink-800">{selected.from.name}</p><p className="text-[10.5px] text-ink-400">{selected.from.address}</p></div>
              </div>
              <div className="ml-[9px] h-3 w-px bg-ink-200" />
              <div className="flex gap-2.5">
                <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-navy-950 text-[8px] font-bold text-white">B</span>
                <div><p className="text-[12px] font-semibold text-ink-800">{selected.to.name}</p><p className="text-[10.5px] text-ink-400">{selected.to.address}</p></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['Distancia', `${selected.distanceKm} km`],
                ['Duración', `${selected.durationMin} min`],
                ['Método', paymentMethodLabel(selected.paymentMethod)],
                ['Importe', money(selected.fare)],
                ['Conductor', drivers.find((d) => d.id === selected.driverId)?.name || '—'],
                ['Vehículo', vehicles.find((v) => v.id === selected.vehicleId)?.plate || '—'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-ink-50 p-2.5">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">{k}</p>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-ink-800">{v}</p>
                </div>
              ))}
            </div>
            {selected.review && (
              <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3">
                <p className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-amber-700"><Star className="h-3 w-3 fill-amber-400 text-amber-400" /> Tu reseña</p>
                <p className="mt-1 text-[11.5px] italic text-ink-600">“{selected.review}”</p>
              </div>
            )}
            {selected.status === 'cancelled' && (
              <div className="flex gap-2 rounded-xl bg-red-50 p-3 text-[11px] text-red-700">
                <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <p>{selected.cancelReason || 'Viaje cancelado.'}</p>
              </div>
            )}
            {['in_progress', 'accepted', 'arriving', 'arrived', 'searching'].includes(selected.status) && (
              <Button className="w-full" onClick={() => navigate(`/cliente/viaje/${selected.id}`)}>Ver seguimiento en directo</Button>
            )}
          </div>
        )}
      </Drawer>
    </div>
  )
}
