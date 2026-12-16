import { useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Check,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  CreditCard,
  Download,
  HandCoins,
  Landmark,
  Plus,
  Receipt,
  RotateCcw,
  TrendingUp,
  Wallet,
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
import {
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

const payoutStatus = {
  pending: { es: 'Pendiente', tone: 'amber' },
  paid: { es: 'Pagado', tone: 'green' },
  processing: { es: 'Procesando', tone: 'blue' },
  failed: { es: 'Fallido', tone: 'red' },
}

const METHOD_ICON = { card: CreditCard, wallet: Wallet, cash: Banknote, bizum: HandCoins }

export default function AdminPayments() {
  const { transactions, payouts, drivers, customers, refundTransaction, payPayout, createPayout, toast } = useApp()
  const [tab, setTab] = useState('transactions')
  const [query, setQuery] = useState('')
  const [method, setMethod] = useState('all')
  const [selected, setSelected] = useState(null)
  const [refundTarget, setRefundTarget] = useState(null)
  const [payoutOpen, setPayoutOpen] = useState(false)
  const [payoutForm, setPayoutForm] = useState({ driverId: 'd1', amount: '', method: 'Transferencia SEPA', note: '' })
  const [payoutError, setPayoutError] = useState('')

  const sortedTx = useMemo(
    () => [...transactions].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [transactions],
  )

  const filteredTx = useMemo(
    () =>
      sortedTx.filter((t) => {
        if (method !== 'all' && t.method !== method) return false
        if (query) {
          const q = query.toLowerCase()
          const customer = customers.find((c) => c.id === t.customerId)
          const driver = drivers.find((d) => d.id === t.driverId)
          return `${t.id} ${t.bookingId} ${customer?.name || ''} ${driver?.name || ''}`.toLowerCase().includes(q)
        }
        return true
      }),
    [sortedTx, method, query, customers, drivers],
  )

  const current = selected ? transactions.find((t) => t.id === selected) : null
  const currentCustomer = current ? customers.find((c) => c.id === current.customerId) : null
  const currentDriver = current ? drivers.find((d) => d.id === current.driverId) : null

  const paid = transactions.filter((t) => t.status === 'completed').reduce((s, t) => s + t.amount, 0)
  const pending = transactions.filter((t) => t.status === 'pending').reduce((s, t) => s + t.amount, 0)
  const refunded = transactions.filter((t) => t.status === 'refunded').reduce((s, t) => s + t.amount, 0)
  const commissions = transactions.filter((t) => t.status !== 'refunded').reduce((s, t) => s + (t.commission || 0), 0)
  const pendingPayouts = payouts.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amount, 0)

  const byMethod = ['card', 'wallet', 'cash', 'bizum'].map((m) => ({
    method: m,
    count: transactions.filter((t) => t.method === m).length,
    amount: transactions.filter((t) => t.method === m && t.status !== 'refunded').reduce((s, t) => s + t.amount, 0),
  }))

  const columns = [
    {
      key: 'id',
      label: 'Transacción',
      sortable: true,
      render: (t) => (
        <div>
          <p className="font-bold text-ink-900">{t.id}</p>
          <p className="text-[10px] text-ink-400">{t.bookingId || '—'} · {t.type === 'refund' ? 'Reembolso' : 'Viaje'}</p>
        </div>
      ),
    },
    { key: 'createdAt', label: 'Fecha', sortable: true, render: (t) => <span className="text-[11px] text-ink-500">{formatDateTime(t.createdAt)}</span> },
    {
      key: 'customerId',
      label: 'Cliente',
      render: (t) => <span className="text-[11.5px] text-ink-600">{customers.find((c) => c.id === t.customerId)?.name || '—'}</span>,
    },
    {
      key: 'driverId',
      label: 'Conductor',
      render: (t) => <span className="text-[11.5px] text-ink-600">{drivers.find((d) => d.id === t.driverId)?.name || '—'}</span>,
    },
    {
      key: 'method',
      label: 'Método',
      render: (t) => {
        const Icon = METHOD_ICON[t.method] || CreditCard
        return <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-500"><Icon className="h-3 w-3" /> {paymentMethodLabel(t.method)}</span>
      },
    },
    { key: 'amount', label: 'Importe', sortable: true, render: (t) => <span className={cn('font-bold', t.type === 'refund' ? 'text-red-500' : 'text-ink-900')}>{t.type === 'refund' ? '−' : ''}{money(t.amount)}</span> },
    { key: 'commission', label: 'Comisión', sortable: true, render: (t) => <span className="text-[11px] text-ink-500">{money(t.commission)}</span> },
    { key: 'status', label: 'Estado', sortable: true, render: (t) => <StatusBadge map={paymentStatus} value={t.status} /> },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  const exportCsv = () => {
    downloadCSV('movego-pagos.csv', [
      ['MOVEGO · Pagos y transacciones (DEMO)'],
      ['Generado', formatDateTime(new Date().toISOString())],
      [],
      ['ID', 'Fecha', 'Reserva', 'Cliente', 'Conductor', 'Método', 'Importe', 'Comisión', 'Estado', 'Nota'],
      ...sortedTx.map((t) => [
        t.id,
        formatDateTime(t.createdAt),
        t.bookingId,
        customers.find((c) => c.id === t.customerId)?.name || '—',
        drivers.find((d) => d.id === t.driverId)?.name || '—',
        t.method,
        t.amount.toFixed(2),
        (t.commission || 0).toFixed(2),
        t.status,
        t.note || '',
      ]),
      [],
      ['Datos ficticios sin validez fiscal.'],
    ])
    toast('Movimientos exportados.', 'success')
  }

  const submitPayout = () => {
    const amount = Number(String(payoutForm.amount).replace(',', '.'))
    if (!amount || amount <= 0) {
      setPayoutError('Introduce un importe válido.')
      return
    }
    const driver = drivers.find((d) => d.id === payoutForm.driverId)
    createPayout({
      driverId: payoutForm.driverId,
      amount,
      method: payoutForm.method,
      iban: driver?.bank,
      note: payoutForm.note || 'Liquidación creada desde administración.',
    })
    setPayoutOpen(false)
    setPayoutForm({ driverId: 'd1', amount: '', method: 'Transferencia SEPA', note: '' })
    setPayoutError('')
  }

  return (
    <div>
      <PageHeader
        title="Pagos"
        subtitle="Cobros, comisiones, reembolsos y liquidaciones simuladas de la plataforma."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Button icon={Plus} onClick={() => setPayoutOpen(true)}>Crear liquidación</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Cobrado (simulado)" value={money(paid)} icon={Wallet} tone="green" sub={`${transactions.filter((t) => t.status === 'completed').length} pagos`} />
        <StatCard label="Pendiente de cobro" value={money(pending)} icon={Clock3} tone="amber" sub="Efectivo o tarjeta" />
        <StatCard label="Comisiones plataforma" value={money(commissions)} icon={TrendingUp} tone="brand" sub="Histórico demo" />
        <StatCard label="Liquidaciones pendientes" value={money(pendingPayouts)} icon={Landmark} tone="violet" sub={`${payouts.filter((p) => p.status === 'pending').length} solicitudes`} />
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {byMethod.map((m) => {
          const Icon = METHOD_ICON[m.method]
          return (
            <div key={m.method} className="card flex items-center gap-3 p-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink-100 text-ink-600"><Icon className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10.5px] font-semibold text-ink-500">{paymentMethodLabel(m.method)}</p>
                <p className="text-[15px] font-extrabold text-ink-950">{money(m.amount)}</p>
              </div>
              <Badge tone="slate">{m.count}</Badge>
            </div>
          )
        })}
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'transactions', label: 'Movimientos', count: transactions.length },
              { id: 'payouts', label: 'Liquidaciones', count: payouts.length },
              { id: 'refunds', label: 'Reembolsos', count: transactions.filter((t) => t.status === 'refunded').length },
            ]}
          />
          {tab === 'transactions' && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select value={method} onChange={(e) => setMethod(e.target.value)} className="!h-9 !py-1.5 sm:w-44">
                <option value="all">Todos los métodos</option>
                <option value="card">Tarjeta</option>
                <option value="wallet">Monedero</option>
                <option value="cash">Efectivo</option>
                <option value="bizum">Bizum</option>
              </Select>
              <SearchInput value={query} onChange={setQuery} placeholder="ID, cliente, conductor…" className="sm:w-64" />
            </div>
          )}
        </div>

        {tab === 'transactions' && (
          <DataTable
            columns={columns}
            data={filteredTx}
            pageSize={8}
            initialSort={{ key: 'createdAt', dir: 'desc' }}
            onRowClick={(t) => setSelected(t.id)}
            empty={<EmptyState icon={Receipt} title="Sin movimientos" description="Ajusta los filtros para ver otros pagos." />}
          />
        )}

        {tab === 'refunds' && (
          <div className="divide-y divide-ink-100">
            {transactions.filter((t) => t.status === 'refunded').length === 0 ? (
              <EmptyState icon={RotateCcw} title="Sin reembolsos" description="Los reembolsos simulados aparecerán aquí." />
            ) : (
              transactions.filter((t) => t.status === 'refunded').map((t) => (
                <button key={t.id} onClick={() => setSelected(t.id)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-ink-50/60">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-red-50 text-red-500"><ArrowDownLeft className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-ink-800">{t.id} · {t.bookingId}</p>
                    <p className="text-[10px] text-ink-400">{customers.find((c) => c.id === t.customerId)?.name || '—'} · {formatDateTime(t.createdAt)}</p>
                    <p className="mt-0.5 truncate text-[10px] text-ink-400">{t.note}</p>
                  </div>
                  <p className="text-[12px] font-bold text-red-500">−{money(t.amount)}</p>
                  <ChevronRight className="h-4 w-4 text-ink-300" />
                </button>
              ))
            )}
          </div>
        )}

        {tab === 'payouts' && (
          <div className="divide-y divide-ink-100">
            {payouts.length === 0 ? (
              <EmptyState icon={Landmark} title="Sin liquidaciones" description="Crea una liquidación simulada para un conductor." action={<Button size="sm" onClick={() => setPayoutOpen(true)}>Crear liquidación</Button>} />
            ) : (
              [...payouts].sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt)).map((p) => {
                const driver = drivers.find((d) => d.id === p.driverId)
                return (
                  <div key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                    <span className={cn('grid h-9 w-9 place-items-center rounded-lg', p.status === 'paid' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600')}>
                      <Landmark className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-semibold text-ink-800">{p.id} · {driver?.name || p.driverId}</p>
                      <p className="text-[10px] text-ink-400">{p.method} · {p.iban} · solicitado {relativeTime(p.requestedAt)}</p>
                      {p.note && <p className="mt-0.5 text-[9.5px] text-ink-400">{p.note}</p>}
                    </div>
                    <p className="text-[13px] font-extrabold text-ink-950">{money(p.amount)}</p>
                    <StatusBadge map={payoutStatus} value={p.status} />
                    {p.status === 'pending' ? (
                      <Button size="sm" variant="success" icon={Check} onClick={() => payPayout(p.id)}>Marcar pagado</Button>
                    ) : (
                      <span className="text-[10px] text-ink-400">{p.paidAt ? formatDate(p.paidAt) : ''}</span>
                    )}
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current ? `Transacción ${current.id}` : ''}
        subtitle={current ? `${formatDateTime(current.createdAt)} · ${current.type === 'refund' ? 'Reembolso' : 'Pago de viaje'}` : ''}
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setSelected(null)}>Cerrar</Button>
              {current.status === 'completed' && current.type !== 'refund' && (
                <Button variant="danger" size="sm" icon={RotateCcw} onClick={() => { setRefundTarget(current); setSelected(null) }}>Reembolsar</Button>
              )}
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className={cn('rounded-2xl p-5 text-white', current.type === 'refund' ? 'bg-gradient-to-br from-red-600 to-rose-800' : 'bg-gradient-to-br from-navy-950 to-emerald-900')}>
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">{current.type === 'refund' ? 'Importe reembolsado' : 'Importe del pago'}</p>
              <p className="mt-1 text-[30px] font-extrabold tracking-tight">{money(current.amount)}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusBadge map={paymentStatus} value={current.status} />
                <span className="inline-flex items-center gap-1 text-[10px] text-white/60">
                  {current.type === 'refund' ? <ArrowDownLeft className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}
                  {paymentMethodLabel(current.method)}
                </span>
              </div>
            </div>
            <div className="space-y-2 text-[12px]">
              {[
                ['Reserva', current.bookingId || '—'],
                ['Cliente', currentCustomer?.name || '—'],
                ['Conductor', currentDriver?.name || '—'],
                ['Comisión', money(current.commission)],
                ['Ganancia conductor', money(current.driverEarning)],
                ['Estado', paymentStatus[current.status]?.es || current.status],
                ['Nota', current.note || '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-4 border-b border-ink-50 pb-2 last:border-0">
                  <span className="text-ink-400">{k}</span>
                  <span className="text-right font-semibold text-ink-800">{v}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-ink-50 p-3 text-[10.5px] text-ink-500">
              <CircleDollarSign className="h-3.5 w-3.5 shrink-0" />
              Transacción simulada: no se ha contactado con ninguna pasarela de pago real.
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={payoutOpen}
        onClose={() => setPayoutOpen(false)}
        title="Crear liquidación"
        description="Registra una liquidación manual simulada para un conductor."
        footer={<><Button variant="secondary" onClick={() => setPayoutOpen(false)}>Cancelar</Button><Button icon={Check} onClick={submitPayout}>Crear liquidación</Button></>}
      >
        <div className="space-y-3.5">
          <Field label="Conductor" required>
            <Select value={payoutForm.driverId} onChange={(e) => setPayoutForm({ ...payoutForm, driverId: e.target.value })}>
              {drivers.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.bank || 'sin cuenta'}</option>)}
            </Select>
          </Field>
          <Field label="Importe" required>
            <div className="relative">
              <Input value={payoutForm.amount} onChange={(e) => { setPayoutForm({ ...payoutForm, amount: e.target.value }); setPayoutError('') }} placeholder="0,00" inputMode="decimal" className="pr-10" />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-bold text-ink-400">€</span>
            </div>
          </Field>
          <Field label="Método">
            <Select value={payoutForm.method} onChange={(e) => setPayoutForm({ ...payoutForm, method: e.target.value })}>
              <option>Transferencia SEPA</option>
              <option>Bizum</option>
              <option>Monedero MOVEGO</option>
            </Select>
          </Field>
          <Field label="Nota">
            <Input value={payoutForm.note} onChange={(e) => setPayoutForm({ ...payoutForm, note: e.target.value })} placeholder="Ej. Liquidación semanal" />
          </Field>
          {payoutError && <p className="text-[11px] font-medium text-red-600">{payoutError}</p>}
        </div>
      </Modal>

      <ConfirmModal
        open={!!refundTarget}
        onClose={() => setRefundTarget(null)}
        onConfirm={() => {
          refundTransaction(refundTarget.id, 'Reembolso manual aprobado desde administración (demo).')
          setRefundTarget(null)
        }}
        title="¿Procesar reembolso?"
        description="El movimiento se marcará como reembolsado en la demo. No se devuelve dinero real."
        confirmLabel="Reembolsar importe"
      >
        {refundTarget && (
          <div className="rounded-xl bg-ink-50 p-3 text-[11.5px] text-ink-600">
            <p className="font-semibold text-ink-800">{refundTarget.id} · {refundTarget.bookingId}</p>
            <p>{refundTarget.type === 'refund' ? 'Reembolso' : 'Pago'} de {money(refundTarget.amount)} · {paymentMethodLabel(refundTarget.method)}</p>
          </div>
        )}
      </ConfirmModal>
    </div>
  )
}
