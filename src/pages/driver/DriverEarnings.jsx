import { useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowRight,
  Banknote,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  CreditCard,
  Download,
  Landmark,
  Receipt,
  Send,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  cn,
  downloadCSV,
  formatDate,
  formatDateTime,
  money,
  paymentMethodLabel,
  paymentStatus,
  relativeTime,
} from '../../lib/utils'
import { RevenueAreaChart } from '../../components/Charts'
import {
  Badge,
  Button,
  DataTable,
  Drawer,
  EmptyState,
  Field,
  InfoBanner,
  Modal,
  PageHeader,
  SearchInput,
  Select,
  StatCard,
  StatusBadge,
  Tabs,
} from '../../components/ui'

const payoutStatus = {
  pending: { es: 'Pendiente', tone: 'amber' },
  paid: { es: 'Pagado', tone: 'green' },
  processing: { es: 'Procesando', tone: 'blue' },
  failed: { es: 'Fallido', tone: 'red' },
}

export default function DriverEarnings() {
  const { session, drivers, bookings, transactions, payouts, collections, createTicket, toast } = useApp()
  const driver = drivers.find((d) => d.id === session.driverId) || drivers[0]
  const [tab, setTab] = useState('overview')
  const [query, setQuery] = useState('')
  const [payoutOpen, setPayoutOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [amount, setAmount] = useState('')
  const [payoutMethod, setPayoutMethod] = useState('Transferencia SEPA')

  const myBookings = useMemo(
    () => bookings.filter((b) => b.driverId === driver?.id && b.status === 'completed'),
    [bookings, driver],
  )
  const myTx = useMemo(
    () =>
      transactions
        .filter((t) => t.driverId === driver?.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [transactions, driver],
  )
  const myPayouts = useMemo(
    () => payouts.filter((p) => p.driverId === driver?.id).sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt)),
    [payouts, driver],
  )
  const myCollections = useMemo(() => collections.filter((c) => c.driverId === driver?.id), [collections, driver])

  const totalEarned = myBookings.reduce((s, b) => s + (b.driverEarning || b.fare * 0.8), 0)
  const weekEarned = myBookings
    .filter((b) => Date.now() - new Date(b.completedAt || b.createdAt).getTime() < 7 * 86400000)
    .reduce((s, b) => s + (b.driverEarning || b.fare * 0.8), 0)
  const pendingPayouts = myPayouts.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amount, 0)
  const paidPayouts = myPayouts.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0)
  const cashPending = myCollections.filter((c) => ['pending', 'overdue'].includes(c.status)).reduce((s, c) => s + c.amount, 0)
  const available = Math.max(0, totalEarned - paidPayouts - pendingPayouts - cashPending)

  const chartData = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (6 - i))
      const dayBookings = myBookings.filter(
        (b) => new Date(b.completedAt || b.createdAt).toDateString() === date.toDateString(),
      )
      return {
        label: date.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''),
        ingresos: Math.round(dayBookings.reduce((s, b) => s + (b.driverEarning || b.fare * 0.8), 0)),
        comisiones: Math.round(dayBookings.reduce((s, b) => s + (b.commission || b.fare * 0.2), 0)),
        viajes: dayBookings.length,
      }
    })
  }, [myBookings])

  const requestPayout = () => {
    const value = Number(String(amount).replace(',', '.'))
    if (!value || value <= 0) {
      toast('Introduce un importe válido para la liquidación.', 'warning')
      return
    }
    if (value > available) {
      toast(`El importe supera el saldo disponible (${money(available)}).`, 'warning', 'Saldo insuficiente')
      return
    }
    createTicket({
      customerId: session.customerId,
      subject: `Solicitud de liquidación · ${money(value)}`,
      category: 'Pagos',
      priority: 'high',
      message: `El conductor ${driver.name} (${driver.id}) solicita una liquidación de ${money(value)} mediante ${payoutMethod}. Saldo disponible en la demo: ${money(available)}.`,
    })
    setPayoutOpen(false)
    setAmount('')
    toast('Solicitud de liquidación enviada al equipo financiero (simulada).', 'success', 'Tesorería demo')
  }

  const exportEarnings = () => {
    downloadCSV('movego-conductor-ganancias.csv', [
      ['MOVEGO · Ganancias del conductor (DEMO)'],
      ['Conductor', driver?.name],
      ['Saldo disponible', available.toFixed(2)],
      [],
      ['Fecha', 'Viaje', 'Tarifa', 'Comisión', 'Ganancia neta', 'Método'],
      ...myBookings.map((b) => [
        formatDateTime(b.completedAt || b.createdAt),
        b.id,
        b.fare.toFixed(2),
        (b.commission || b.fare * 0.2).toFixed(2),
        (b.driverEarning || b.fare * 0.8).toFixed(2),
        paymentMethodLabel(b.paymentMethod),
      ]),
      [],
      ['Documento de demostración sin validez fiscal.'],
    ])
    toast('Resumen de ganancias exportado.', 'success')
  }

  const txRows = myTx.filter((t) => {
    if (!query) return true
    return `${t.id} ${t.bookingId} ${t.method} ${t.status}`.toLowerCase().includes(query.toLowerCase())
  })

  const txColumns = [
    { key: 'id', label: 'Transacción', sortable: true, render: (t) => <div><p className="font-bold text-ink-900">{t.id}</p><p className="text-[10px] text-ink-400">{t.bookingId || '—'}</p></div> },
    { key: 'createdAt', label: 'Fecha', sortable: true, render: (t) => <span className="text-[11.5px] text-ink-500">{formatDate(t.createdAt)}</span> },
    { key: 'method', label: 'Método', render: (t) => <span className="text-[11.5px] text-ink-500">{paymentMethodLabel(t.method)}</span> },
    { key: 'amount', label: 'Tarifa', sortable: true, render: (t) => <span className="text-[11.5px] text-ink-600">{money(t.amount)}</span> },
    { key: 'commission', label: 'Comisión', render: (t) => <span className="text-[11.5px] text-red-500">-{money(t.commission)}</span> },
    { key: 'driverEarning', label: 'Neto', sortable: true, render: (t) => <span className="font-bold text-emerald-600">{money(t.driverEarning)}</span> },
    { key: 'status', label: 'Estado', render: (t) => <StatusBadge map={paymentStatus} value={t.status} /> },
  ]

  return (
    <div>
      <PageHeader
        title="Ganancias y pagos"
        subtitle="Resumen financiero simulado de tu actividad como conductor."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportEarnings}>Exportar</Button>
            <Button icon={Wallet} onClick={() => setPayoutOpen(true)}>Solicitar liquidación</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Saldo disponible" value={money(available)} icon={Wallet} tone="green" sub="Listo para liquidar (demo)" />
        <StatCard label="Ganado esta semana" value={money(weekEarned)} icon={TrendingUp} tone="brand" sub="Después de comisión" />
        <StatCard label="Pagos pendientes" value={money(pendingPayouts)} icon={Clock3} tone="amber" sub={`${myPayouts.filter((p) => p.status === 'pending').length} solicitud(es)`} />
        <StatCard label="Efectivo por entregar" value={money(cashPending)} icon={Banknote} tone="navy" sub="Cobros en efectivo" />
      </div>

      <div className="card mb-4 overflow-hidden">
        <div className="border-b border-ink-100 p-3">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'overview', label: 'Resumen' },
              { id: 'transactions', label: 'Transacciones', count: myTx.length },
              { id: 'payouts', label: 'Liquidaciones', count: myPayouts.length },
              { id: 'collections', label: 'Cobros en efectivo', count: myCollections.length },
            ]}
          />
        </div>

        {tab === 'overview' && (
          <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-[1fr_300px]">
            <div className="rounded-2xl border border-ink-100 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-bold text-ink-900">Ingresos netos · últimos 7 días</p>
                  <p className="text-[10px] text-ink-400">Ganancia después de la comisión de plataforma</p>
                </div>
                <Badge tone="green">{money(weekEarned)}</Badge>
              </div>
              <div className="mt-3">
                <RevenueAreaChart
                  data={chartData}
                  height={230}
                  keys={[
                    { key: 'ingresos', name: 'Ganancia neta', color: '#0f766e' },
                    { key: 'comisiones', name: 'Comisión', color: '#94a3b8' },
                  ]}
                />
              </div>
            </div>
            <div className="space-y-3">
              <div className="rounded-2xl bg-gradient-to-br from-navy-950 to-emerald-900 p-4 text-white">
                <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/40">Total histórico</p>
                <p className="mt-1 text-[26px] font-extrabold tracking-tight">{money(totalEarned)}</p>
                <div className="mt-2 flex items-center gap-2 text-[10px] text-white/50">
                  <CheckCircle2 className="h-3 w-3 text-emerald-400" /> {myBookings.length} viajes completados
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
                  <div className="rounded-lg bg-white/[0.06] p-2"><p className="text-white/40">Liquidado</p><p className="font-bold">{money(paidPayouts)}</p></div>
                  <div className="rounded-lg bg-white/[0.06] p-2"><p className="text-white/40">Pendiente</p><p className="font-bold">{money(pendingPayouts)}</p></div>
                </div>
              </div>
              <div className="rounded-2xl border border-ink-200 p-4">
                <p className="text-[11px] font-bold text-ink-800">Comisión de plataforma</p>
                <p className="mt-0.5 text-[10px] text-ink-400">20 % sobre la tarifa de cada viaje</p>
                <p className="mt-2 text-[18px] font-extrabold text-ink-950">{money(myBookings.reduce((s, b) => s + (b.commission || b.fare * 0.2), 0))}</p>
                <p className="text-[9.5px] text-ink-400">Comisiones generadas en la demo</p>
              </div>
            </div>
          </div>
        )}

        {tab === 'transactions' && (
          <div>
            <div className="flex justify-end border-b border-ink-100 p-3">
              <SearchInput value={query} onChange={setQuery} placeholder="Buscar transacción…" className="sm:w-64" />
            </div>
            <DataTable
              columns={txColumns}
              data={txRows}
              pageSize={7}
              initialSort={{ key: 'createdAt', dir: 'desc' }}
              onRowClick={setSelected}
              empty={<EmptyState icon={Receipt} title="Sin transacciones" description="Los pagos de tus viajes aparecerán aquí." />}
            />
          </div>
        )}

        {tab === 'payouts' && (
          <div>
            {myPayouts.length === 0 ? (
              <EmptyState icon={Wallet} title="Sin liquidaciones" description="Solicita una liquidación cuando tengas saldo disponible." action={<Button size="sm" onClick={() => setPayoutOpen(true)}>Solicitar liquidación</Button>} />
            ) : (
              <div className="divide-y divide-ink-100">
                {myPayouts.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                    <span className={cn('grid h-9 w-9 place-items-center rounded-lg', p.status === 'paid' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600')}>
                      <Landmark className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-semibold text-ink-800">{p.id} · {p.method}</p>
                      <p className="text-[10px] text-ink-400">Solicitado {relativeTime(p.requestedAt)}{p.paidAt ? ` · pagado ${formatDate(p.paidAt)}` : ''}</p>
                      <p className="text-[9.5px] text-ink-400">{p.iban}</p>
                    </div>
                    <p className="text-[13px] font-extrabold text-ink-950">{money(p.amount)}</p>
                    <StatusBadge map={payoutStatus} value={p.status} />
                  </div>
                ))}
              </div>
            )}
            <div className="border-t border-ink-100 p-3">
              <InfoBanner tone="slate">
                Las liquidaciones se ejecutan desde el panel administrativo → Pagos. Ninguna transferencia es real.
              </InfoBanner>
            </div>
          </div>
        )}

        {tab === 'collections' && (
          <div>
            {myCollections.length === 0 ? (
              <EmptyState icon={Banknote} title="Sin cobros en efectivo" description="Cuando un cliente pague en efectivo, aparecerá el importe a liquidar." />
            ) : (
              <div className="divide-y divide-ink-100">
                {myCollections.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-100 text-ink-500"><Banknote className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-semibold text-ink-800">{c.id} · {c.bookingId}</p>
                      <p className="text-[10px] text-ink-400">Vence {formatDate(c.dueAt)} · {c.note || 'Sin notas'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[12.5px] font-bold text-ink-950">{money(c.amount)}</p>
                      <p className="text-[9.5px] text-ink-400">Comisión {money(c.commission)}</p>
                    </div>
                    <Badge tone={c.status === 'settled' ? 'green' : c.status === 'overdue' ? 'red' : c.status === 'cancelled' ? 'slate' : 'amber'}>
                      {c.status === 'settled' ? 'Liquidado' : c.status === 'overdue' ? 'Vencido' : c.status === 'cancelled' ? 'Cancelado' : 'Pendiente'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            <div className="border-t border-ink-100 p-3">
              <InfoBanner tone="amber">
                En la demo, los cobros en efectivo se concilian manualmente desde administración. No hay deuda real.
              </InfoBanner>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={payoutOpen}
        onClose={() => setPayoutOpen(false)}
        title="Solicitar liquidación"
        description="La solicitud se registrará en el módulo de soporte y tesorería de la demo."
        footer={<><Button variant="secondary" onClick={() => setPayoutOpen(false)}>Cancelar</Button><Button icon={Send} onClick={requestPayout}>Enviar solicitud</Button></>}
      >
        <div className="space-y-3.5">
          <div className="rounded-xl bg-emerald-50 p-3 text-[11.5px] text-emerald-800">
            Saldo disponible en la demo: <b>{money(available)}</b>
          </div>
          <Field label="Importe a solicitar" required hint="Puedes solicitar cualquier importe hasta el saldo disponible.">
            <div className="relative">
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className="input pr-10 text-[13px]"
                inputMode="decimal"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-bold text-ink-400">€</span>
            </div>
          </Field>
          <Field label="Método de cobro">
            <Select value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value)}>
              <option>Transferencia SEPA</option>
              <option>Bizum</option>
              <option>Monedero MOVEGO</option>
            </Select>
          </Field>
          <InfoBanner tone="slate">
            Los datos bancarios son ficticios. La liquidación se marca como pagada desde administración y no genera ningún movimiento real.
          </InfoBanner>
        </div>
      </Modal>

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Transacción ${selected.id}` : ''}
        subtitle={selected ? formatDateTime(selected.createdAt) : ''}
        footer={selected && <Button variant="secondary" size="sm" icon={X} onClick={() => setSelected(null)}>Cerrar</Button>}
      >
        {selected && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-navy-950 to-emerald-900 p-5 text-white">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">Ganancia neta</p>
              <p className="mt-1 text-[30px] font-extrabold">{money(selected.driverEarning)}</p>
              <div className="mt-2 flex items-center gap-2">
                <StatusBadge map={paymentStatus} value={selected.status} />
                <span className="text-[10px] text-white/50">{paymentMethodLabel(selected.method)}</span>
              </div>
            </div>
            <div className="space-y-2 text-[12px]">
              {[
                ['Viaje', selected.bookingId || '—'],
                ['Tarifa cobrada', money(selected.amount)],
                ['Comisión plataforma', money(selected.commission)],
                ['Método', paymentMethodLabel(selected.method)],
                ['Nota', selected.note || '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-4 border-b border-ink-50 pb-2 last:border-0">
                  <span className="text-ink-400">{k}</span>
                  <span className="text-right font-semibold text-ink-800">{v}</span>
                </div>
              ))}
            </div>
            <InfoBanner tone="slate">Transacción simulada de la contabilidad de MOVEGO.</InfoBanner>
          </div>
        )}
      </Drawer>
    </div>
  )
}
