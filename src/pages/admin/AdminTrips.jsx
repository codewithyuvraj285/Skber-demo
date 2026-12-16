import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  Gauge,
  MapPin,
  MapPinned,
  Route as RouteIcon,
  Star,
  TrendingUp,
  UserRound,
  Wallet,
  XCircle,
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
  paymentStatus,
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
  Select,
  StatCard,
  StatusBadge,
  Tabs,
} from '../../components/ui'
import MapView from '../../components/MapView'
import { RevenueAreaChart } from '../../components/Charts'

export default function AdminTrips() {
  const { bookings, customers, drivers, vehicles, recordings, toast } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [tab, setTab] = useState('completed')
  const [query, setQuery] = useState(params.get('q') || '')
  const [category, setCategory] = useState('all')
  const [selected, setSelected] = useState(null)

  const sorted = useMemo(
    () => [...bookings].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [bookings],
  )

  const filtered = useMemo(
    () =>
      sorted.filter((b) => {
        if (tab === 'completed' && b.status !== 'completed') return false
        if (tab === 'active' && !['searching', 'accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status)) return false
        if (tab === 'cancelled' && b.status !== 'cancelled') return false
        if (category !== 'all' && b.category !== category) return false
        if (query) {
          const q = query.toLowerCase()
          return `${b.id} ${b.from.name} ${b.to.name}`.toLowerCase().includes(q)
        }
        return true
      }),
    [sorted, tab, category, query],
  )

  const current = selected ? bookings.find((b) => b.id === selected) : null
  const currentCustomer = current ? customers.find((c) => c.id === current.customerId) : null
  const currentDriver = current ? drivers.find((d) => d.id === current.driverId) : null
  const currentVehicle = current ? vehicles.find((v) => v.id === current.vehicleId) : null
  const currentRecording = current ? recordings.find((r) => r.bookingId === current.id) : null

  const completed = bookings.filter((b) => b.status === 'completed')
  const revenue = completed.reduce((s, b) => s + b.fare, 0)
  const commission = completed.reduce((s, b) => s + b.commission, 0)
  const km = completed.reduce((s, b) => s + b.distanceKm, 0)
  const rated = completed.filter((b) => b.rating)
  const avgRating = rated.length ? rated.reduce((s, b) => s + b.rating, 0) / rated.length : 0

  const chartData = useMemo(
    () =>
      Array.from({ length: 7 }).map((_, i) => {
        const date = new Date()
        date.setDate(date.getDate() - (6 - i))
        const dayTrips = completed.filter((b) => new Date(b.completedAt || b.createdAt).toDateString() === date.toDateString())
        return {
          label: date.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''),
          viajes: dayTrips.length,
          ingresos: Math.round(dayTrips.reduce((s, b) => s + b.fare, 0)),
        }
      }),
    [completed],
  )

  const exportCsv = () => {
    downloadCSV('movego-viajes.csv', [
      ['MOVEGO · Viajes (DEMO)'],
      [],
      ['ID', 'Fecha', 'Cliente', 'Conductor', 'Origen', 'Destino', 'Distancia', 'Duración', 'Tarifa', 'Comisión', 'Estado', 'Valoración'],
      ...filtered.map((b) => [
        b.id,
        formatDateTime(b.createdAt),
        customers.find((c) => c.id === b.customerId)?.name || '—',
        drivers.find((d) => d.id === b.driverId)?.name || '—',
        b.from.name,
        b.to.name,
        b.distanceKm,
        b.durationMin,
        b.fare.toFixed(2),
        b.commission.toFixed(2),
        tripStatus[b.status]?.es || b.status,
        b.rating || '',
      ]),
      [],
      ['Datos ficticios sin validez fiscal.'],
    ])
    toast('Historial de viajes exportado.', 'success')
  }

  const exportReceipt = (b) => {
    downloadCSV(`movego-recibo-${b.id}.csv`, [
      ['MOVEGO · Recibo de viaje (DEMO)'],
      ['Documento sin validez fiscal.'],
      [],
      ['Viaje', b.id],
      ['Fecha', formatDateTime(b.completedAt || b.createdAt)],
      ['Cliente', customers.find((c) => c.id === b.customerId)?.name || '—'],
      ['Conductor', drivers.find((d) => d.id === b.driverId)?.name || '—'],
      ['Origen', `${b.from.name} · ${b.from.address}`],
      ['Destino', `${b.to.name} · ${b.to.address}`],
      ['Distancia', `${b.distanceKm} km`],
      ['Duración', `${b.durationMin} min`],
      ['Método de pago', paymentMethodLabel(b.paymentMethod)],
      [],
      ['Tarifa', b.fare.toFixed(2)],
      ['Comisión plataforma', b.commission.toFixed(2)],
      ['Ganancia conductor', b.driverEarning.toFixed(2)],
    ])
    toast('Recibo de demostración descargado.', 'success')
  }

  const columns = [
    {
      key: 'id',
      label: 'Viaje',
      sortable: true,
      render: (b) => (
        <div>
          <p className="font-bold text-ink-900">{b.id}</p>
          <p className="text-[10px] text-ink-400">{formatDate(b.createdAt)} · {categoryById(b.category).name.replace('MOVEGO ', '')}</p>
        </div>
      ),
    },
    {
      key: 'route',
      label: 'Trayecto',
      render: (b) => (
        <div className="min-w-[180px]">
          <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-800"><span className="h-1.5 w-1.5 rounded-full bg-brand-500" /> {b.from.name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-ink-500"><span className="h-1.5 w-1.5 rounded-full bg-navy-900" /> {b.to.name}</p>
        </div>
      ),
    },
    { key: 'customerId', label: 'Cliente', render: (b) => <span className="text-[11.5px] text-ink-600">{customers.find((c) => c.id === b.customerId)?.name || '—'}</span> },
    { key: 'driverId', label: 'Conductor', render: (b) => <span className="text-[11.5px] text-ink-600">{drivers.find((d) => d.id === b.driverId)?.name || '—'}</span> },
    { key: 'distanceKm', label: 'Km', sortable: true, render: (b) => <span className="text-[11.5px] text-ink-500">{b.distanceKm}</span> },
    { key: 'fare', label: 'Tarifa', sortable: true, render: (b) => <span className="font-bold text-ink-900">{money(b.fare)}</span> },
    {
      key: 'rating',
      label: 'Rating',
      sortable: true,
      render: (b) => b.rating ? (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-600"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{b.rating}</span>
      ) : <span className="text-[11px] text-ink-300">—</span>,
    },
    { key: 'status', label: 'Estado', sortable: true, render: (b) => <StatusBadge map={tripStatus} value={b.status} /> },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Viajes"
        subtitle="Historial completo de servicios, trazabilidad, importes y valoraciones de la demo."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Button icon={MapPinned} onClick={() => navigate('/admin/gps')}>Mapa en vivo</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Viajes completados" value={completed.length} icon={CheckCircle2} tone="green" sub={`${bookings.filter((b) => b.status === 'cancelled').length} cancelados`} />
        <StatCard label="Facturación" value={money(revenue)} icon={Wallet} tone="brand" sub="Tarifas simuladas" />
        <StatCard label="Comisión plataforma" value={money(commission)} icon={TrendingUp} tone="teal" sub="20 % por defecto" />
        <StatCard label="Valoración media" value={avgRating ? avgRating.toFixed(2).replace('.', ',') : '—'} icon={Star} tone="amber" sub={`${rated.length} viajes valorados`} />
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[13px] font-bold text-ink-900">Viajes e ingresos · 7 días</h2>
              <p className="text-[10.5px] text-ink-400">Datos simulados de la operación</p>
            </div>
            <Badge tone="green">{money(chartData.reduce((s, d) => s + d.ingresos, 0))}</Badge>
          </div>
          <div className="mt-3">
            <RevenueAreaChart
              data={chartData}
              height={210}
              keys={[
                { key: 'ingresos', name: 'Ingresos', color: '#2563eb' },
                { key: 'viajes', name: 'Viajes', color: '#0f766e' },
              ]}
            />
          </div>
        </div>
        <div className="card p-5">
          <h2 className="text-[13px] font-bold text-ink-900">Resumen operativo</h2>
          <p className="text-[10.5px] text-ink-400">Indicadores de la flota</p>
          <div className="mt-3 space-y-3">
            {[
              { label: 'Distancia total recorrida', value: `${km.toFixed(0)} km`, icon: Gauge, tone: 'bg-brand-50 text-brand-600' },
              { label: 'Duración media', value: `${Math.round(completed.reduce((s, b) => s + b.durationMin, 0) / Math.max(1, completed.length))} min`, icon: Clock3, tone: 'bg-violet-50 text-violet-600' },
              { label: 'Ticket medio', value: money(revenue / Math.max(1, completed.length)), icon: Wallet, tone: 'bg-emerald-50 text-emerald-600' },
              { label: 'Grabaciones generadas', value: recordings.length, icon: Camera, tone: 'bg-amber-50 text-amber-600' },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-3">
                <span className={cn('grid h-8 w-8 place-items-center rounded-lg', s.tone)}><s.icon className="h-4 w-4" /></span>
                <span className="flex-1 text-[11.5px] text-ink-600">{s.label}</span>
                <span className="text-[12px] font-bold text-ink-900">{s.value}</span>
              </div>
            ))}
          </div>
          <Button variant="ghost" size="sm" className="mt-3 w-full" icon={Camera} onClick={() => navigate('/admin/grabaciones')}>Ver grabaciones</Button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'completed', label: 'Completados', count: completed.length },
              { id: 'active', label: 'Activos', count: bookings.filter((b) => ['searching', 'accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status)).length },
              { id: 'cancelled', label: 'Cancelados', count: bookings.filter((b) => b.status === 'cancelled').length },
              { id: 'all', label: 'Todos', count: bookings.length },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select value={category} onChange={(e) => setCategory(e.target.value)} className="!h-9 !py-1.5 sm:w-40">
              <option value="all">Todas las categorías</option>
              {['lite', 'comfort', 'xl', 'premium', 'moto'].map((c) => <option key={c} value={c}>{categoryById(c).name}</option>)}
            </Select>
            <SearchInput value={query} onChange={setQuery} placeholder="ID de viaje o destino…" className="sm:w-64" />
          </div>
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={9}
          initialSort={{ key: 'id', dir: 'desc' }}
          onRowClick={(b) => setSelected(b.id)}
          empty={<EmptyState icon={RouteIcon} title="Sin viajes" description="Ajusta los filtros para ver otros servicios." />}
        />
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current ? `Viaje ${current.id}` : ''}
        subtitle={current ? `${formatDateTime(current.createdAt)} · ${categoryById(current.category).name}` : ''}
        width="max-w-2xl"
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" icon={Download} onClick={() => exportReceipt(current)}>Descargar recibo</Button>
              <Button variant="secondary" size="sm" icon={MapPinned} onClick={() => navigate(`/admin/gps?q=${current.id}`)}>Seguimiento GPS</Button>
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge map={tripStatus} value={current.status} />
              <StatusBadge map={paymentStatus} value={current.paymentStatus} />
              <Badge tone="slate">{categoryById(current.category).name}</Badge>
              {current.disputed && <Badge tone="red">En disputa</Badge>}
            </div>

            <div className="overflow-hidden rounded-2xl border border-ink-200">
              <MapView
                center={[current.from.lat, current.from.lng]}
                zoom={13}
                routes={[{ coords: current.route, color: '#2563eb', weight: 4 }]}
                markers={[
                  { id: 'a', type: 'pickup', position: [current.from.lat, current.from.lng], label: current.from.name },
                  { id: 'b', type: 'destination', position: [current.to.lat, current.to.lng], label: current.to.name },
                ]}
                fitKey={`admin-trip-${current.id}`}
                className="h-48"
                interactive={false}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-ink-100 p-3">
                <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Cliente</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <Avatar name={currentCustomer?.name || 'Cliente'} size={30} />
                  <div className="min-w-0"><p className="truncate text-[11.5px] font-semibold text-ink-800">{currentCustomer?.name || '—'}</p><p className="text-[10px] text-ink-400">{currentCustomer?.email || '—'}</p></div>
                </div>
              </div>
              <div className="rounded-xl border border-ink-100 p-3">
                <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Conductor</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <Avatar name={currentDriver?.name || 'Sin asignar'} size={30} />
                  <div className="min-w-0"><p className="truncate text-[11.5px] font-semibold text-ink-800">{currentDriver?.name || 'Sin asignar'}</p><p className="text-[10px] text-ink-400">{currentVehicle ? `${currentVehicle.make} ${currentVehicle.model} · ${currentVehicle.plate}` : 'Sin vehículo'}</p></div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ['Distancia', `${current.distanceKm} km`],
                ['Duración', `${current.durationMin} min`],
                ['Tarifa', money(current.fare)],
                ['Comisión', money(current.commission)],
                ['Ganancia conductor', money(current.driverEarning)],
                ['Método', paymentMethodLabel(current.paymentMethod)],
                ['Rating', current.rating ? `${current.rating} / 5` : '—'],
                ['Grabación', currentRecording ? currentRecording.id : 'No disponible'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-ink-50 p-2.5">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">{k}</p>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-ink-800">{v}</p>
                </div>
              ))}
            </div>

            {current.review && (
              <div className="rounded-xl bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800">
                <span className="font-bold">{current.rating}★</span> “{current.review}”
              </div>
            )}

            {current.cancelReason && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-[10.5px] leading-relaxed text-red-700">
                <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {current.cancelReason}
              </div>
            )}

            <div className="rounded-xl border border-ink-100 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Trazabilidad</p>
              <div className="mt-2 space-y-1.5 text-[10.5px] text-ink-500">
                {[
                  ['Reserva creada', current.createdAt, Clock3],
                  ['Conductor asignado', current.acceptedAt, UserRound],
                  ['Viaje iniciado', current.startedAt, MapPin],
                  ['Viaje completado', current.completedAt, CheckCircle2],
                ].map(([label, at, Icon]) => (
                  <p key={label} className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5"><Icon className="h-3 w-3" /> {label}</span>
                    <span className="font-semibold text-ink-700">{formatDateTime(at)}</span>
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
