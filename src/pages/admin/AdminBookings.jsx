import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Ban,
  CalendarCheck,
  Check,
  ChevronRight,
  Clock3,
  Download,
  MapPinned,
  Navigation,
  Plus,
  Route as RouteIcon,
  Star,
  UserRound,
  Wallet,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PLACES } from '../../lib/places'
import {
  categoryById,
  downloadCSV,
  formatDate,
  formatDateTime,
  money,
  paymentMethodLabel,
  tripStatus,
} from '../../lib/utils'
import {
  Avatar,
  Badge,
  Button,
  ConfirmModal,
  DataTable,
  Drawer,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Select,
  StatCard,
  StatusBadge,
  Tabs,
} from '../../components/ui'
import MapView from '../../components/MapView'

const PLACE_OPTIONS = PLACES.map((p) => ({ id: p.id, label: `${p.name} · ${p.zone}` }))

export default function AdminBookings() {
  const { bookings, customers, drivers, vehicles, createBooking, acceptBooking, cancelBooking, toast } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState(params.get('q') || '')
  const [selected, setSelected] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [assignTarget, setAssignTarget] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [assignDriverId, setAssignDriverId] = useState('')
  const [form, setForm] = useState({
    customerId: 'c1',
    from: 'sol',
    to: 'atocha',
    category: 'comfort',
    paymentMethod: 'card',
    note: '',
  })
  const [error, setError] = useState('')

  const sorted = useMemo(
    () => [...bookings].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [bookings],
  )

  const filtered = useMemo(
    () =>
      sorted.filter((b) => {
        if (tab === 'active' && !['searching', 'accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status)) return false
        if (tab === 'completed' && b.status !== 'completed') return false
        if (tab === 'cancelled' && b.status !== 'cancelled') return false
        if (query) {
          const q = query.toLowerCase()
          const customer = customers.find((c) => c.id === b.customerId)
          const driver = drivers.find((d) => d.id === b.driverId)
          return `${b.id} ${b.from.name} ${b.to.name} ${customer?.name || ''} ${driver?.name || ''}`.toLowerCase().includes(q)
        }
        return true
      }),
    [sorted, tab, query, customers, drivers],
  )

  const current = selected ? bookings.find((b) => b.id === selected) : null
  const currentCustomer = current ? customers.find((c) => c.id === current.customerId) : null
  const currentDriver = current ? drivers.find((d) => d.id === current.driverId) : null
  const currentVehicle = current ? vehicles.find((v) => v.id === current.vehicleId) : null
  const assignCustomer = assignTarget ? customers.find((c) => c.id === assignTarget.customerId) : null

  const active = bookings.filter((b) => ['searching', 'accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status))
  const completed = bookings.filter((b) => b.status === 'completed')
  const revenue = completed.reduce((s, b) => s + b.fare, 0)

  const eligibleDrivers = assignTarget
    ? drivers.filter(
        (d) =>
          d.verification === 'approved' &&
          d.status === 'online' &&
          !bookings.some(
            (b) =>
              b.id !== assignTarget.id &&
              b.driverId === d.id &&
              ['accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status),
          ),
      )
    : []

  const openAssign = (b) => {
    setAssignTarget(b)
    setAssignDriverId(eligibleDrivers[0]?.id || drivers.find((d) => d.verification === 'approved')?.id || '')
    setSelected(null)
  }

  const create = () => {
    if (form.from === form.to) {
      setError('El origen y el destino deben ser diferentes.')
      return
    }
    const from = PLACES.find((p) => p.id === form.from)
    const to = PLACES.find((p) => p.id === form.to)
    createBooking({
      customerId: form.customerId,
      from,
      to,
      category: form.category,
      paymentMethod: form.paymentMethod,
      note: form.note,
    })
    setCreateOpen(false)
    setError('')
    toast('Reserva creada. La simulación buscará conductor.', 'success', 'Nueva reserva')
  }

  const exportCsv = () => {
    downloadCSV('movego-reservas.csv', [
      ['MOVEGO · Reservas (DEMO)'],
      [],
      ['ID', 'Fecha', 'Cliente', 'Conductor', 'Origen', 'Destino', 'Categoría', 'Estado', 'Importe', 'Pago'],
      ...filtered.map((b) => [
        b.id,
        formatDateTime(b.createdAt),
        customers.find((c) => c.id === b.customerId)?.name || '—',
        drivers.find((d) => d.id === b.driverId)?.name || 'Sin asignar',
        b.from.name,
        b.to.name,
        categoryById(b.category).name,
        tripStatus[b.status]?.es || b.status,
        b.fare.toFixed(2),
        b.paymentMethod,
      ]),
      [],
      ['Datos ficticios sin validez fiscal.'],
    ])
    toast('Reservas exportadas.', 'success')
  }

  const columns = [
    {
      key: 'id',
      label: 'Reserva',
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
      label: 'Ruta',
      render: (b) => (
        <div className="min-w-[180px]">
          <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-800"><span className="h-1.5 w-1.5 rounded-full bg-brand-500" /> {b.from.name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-ink-500"><span className="h-1.5 w-1.5 rounded-full bg-navy-900" /> {b.to.name}</p>
        </div>
      ),
    },
    {
      key: 'customerId',
      label: 'Cliente',
      render: (b) => <span className="text-[11.5px] text-ink-600">{customers.find((c) => c.id === b.customerId)?.name || '—'}</span>,
    },
    {
      key: 'driverId',
      label: 'Conductor',
      render: (b) => <span className="text-[11.5px] text-ink-600">{drivers.find((d) => d.id === b.driverId)?.name || 'Sin asignar'}</span>,
    },
    { key: 'fare', label: 'Importe', sortable: true, render: (b) => <span className="font-bold text-ink-900">{money(b.fare)}</span> },
    { key: 'status', label: 'Estado', sortable: true, render: (b) => <StatusBadge map={tripStatus} value={b.status} /> },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Reservas"
        subtitle="Todas las solicitudes de viaje de la plataforma, con asignación manual y cancelación simulada."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Button icon={Plus} onClick={() => { setError(''); setCreateOpen(true) }}>Nueva reserva</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Reservas totales" value={bookings.length} icon={CalendarCheck} tone="brand" sub={`${active.length} activas`} />
        <StatCard label="Completadas" value={completed.length} icon={Check} tone="green" sub="Histórico demo" />
        <StatCard label="Viajes en curso" value={bookings.filter((b) => b.status === 'in_progress').length} icon={Navigation} tone="violet" sub="Seguimiento GPS" />
        <StatCard label="Facturación simulada" value={money(revenue)} icon={Wallet} tone="amber" sub="Viajes completados" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'all', label: 'Todas', count: bookings.length },
              { id: 'active', label: 'Activas', count: active.length },
              { id: 'completed', label: 'Completadas', count: completed.length },
              { id: 'cancelled', label: 'Canceladas', count: bookings.filter((b) => b.status === 'cancelled').length },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="ID, cliente, conductor, ruta…" className="sm:w-72" />
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={9}
          initialSort={{ key: 'id', dir: 'desc' }}
          onRowClick={(b) => setSelected(b.id)}
          empty={<EmptyState icon={CalendarCheck} title="Sin reservas" description="Ajusta los filtros o crea una nueva reserva." action={<Button size="sm" onClick={() => setCreateOpen(true)}>Nueva reserva</Button>} />}
        />
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current ? `Reserva ${current.id}` : ''}
        subtitle={current ? `${formatDateTime(current.createdAt)} · ${categoryById(current.category).name}` : ''}
        width="max-w-2xl"
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" icon={MapPinned} onClick={() => navigate(`/admin/gps?q=${current.id}`)}>Ver en GPS</Button>
              {current.status === 'searching' && (
                <Button size="sm" icon={UserRound} onClick={() => openAssign(current)}>Asignar conductor</Button>
              )}
              {['searching', 'accepted', 'arriving', 'arrived'].includes(current.status) && (
                <Button variant="danger" size="sm" icon={Ban} onClick={() => { setCancelTarget(current); setSelected(null) }}>Cancelar reserva</Button>
              )}
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge map={tripStatus} value={current.status} />
              <Badge tone={current.paymentStatus === 'completed' ? 'green' : current.paymentStatus === 'refunded' ? 'slate' : 'amber'}>
                {current.paymentStatus === 'completed' ? 'Pagado' : current.paymentStatus === 'refunded' ? 'Reembolsado' : 'Pago pendiente'}
              </Badge>
              <Badge tone="slate">{paymentMethodLabel(current.paymentMethod)}</Badge>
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
                fitKey={`admin-booking-${current.id}`}
                className="h-48"
                interactive={false}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-ink-100 p-3">
                <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Cliente</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <Avatar name={currentCustomer?.name || 'Cliente'} size={30} />
                  <div className="min-w-0">
                    <p className="truncate text-[11.5px] font-semibold text-ink-800">{currentCustomer?.name || '—'}</p>
                    <p className="text-[10px] text-ink-400">{currentCustomer?.phone || '—'}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-ink-100 p-3">
                <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Conductor</p>
                <div className="mt-1.5 flex items-center gap-2">
                  {currentDriver ? (
                    <>
                      <Avatar name={currentDriver.name} size={30} />
                      <div className="min-w-0">
                        <p className="truncate text-[11.5px] font-semibold text-ink-800">{currentDriver.name}</p>
                        <p className="text-[10px] text-ink-400">{currentVehicle ? `${currentVehicle.make} ${currentVehicle.model} · ${currentVehicle.plate}` : 'Sin vehículo'}</p>
                      </div>
                    </>
                  ) : (
                    <p className="text-[11px] text-ink-400">Sin asignar</p>
                  )}
                </div>
              </div>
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

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ['Distancia', `${current.distanceKm} km`],
                ['Duración', `${current.durationMin} min`],
                ['Tarifa', money(current.fare)],
                ['Comisión', money(current.commission)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-ink-50 p-2.5">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">{k}</p>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-ink-800">{v}</p>
                </div>
              ))}
            </div>

            {current.rating && (
              <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-[11.5px] text-amber-800">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="font-semibold">{current.rating} / 5</span>
                <span className="min-w-0 truncate text-amber-700/70">{current.review || 'Sin comentario'}</span>
              </div>
            )}

            {current.cancelReason && (
              <div className="rounded-xl bg-red-50 p-3 text-[10.5px] leading-relaxed text-red-700">{current.cancelReason}</div>
            )}

            {current.note && <p className="rounded-xl bg-ink-50 p-3 text-[10.5px] italic text-ink-500">“{current.note}”</p>}

            <div className="rounded-xl border border-ink-100 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Cronología simulada</p>
              <div className="mt-2 space-y-1.5 text-[10.5px] text-ink-500">
                <p className="flex items-center justify-between"><span className="inline-flex items-center gap-1.5"><Clock3 className="h-3 w-3" /> Creada</span><span className="font-semibold text-ink-700">{formatDateTime(current.createdAt)}</span></p>
                <p className="flex items-center justify-between"><span className="inline-flex items-center gap-1.5"><RouteIcon className="h-3 w-3" /> Aceptada</span><span className="font-semibold text-ink-700">{formatDateTime(current.acceptedAt)}</span></p>
                <p className="flex items-center justify-between"><span className="inline-flex items-center gap-1.5"><Navigation className="h-3 w-3" /> Iniciada</span><span className="font-semibold text-ink-700">{formatDateTime(current.startedAt)}</span></p>
                <p className="flex items-center justify-between"><span className="inline-flex items-center gap-1.5"><Check className="h-3 w-3" /> Completada</span><span className="font-semibold text-ink-700">{formatDateTime(current.completedAt)}</span></p>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nueva reserva manual"
        description="Crea una reserva en nombre de un cliente de la demo."
        footer={<><Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancelar</Button><Button icon={Check} onClick={create}>Crear reserva</Button></>}
      >
        <div className="space-y-3.5">
          <Field label="Cliente" required>
            <Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
              {customers.filter((c) => c.status !== 'deleted').map((c) => <option key={c.id} value={c.id}>{c.name} · {c.email}</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Origen" required>
              <Select value={form.from} onChange={(e) => { setForm({ ...form, from: e.target.value }); setError('') }}>
                {PLACE_OPTIONS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </Select>
            </Field>
            <Field label="Destino" required>
              <Select value={form.to} onChange={(e) => { setForm({ ...form, to: e.target.value }); setError('') }}>
                {PLACE_OPTIONS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </Select>
            </Field>
            <Field label="Categoría">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {['lite', 'comfort', 'xl', 'premium', 'moto'].map((c) => <option key={c} value={c}>{categoryById(c).name}</option>)}
              </Select>
            </Field>
            <Field label="Método de pago">
              <Select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                <option value="card">Tarjeta •••• 4242</option>
                <option value="wallet">Monedero MOVEGO</option>
                <option value="cash">Efectivo</option>
                <option value="bizum">Bizum</option>
              </Select>
            </Field>
          </div>
          <Field label="Nota para el conductor">
            <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Ej. Viaje de empresa con equipaje" />
          </Field>
          {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
        </div>
      </Modal>

      <Modal
        open={!!assignTarget}
        onClose={() => setAssignTarget(null)}
        title="Asignar conductor"
        description={assignTarget ? `${assignTarget.id} · ${assignTarget.from.name} → ${assignTarget.to.name}` : ''}
        footer={<><Button variant="secondary" onClick={() => setAssignTarget(null)}>Cancelar</Button><Button icon={Check} disabled={!assignDriverId} onClick={() => { acceptBooking(assignTarget.id, assignDriverId); setAssignTarget(null) }}>Asignar viaje</Button></>}
      >
        {assignTarget && (
          <div className="space-y-3.5">
            <div className="rounded-xl bg-ink-50 p-3 text-[11.5px] text-ink-600">
              <p className="font-semibold text-ink-800">{assignCustomer?.name || 'Cliente'}</p>
              <p>{categoryById(assignTarget.category).name} · {money(assignTarget.fare)} · {assignTarget.distanceKm} km</p>
            </div>
            {eligibleDrivers.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11.5px] text-amber-800">
                No hay conductores verificados y disponibles. Puedes asignar igualmente a un conductor verificado aunque esté desconectado.
              </div>
            ) : null}
            <Field label="Conductor">
              <Select value={assignDriverId} onChange={(e) => setAssignDriverId(e.target.value)}>
                <option value="">Selecciona un conductor</option>
                {(eligibleDrivers.length ? eligibleDrivers : drivers.filter((d) => d.verification === 'approved')).map((d) => {
                  const v = vehicles.find((x) => x.id === d.vehicleId)
                  return <option key={d.id} value={d.id}>{d.name} · {v?.plate || 'sin vehículo'} · {d.status}</option>
                })}
              </Select>
            </Field>
            <p className="text-[10.5px] text-ink-400">La asignación es simulada y no envía notificaciones reales al conductor.</p>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          cancelBooking(cancelTarget.id, 'Cancelada por administración desde la demo.')
          setCancelTarget(null)
        }}
        title="¿Cancelar reserva?"
        description="El cliente y el conductor verán la reserva como cancelada en la demo."
        confirmLabel="Cancelar reserva"
      >
        {cancelTarget && (
          <div className="rounded-xl bg-ink-50 p-3 text-[11.5px] text-ink-600">
            <p className="font-semibold text-ink-800">{cancelTarget.id}</p>
            <p>{cancelTarget.from.name} → {cancelTarget.to.name}</p>
            <p className="mt-1 text-[10.5px] text-ink-400">{money(cancelTarget.fare)} · {tripStatus[cancelTarget.status]?.es}</p>
          </div>
        )}
      </ConfirmModal>
    </div>
  )
}
