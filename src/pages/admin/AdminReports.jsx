import { useMemo, useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  BarChart3,
  CalendarRange,
  Car,
  Download,
  FileSpreadsheet,
  Gauge,
  MapPin,
  Route as RouteIcon,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  categoryById,
  cn,
  compactNumber,
  downloadCSV,
  formatDate,
  formatDateTime,
  money,
  number,
} from '../../lib/utils'
import {
  Avatar,
  Badge,
  Button,
  PageHeader,
  Select,
  StatCard,
} from '../../components/ui'
import {
  BookingsBarChart,
  DonutChart,
  DonutLegend,
  RevenueAreaChart,
} from '../../components/Charts'

const RANGES = [
  { id: 7, label: 'Últimos 7 días' },
  { id: 30, label: 'Últimos 30 días' },
  { id: 90, label: 'Últimos 90 días' },
]

const PALETTE = ['#2563eb', '#0f766e', '#7c3aed', '#f59e0b', '#ea580c']

export default function AdminReports() {
  const { bookings, transactions, customers, drivers, vehicles, sponsors, toast } = useApp()
  const [range, setRange] = useState(30)
  const [metric, setMetric] = useState('ingresos')

  const now = new Date()
  const start = new Date(now.getTime() - range * 86400000)
  const previousStart = new Date(now.getTime() - range * 2 * 86400000)

  const completed = bookings.filter((b) => b.status === 'completed' && new Date(b.completedAt || b.createdAt) >= start)
  const previous = bookings.filter(
    (b) => b.status === 'completed' && new Date(b.completedAt || b.createdAt) >= previousStart && new Date(b.completedAt || b.createdAt) < start,
  )
  const cancelled = bookings.filter((b) => b.status === 'cancelled' && new Date(b.cancelledAt || b.createdAt) >= start)
  const allInRange = bookings.filter((b) => new Date(b.createdAt) >= start)

  const revenue = completed.reduce((s, b) => s + b.fare, 0)
  const previousRevenue = previous.reduce((s, b) => s + b.fare, 0)
  const revenueTrend = previousRevenue ? Math.round(((revenue - previousRevenue) / previousRevenue) * 100) : 0
  const commission = completed.reduce((s, b) => s + b.commission, 0)
  const km = completed.reduce((s, b) => s + b.distanceKm, 0)
  const rated = completed.filter((b) => b.rating)
  const avgRating = rated.length ? rated.reduce((s, b) => s + b.rating, 0) / rated.length : 0
  const avgTicket = revenue / Math.max(1, completed.length)
  const cancelRate = allInRange.length ? Math.round((cancelled.length / allInRange.length) * 100) : 0
  const avgDuration = completed.length ? Math.round(completed.reduce((s, b) => s + b.durationMin, 0) / completed.length) : 0

  const series = useMemo(() => {
    const buckets = range <= 30 ? range : 12
    const stepDays = range <= 30 ? 1 : 7
    return Array.from({ length: buckets }).map((_, i) => {
      const bucketStart = new Date(now.getTime() - (buckets - i) * stepDays * 86400000)
      const bucketEnd = new Date(bucketStart.getTime() + stepDays * 86400000)
      const inBucket = completed.filter((b) => {
        const date = new Date(b.completedAt || b.createdAt)
        return date >= bucketStart && date < bucketEnd
      })
      return {
        label: range <= 30
          ? bucketStart.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }).replace('.', '')
          : `S${i + 1}`,
        ingresos: Math.round(inBucket.reduce((s, b) => s + b.fare, 0)),
        reservas: inBucket.length,
        comision: Math.round(inBucket.reduce((s, b) => s + b.commission, 0)),
      }
    })
  }, [completed, range, now])

  const categoryData = useMemo(
    () =>
      ['lite', 'comfort', 'xl', 'premium', 'moto']
        .map((id) => {
          const items = completed.filter((b) => b.category === id)
          return {
            id,
            name: categoryById(id).name.replace('MOVEGO ', ''),
            value: Math.round(items.reduce((s, b) => s + b.fare, 0)),
            count: items.length,
            color: categoryById(id).color,
          }
        })
        .filter((c) => c.count > 0),
    [completed],
  )

  const topDrivers = useMemo(() => {
    const map = new Map()
    completed.forEach((b) => {
      if (!b.driverId) return
      const entry = map.get(b.driverId) || { trips: 0, revenue: 0, ratingTotal: 0, ratingCount: 0, km: 0 }
      entry.trips += 1
      entry.revenue += b.fare
      entry.km += b.distanceKm
      if (b.rating) {
        entry.ratingTotal += b.rating
        entry.ratingCount += 1
      }
      map.set(b.driverId, entry)
    })
    return [...map.entries()]
      .map(([driverId, data]) => ({
        driver: drivers.find((d) => d.id === driverId),
        ...data,
        rating: data.ratingCount ? data.ratingTotal / data.ratingCount : 0,
      }))
      .filter((d) => d.driver)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
  }, [completed, drivers])

  const topZones = useMemo(() => {
    const map = new Map()
    completed.forEach((b) => {
      const zone = b.from.zone || 'Madrid'
      const entry = map.get(zone) || { trips: 0, revenue: 0 }
      entry.trips += 1
      entry.revenue += b.fare
      map.set(zone, entry)
    })
    return [...map.entries()]
      .map(([zone, data]) => ({ zone, ...data }))
      .sort((a, b) => b.trips - a.trips)
      .slice(0, 6)
  }, [completed])

  const sponsorRevenue = sponsors.filter((s) => s.status === 'active').reduce((s, x) => s + (x.monthlyFee || 0), 0)
  const refunds = transactions
    .filter((t) => t.status === 'refunded' && new Date(t.createdAt) >= start)
    .reduce((s, t) => s + t.amount, 0)

  const exportReport = () => {
    downloadCSV(`movego-informe-${range}dias.csv`, [
      ['MOVEGO · Informe de operación (DEMO)'],
      ['Periodo', RANGES.find((r) => r.id === range)?.label],
      ['Generado', formatDateTime(new Date().toISOString())],
      [],
      ['Indicador', 'Valor'],
      ['Viajes completados', completed.length],
      ['Reservas creadas', allInRange.length],
      ['Cancelaciones', cancelled.length],
      ['Tasa de cancelación', `${cancelRate} %`],
      ['Ingresos por viajes', revenue.toFixed(2)],
      ['Comisión plataforma', commission.toFixed(2)],
      ['Ingresos patrocinadores (mensual)', sponsorRevenue.toFixed(2)],
      ['Reembolsos', refunds.toFixed(2)],
      ['Ticket medio', avgTicket.toFixed(2)],
      ['Distancia total', `${km.toFixed(1)} km`],
      ['Duración media', `${avgDuration} min`],
      ['Valoración media', avgRating.toFixed(2)],
      [],
      ['Conductor', 'Viajes', 'Ingresos', 'Km', 'Valoración'],
      ...topDrivers.map((d) => [d.driver.name, d.trips, d.revenue.toFixed(2), d.km.toFixed(1), d.rating.toFixed(2)]),
      [],
      ['Zona', 'Viajes', 'Ingresos'],
      ...topZones.map((z) => [z.zone, z.trips, z.revenue.toFixed(2)]),
      [],
      ['Datos ficticios sin validez fiscal.'],
    ])
    toast('Informe descargado en CSV.', 'success', 'Informes')
  }

  const exportDrivers = () => {
    downloadCSV('movego-informe-conductores.csv', [
      ['MOVEGO · Rendimiento por conductor (DEMO)'],
      ['Periodo', RANGES.find((r) => r.id === range)?.label],
      [],
      ['Conductor', 'ID', 'Viajes', 'Ingresos generados', 'Km', 'Valoración media', 'Estado'],
      ...topDrivers.map((d) => [
        d.driver.name,
        d.driver.id,
        d.trips,
        d.revenue.toFixed(2),
        d.km.toFixed(1),
        d.rating.toFixed(2),
        d.driver.status,
      ]),
      [],
      ['Datos ficticios de demostración.'],
    ])
    toast('Informe de conductores descargado.', 'success')
  }

  const exportCustomers = () => {
    downloadCSV('movego-informe-clientes.csv', [
      ['MOVEGO · Base de clientes (DEMO)'],
      [],
      ['ID', 'Nombre', 'Email', 'Ciudad', 'Alta', 'Viajes', 'Gasto', 'Valoración', 'Estado'],
      ...customers.map((c) => [c.id, c.name, c.email, c.city, formatDate(c.joined), c.trips, c.spend, c.rating, c.status]),
      [],
      ['Datos ficticios de demostración.'],
    ])
    toast('Base de clientes exportada.', 'success')
  }

  const exportFleet = () => {
    downloadCSV('movego-informe-flota.csv', [
      ['MOVEGO · Flota (DEMO)'],
      [],
      ['ID', 'Matrícula', 'Marca', 'Modelo', 'Categoría', 'Conductor', 'Km', 'Estado'],
      ...vehicles.map((v) => [
        v.id,
        v.plate,
        v.make,
        v.model,
        categoryById(v.category).name,
        drivers.find((d) => d.id === v.driverId)?.name || '—',
        v.km,
        v.status,
      ]),
      [],
      ['Datos ficticios de demostración.'],
    ])
    toast('Informe de flota exportado.', 'success')
  }

  return (
    <div>
      <PageHeader
        title="Informes"
        subtitle="Analítica operativa y financiera de la demo, con comparativas de periodo y exportación CSV."
        actions={
          <div className="flex flex-wrap gap-2">
            <Select value={range} onChange={(e) => setRange(Number(e.target.value))} className="!h-9 !py-1.5 sm:w-44">
              {RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </Select>
            <Button icon={Download} onClick={exportReport}>Descargar informe</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Ingresos por viajes" value={money(revenue)} icon={Banknote} tone="brand" trend={revenueTrend} sub={`vs. ${money(previousRevenue)} anterior`} />
        <StatCard label="Viajes completados" value={completed.length} icon={RouteIcon} tone="green" sub={`${allInRange.length} reservas creadas`} />
        <StatCard label="Comisión plataforma" value={money(commission)} icon={TrendingUp} tone="teal" sub={`Ticket medio ${money(avgTicket)}`} />
        <StatCard label="Valoración media" value={avgRating ? avgRating.toFixed(2).replace('.', ',') : '—'} icon={Star} tone="amber" sub={`${rated.length} valoraciones`} />
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Tasa de cancelación', value: `${cancelRate} %`, sub: `${cancelled.length} cancelaciones`, icon: ArrowDownRight, tone: cancelRate > 15 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600' },
          { label: 'Distancia total', value: `${compactNumber(km)} km`, sub: `Media ${(km / Math.max(1, completed.length)).toFixed(1)} km/viaje`, icon: Gauge, tone: 'bg-violet-50 text-violet-600' },
          { label: 'Duración media', value: `${avgDuration} min`, sub: 'Tiempo por trayecto', icon: CalendarRange, tone: 'bg-brand-50 text-brand-600' },
          { label: 'Reembolsos', value: money(refunds), sub: 'Periodo seleccionado', icon: ArrowUpRight, tone: 'bg-amber-50 text-amber-600' },
        ].map((item) => (
          <div key={item.label} className="card flex items-center gap-3 p-3.5">
            <span className={cn('grid h-9 w-9 place-items-center rounded-xl', item.tone)}><item.icon className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10.5px] font-semibold text-ink-500">{item.label}</p>
              <p className="text-[15px] font-extrabold text-ink-950">{item.value}</p>
              <p className="truncate text-[9.5px] text-ink-400">{item.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[13px] font-bold text-ink-900">Evolución del periodo</h2>
              <p className="text-[10.5px] text-ink-400">{RANGES.find((r) => r.id === range)?.label} · datos simulados</p>
            </div>
            <div className="flex gap-1.5">
              {[
                ['ingresos', 'Ingresos'],
                ['reservas', 'Reservas'],
                ['comision', 'Comisión'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setMetric(id)}
                  className={cn('rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold transition', metric === id ? 'bg-navy-950 text-white' : 'bg-ink-100 text-ink-500 hover:text-ink-800')}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4">
            {metric === 'reservas' ? (
              <BookingsBarChart data={series} height={230} keys={[{ key: 'reservas', name: 'Reservas', color: '#0f766e' }]} />
            ) : (
              <RevenueAreaChart
                data={series}
                height={230}
                keys={
                  metric === 'comision'
                    ? [{ key: 'comision', name: 'Comisión', color: '#7c3aed' }]
                    : [{ key: 'ingresos', name: 'Ingresos', color: '#2563eb' }]
                }
              />
            )}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-[13px] font-bold text-ink-900">Mix por categoría</h2>
          <p className="text-[10.5px] text-ink-400">Ingresos por tipo de servicio</p>
          {categoryData.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-[11px] text-ink-400">Sin viajes completados en el periodo.</div>
          ) : (
            <>
              <DonutChart
                data={categoryData}
                height={200}
                colors={categoryData.map((c) => c.color)}
                centerLabel="Ingresos"
                centerValue={money(revenue)}
              />
              <DonutLegend data={categoryData} colors={categoryData.map((c) => c.color)} />
            </>
          )}
        </div>
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink-100 p-4">
            <div>
              <h2 className="text-[13px] font-bold text-ink-900">Top conductores</h2>
              <p className="text-[10.5px] text-ink-400">Por ingresos generados en el periodo</p>
            </div>
            <Button variant="ghost" size="sm" icon={Download} onClick={exportDrivers}>Exportar</Button>
          </div>
          <div className="divide-y divide-ink-50">
            {topDrivers.length === 0 ? (
              <p className="p-6 text-center text-[11px] text-ink-400">Sin viajes completados en el periodo.</p>
            ) : (
              topDrivers.map((d, i) => (
                <div key={d.driver.id} className="flex items-center gap-3 px-4 py-3">
                  <span className={cn('grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold', i === 0 ? 'bg-amber-100 text-amber-700' : 'bg-ink-100 text-ink-500')}>{i + 1}</span>
                  <Avatar name={d.driver.name} size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-semibold text-ink-800">{d.driver.name}</p>
                    <p className="text-[9.5px] text-ink-400">{d.trips} viajes · {d.km.toFixed(0)} km</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11.5px] font-bold text-ink-900">{money(d.revenue)}</p>
                    <p className="flex items-center justify-end gap-0.5 text-[9.5px] text-ink-400"><Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />{d.rating ? d.rating.toFixed(2).replace('.', ',') : '—'}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-ink-100 p-4">
            <h2 className="text-[13px] font-bold text-ink-900">Zonas con más demanda</h2>
            <p className="text-[10.5px] text-ink-400">Origen de los viajes completados</p>
          </div>
          <div className="divide-y divide-ink-50">
            {topZones.length === 0 ? (
              <p className="p-6 text-center text-[11px] text-ink-400">Sin datos para el periodo.</p>
            ) : (
              topZones.map((z) => {
                const max = topZones[0].trips || 1
                return (
                  <div key={z.zone} className="px-4 py-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1.5 font-semibold text-ink-700"><MapPin className="h-3 w-3 text-ink-400" /> {z.zone}</span>
                      <span className="text-ink-500">{z.trips} viajes · {money(z.revenue)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${(z.trips / max) * 100}%` }} />
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[13px] font-bold text-ink-900">Biblioteca de informes</h2>
            <p className="text-[10.5px] text-ink-400">Descargas CSV generadas en el navegador con datos ficticios.</p>
          </div>
          <Badge tone="slate"><BarChart3 className="mr-1 inline h-3 w-3" /> {number(completed.length)} viajes analizados</Badge>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { title: 'Operación y finanzas', desc: `${completed.length} viajes · ${money(revenue)}`, icon: FileSpreadsheet, onClick: exportReport },
            { title: 'Rendimiento de conductores', desc: `${topDrivers.length} conductores destacados`, icon: Car, onClick: exportDrivers },
            { title: 'Base de clientes', desc: `${customers.length} clientes registrados`, icon: Users, onClick: exportCustomers },
            { title: 'Flota y documentación', desc: `${vehicles.length} vehículos`, icon: Gauge, onClick: exportFleet },
          ].map((report) => (
            <button
              key={report.title}
              onClick={report.onClick}
              className="flex items-start gap-3 rounded-xl border border-ink-200 p-3 text-left transition hover:border-brand-300 hover:bg-brand-50/30"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink-100 text-ink-600"><report.icon className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11.5px] font-semibold text-ink-800">{report.title}</span>
                <span className="block text-[10px] text-ink-400">{report.desc}</span>
              </span>
              <Download className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-300" />
            </button>
          ))}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[9.5px] text-ink-400">
          <CalendarRange className="h-3 w-3" /> Informe generado el {formatDate(new Date().toISOString())} · demo sin validez fiscal.
        </p>
      </div>
    </div>
  )
}
