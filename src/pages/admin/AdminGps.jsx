import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Car,
  CarFront,
  ChevronRight,
  Gauge,
  MapPinned,
  Navigation,
  Radio,
  Search,
  Signal,
  Wifi,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  categoryById,
  cn,
  formatDateTime,
  money,
  tripStatus,
} from '../../lib/utils'
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  PageHeader,
  SearchInput,
  StatCard,
  StatusBadge,
} from '../../components/ui'
import MapView from '../../components/MapView'

export default function AdminGps() {
  const { drivers, vehicles, bookings, customers } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  const [filter, setFilter] = useState('active')

  const activeBookings = bookings.filter((b) => ['accepted', 'arriving', 'arrived', 'in_progress'].includes(b.status))
  const preset = useMemo(() => {
    const q = (params.get('q') || '').toLowerCase()
    if (!q) return null
    const booking = bookings.find((b) => b.id.toLowerCase() === q)
    if (booking?.driverId) return booking.driverId
    const driver = drivers.find((d) => d.id.toLowerCase() === q || d.name.toLowerCase().includes(q))
    return driver?.id || null
  }, [params, bookings, drivers])

  const [selectedId, setSelectedId] = useState(preset)
  const selected = drivers.find((d) => d.id === selectedId) || null
  const selectedVehicle = selected ? vehicles.find((v) => v.id === selected.vehicleId) : null
  const selectedBooking = selected ? activeBookings.find((b) => b.driverId === selected.id) : null
  const selectedCustomer = selectedBooking ? customers.find((c) => c.id === selectedBooking.customerId) : null

  const visibleDrivers = useMemo(
    () =>
      drivers
        .filter((d) => {
          if (filter === 'active' && d.status === 'offline') return false
          if (filter === 'online' && d.status !== 'online') return false
          if (filter === 'trip' && d.status !== 'on_trip') return false
          if (filter === 'offline' && d.status !== 'offline') return false
          if (query) {
            const q = query.toLowerCase()
            const v = vehicles.find((x) => x.id === d.vehicleId)
            return `${d.name} ${d.id} ${v?.plate || ''}`.toLowerCase().includes(q)
          }
          return true
        })
        .sort((a, b) => {
          const order = { on_trip: 0, online: 1, offline: 2 }
          return (order[a.status] ?? 3) - (order[b.status] ?? 3)
        }),
    [drivers, vehicles, filter, query],
  )

  const markers = useMemo(() => {
    const positions = [
      [40.4168, -3.7038], [40.425, -3.69], [40.432, -3.712], [40.407, -3.69],
      [40.423, -3.72], [40.435, -3.70], [40.40, -3.71], [40.418, -3.68],
    ]
    const list = drivers.map((d, i) => {
      const v = vehicles.find((x) => x.id === d.vehicleId)
      const trip = activeBookings.find((b) => b.driverId === d.id)
      const pos = trip?.driverPos || d.simulatedPos || positions[i % positions.length]
      return {
        id: d.id,
        type: 'driver',
        position: pos,
        label: d.name,
        selected: selectedId === d.id,
        color: d.status === 'offline' ? '#94a3b8' : trip ? categoryById(v?.category).color : '#0f766e',
        popup: `<b>${d.name}</b><br/>${v ? `${v.make} ${v.model} · ${v.plate}` : 'Sin vehículo'}<br/>${d.status === 'offline' ? 'Desconectado' : trip ? `En viaje ${trip.id}` : 'Disponible'}`,
      }
    })
    if (selectedBooking) {
      list.push(
        { id: 'a', type: 'pickup', position: [selectedBooking.from.lat, selectedBooking.from.lng], label: selectedBooking.from.name, popup: `<b>Recogida</b><br/>${selectedBooking.from.name}` },
        { id: 'b', type: 'destination', position: [selectedBooking.to.lat, selectedBooking.to.lng], label: selectedBooking.to.name, popup: `<b>Destino</b><br/>${selectedBooking.to.name}` },
      )
    }
    return list
  }, [drivers, vehicles, activeBookings, selectedId, selectedBooking])

  const center = selectedBooking
    ? selectedBooking.driverPos || [selectedBooking.from.lat, selectedBooking.from.lng]
    : selected?.simulatedPos || [40.418, -3.702]

  return (
    <div>
      <PageHeader
        title="Seguimiento GPS"
        subtitle="Mapa de flota con posiciones simuladas, asignaciones y estado de conexión en tiempo real."
        actions={<Badge tone="green" dot>Actualización simulada</Badge>}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Conductores conectados" value={drivers.filter((d) => d.status !== 'offline').length} icon={Wifi} tone="green" sub={`${drivers.length} en la flota`} />
        <StatCard label="Vehículos en viaje" value={drivers.filter((d) => d.status === 'on_trip').length} icon={CarFront} tone="violet" sub="Rutas activas" />
        <StatCard label="Viajes activos" value={activeBookings.length} icon={Navigation} tone="brand" sub="Asignados o en curso" />
        <StatCard label="Categorías distintas" value={new Set(vehicles.map((v) => v.category)).size} icon={Car} tone="amber" sub="Flota multimarca" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
        <div className="card overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-ink-100 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-ink-500">
              <Radio className="h-3.5 w-3.5 text-emerald-500" /> Posiciones simuladas · Madrid
              <span className="hidden text-[10px] font-normal text-ink-400 sm:inline">Se actualizan cuando hay viajes activos</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                ['active', 'Activos'],
                ['online', 'Disponibles'],
                ['trip', 'En viaje'],
                ['offline', 'Desconectados'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setFilter(id)}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold transition',
                    filter === id ? 'bg-navy-950 text-white' : 'bg-ink-100 text-ink-500 hover:text-ink-800',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <MapView
            center={center}
            zoom={selectedBooking ? 14 : 13}
            fit={!selectedId}
            fitKey="admin-gps-live"
            routes={selectedBooking ? [{ coords: selectedBooking.route, color: '#0f766e', weight: 5 }] : activeBookings.map((b) => ({ coords: b.route, color: '#7c3aed', weight: 3, opacity: 0.5 }))}
            markers={markers}
            selectedId={selectedId}
            onMarkerClick={(m) => {
              if (drivers.some((d) => d.id === m.id)) setSelectedId(m.id)
            }}
            className="h-[420px] sm:h-[540px]"
          >
            <div className="absolute left-3 top-3 z-[400] space-y-1.5">
              <div className="rounded-full border border-white/70 bg-white/95 px-2.5 py-1.5 text-[9.5px] font-bold text-ink-700 shadow-sm backdrop-blur">
                <span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> GPS simulado · demo
              </div>
              {selectedVehicle && (
                <div className="rounded-full border border-white/70 bg-white/95 px-2.5 py-1.5 text-[9.5px] font-semibold text-ink-600 shadow-sm backdrop-blur">
                  {selectedVehicle.make} {selectedVehicle.model} · {selectedVehicle.plate}
                </div>
              )}
            </div>
            <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap gap-1.5">
              {[['Disponible', '#0f766e'], ['En viaje', '#7c3aed'], ['Desconectado', '#94a3b8']].map(([label, color]) => (
                <span key={label} className="rounded-full border border-white/70 bg-white/95 px-2 py-1 text-[9px] font-semibold text-ink-600 shadow-sm backdrop-blur">
                  <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full" style={{ background: color }} /> {label}
                </span>
              ))}
            </div>
          </MapView>
        </div>

        <div className="space-y-3">
          <div className="card p-3">
            <SearchInput value={query} onChange={setQuery} placeholder="Buscar conductor o matrícula…" />
          </div>

          {selected ? (
            <div className="card overflow-hidden">
              <div className="flex items-center gap-3 border-b border-ink-100 p-4">
                <Avatar name={selected.name} size={40} status={selected.status} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-ink-900">{selected.name}</p>
                  <p className="text-[10px] text-ink-400">{selected.id} · {selectedVehicle?.plate || 'Sin vehículo'}</p>
                </div>
                <Badge tone={selected.status === 'on_trip' ? 'amber' : selected.status === 'online' ? 'green' : 'slate'} dot>
                  {selected.status === 'on_trip' ? 'En viaje' : selected.status === 'online' ? 'Disponible' : 'Offline'}
                </Badge>
              </div>
              <div className="p-4">
                {selectedBooking ? (
                  <>
                    <div className="flex items-center justify-between">
                      <p className="text-[11.5px] font-bold text-ink-900">{selectedBooking.id}</p>
                      <StatusBadge map={tripStatus} value={selectedBooking.status} />
                    </div>
                    <p className="mt-1 text-[10.5px] text-ink-400">{selectedCustomer?.name || 'Cliente'} · {money(selectedBooking.fare)}</p>
                    <div className="mt-2.5 space-y-2">
                      <div className="flex gap-2.5">
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                        <div><p className="text-[11px] font-semibold text-ink-800">{selectedBooking.from.name}</p><p className="text-[9.5px] text-ink-400">{selectedBooking.from.address}</p></div>
                      </div>
                      <div className="ml-[3px] h-2 w-px bg-ink-200" />
                      <div className="flex gap-2.5">
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-navy-950" />
                        <div><p className="text-[11px] font-semibold text-ink-800">{selectedBooking.to.name}</p><p className="text-[9.5px] text-ink-400">{selectedBooking.to.address}</p></div>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
                      <div className="rounded-lg bg-ink-50 p-2"><p className="text-ink-400">Progreso</p><p className="mt-0.5 font-bold text-ink-800">{Math.round((selectedBooking.progress || 0) * 100)} %</p></div>
                      <div className="rounded-lg bg-ink-50 p-2"><p className="text-ink-400">Restante</p><p className="mt-0.5 font-bold text-ink-800">{Math.max(0, selectedBooking.distanceKm * (1 - (selectedBooking.progress || 0))).toFixed(1)} km</p></div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="secondary" className="flex-1" icon={MapPinned} onClick={() => navigate(`/admin/viajes?q=${selectedBooking.id}`)}>Ver viaje</Button>
                      <Button size="sm" variant="ghost" className="flex-1" icon={Gauge} onClick={() => setSelectedId(null)}>Vista general</Button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-[11.5px] text-ink-500">
                      {selected.status === 'offline'
                        ? 'Conductor desconectado. No recibe solicitudes en la demo.'
                        : 'Disponible, sin viaje asignado en este momento.'}
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[10px]">
                      <div className="rounded-lg bg-ink-50 p-2"><p className="text-ink-400">Valoración</p><p className="mt-0.5 font-bold text-ink-800">{selected.rating?.toFixed(2).replace('.', ',') || '—'}</p></div>
                      <div className="rounded-lg bg-ink-50 p-2"><p className="text-ink-400">Viajes</p><p className="mt-0.5 font-bold text-ink-800">{selected.trips?.toLocaleString('es-ES') || 0}</p></div>
                    </div>
                    <Button size="sm" variant="ghost" className="mt-3 w-full" icon={Search} onClick={() => setSelectedId(null)}>Ver toda la flota</Button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="card p-4">
              <p className="text-[11.5px] font-bold text-ink-800">Flota visible</p>
              <p className="text-[10px] text-ink-400">Selecciona un conductor en el mapa o en la lista.</p>
              <div className="mt-2.5 max-h-[330px] space-y-1 overflow-y-auto pr-1">
                {visibleDrivers.length === 0 ? (
                  <EmptyState icon={Car} title="Sin resultados" description="Prueba con otro filtro o búsqueda." className="!py-8" />
                ) : (
                  visibleDrivers.map((d) => {
                    const v = vehicles.find((x) => x.id === d.vehicleId)
                    return (
                      <button key={d.id} onClick={() => setSelectedId(d.id)} className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-ink-50">
                        <Avatar name={d.name} size={28} status={d.status} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11.5px] font-semibold text-ink-800">{d.name}</span>
                          <span className="block truncate text-[9.5px] text-ink-400">{v ? `${v.plate} · ${v.make} ${v.model}` : 'Sin vehículo'}</span>
                        </span>
                        <span className={cn('h-1.5 w-1.5 rounded-full', d.status === 'on_trip' ? 'bg-amber-500' : d.status === 'online' ? 'bg-emerald-500' : 'bg-ink-300')} />
                        <ChevronRight className="h-3.5 w-3.5 text-ink-300" />
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-ink-200 bg-ink-50/60 p-3.5 text-[10px] leading-relaxed text-ink-500">
            <p className="flex items-center gap-1.5 font-bold text-ink-700"><Signal className="h-3.5 w-3.5 text-emerald-500" /> Datos simulados</p>
            <p className="mt-1">Las posiciones se generan en el navegador y no proceden de vehículos reales. El mapa usa OpenStreetMap. Última actualización: {formatDateTime(new Date().toISOString())}.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
