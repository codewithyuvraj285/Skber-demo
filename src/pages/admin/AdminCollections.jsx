import { useMemo, useState } from 'react'
import {
  Banknote,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  Download,
  HandCoins,
  Plus,
  ShieldCheck,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  cn,
  downloadCSV,
  formatDate,
  formatDateTime,
  money,
} from '../../lib/utils'
import {
  Avatar,
  Badge,
  Button,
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
  Tabs,
} from '../../components/ui'

const COLLECTION_STATUS = {
  pending: { label: 'Pendiente', tone: 'amber' },
  overdue: { label: 'Vencido', tone: 'red' },
  settled: { label: 'Liquidado', tone: 'green' },
  cancelled: { label: 'Cancelado', tone: 'slate' },
}

export default function AdminCollections() {
  const { collections, drivers, bookings, settleCollection, addCollection, toast } = useApp()
  const [tab, setTab] = useState('pending')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({ driverId: 'd1', bookingId: '', amount: '', commission: '', dueAt: '', note: '' })
  const [error, setError] = useState('')

  const sorted = useMemo(
    () => [...collections].sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt)),
    [collections],
  )

  const filtered = useMemo(
    () =>
      sorted.filter((c) => {
        if (tab === 'pending' && !['pending', 'overdue'].includes(c.status)) return false
        if (tab === 'settled' && c.status !== 'settled') return false
        if (tab === 'cancelled' && c.status !== 'cancelled') return false
        if (query) {
          const q = query.toLowerCase()
          const driver = drivers.find((d) => d.id === c.driverId)
          return `${c.id} ${c.bookingId} ${driver?.name || ''}`.toLowerCase().includes(q)
        }
        return true
      }),
    [sorted, tab, query, drivers],
  )

  const current = selected ? collections.find((c) => c.id === selected) : null
  const currentDriver = current ? drivers.find((d) => d.id === current.driverId) : null

  const pendingTotal = collections.filter((c) => c.status === 'pending').reduce((s, c) => s + c.amount, 0)
  const overdueTotal = collections.filter((c) => c.status === 'overdue').reduce((s, c) => s + c.amount, 0)
  const settledTotal = collections.filter((c) => c.status === 'settled').reduce((s, c) => s + c.amount, 0)
  const commissionTotal = collections.filter((c) => c.status !== 'cancelled').reduce((s, c) => s + c.commission, 0)

  const create = () => {
    const amount = Number(String(form.amount).replace(',', '.'))
    if (!amount || amount <= 0) {
      setError('Introduce un importe válido.')
      return
    }
    addCollection({
      driverId: form.driverId,
      bookingId: form.bookingId,
      amount,
      commission: form.commission ? Number(String(form.commission).replace(',', '.')) : amount * 0.2,
      dueAt: form.dueAt ? new Date(`${form.dueAt}T12:00:00`).toISOString() : undefined,
      note: form.note,
    })
    setCreateOpen(false)
    setForm({ driverId: 'd1', bookingId: '', amount: '', commission: '', dueAt: '', note: '' })
    setError('')
  }

  const exportCsv = () => {
    downloadCSV('movego-cobros.csv', [
      ['MOVEGO · Cobros en efectivo (DEMO)'],
      [],
      ['ID', 'Conductor', 'Reserva', 'Importe', 'Comisión', 'Estado', 'Vence', 'Nota'],
      ...filtered.map((c) => [
        c.id,
        drivers.find((d) => d.id === c.driverId)?.name || '—',
        c.bookingId,
        c.amount.toFixed(2),
        c.commission.toFixed(2),
        COLLECTION_STATUS[c.status]?.label || c.status,
        formatDate(c.dueAt),
        c.note,
      ]),
      [],
      ['Datos ficticios sin validez fiscal.'],
    ])
    toast('Cobros exportados.', 'success')
  }

  const columns = [
    { key: 'id', label: 'Cobro', sortable: true, render: (c) => <div><p className="font-bold text-ink-900">{c.id}</p><p className="text-[10px] text-ink-400">{c.bookingId}</p></div> },
    {
      key: 'driverId',
      label: 'Conductor',
      render: (c) => {
        const d = drivers.find((x) => x.id === c.driverId)
        return (
          <div className="flex items-center gap-2">
            <Avatar name={d?.name || 'Conductor'} size={26} />
            <span className="text-[11.5px] text-ink-600">{d?.name || '—'}</span>
          </div>
        )
      },
    },
    { key: 'amount', label: 'Efectivo', sortable: true, render: (c) => <span className="font-bold text-ink-900">{money(c.amount)}</span> },
    { key: 'commission', label: 'Comisión', sortable: true, render: (c) => <span className="text-[11.5px] text-ink-500">{money(c.commission)}</span> },
    { key: 'dueAt', label: 'Vence', sortable: true, render: (c) => <span className={cn('text-[11px]', c.status === 'overdue' ? 'font-semibold text-red-600' : 'text-ink-500')}>{formatDate(c.dueAt)}</span> },
    {
      key: 'status',
      label: 'Estado',
      sortable: true,
      render: (c) => <Badge tone={COLLECTION_STATUS[c.status]?.tone} dot>{COLLECTION_STATUS[c.status]?.label || c.status}</Badge>,
    },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Cobros"
        subtitle="Conciliación del efectivo entregado por los conductores y comisiones pendientes."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Button icon={Plus} onClick={() => setCreateOpen(true)}>Registrar cobro</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Pendiente" value={money(pendingTotal)} icon={Clock3} tone="amber" sub={`${collections.filter((c) => c.status === 'pending').length} cobros`} />
        <StatCard label="Vencido" value={money(overdueTotal)} icon={CircleAlert} tone="red" sub="Requiere seguimiento" />
        <StatCard label="Liquidado" value={money(settledTotal)} icon={Check} tone="green" sub="Histórico simulado" />
        <StatCard label="Comisiones" value={money(commissionTotal)} icon={HandCoins} tone="brand" sub="Sobre efectivo" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'pending', label: 'Pendientes', count: collections.filter((c) => ['pending', 'overdue'].includes(c.status)).length },
              { id: 'settled', label: 'Liquidados', count: collections.filter((c) => c.status === 'settled').length },
              { id: 'cancelled', label: 'Cancelados', count: collections.filter((c) => c.status === 'cancelled').length },
              { id: 'all', label: 'Todos', count: collections.length },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Cobro, reserva o conductor…" className="sm:w-64" />
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={8}
          initialSort={{ key: 'dueAt', dir: 'asc' }}
          onRowClick={(c) => setSelected(c.id)}
          empty={<EmptyState icon={Banknote} title="Sin cobros" description="No hay cobros que coincidan con el filtro." action={<Button size="sm" onClick={() => setCreateOpen(true)}>Registrar cobro</Button>} />}
        />
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-ink-200 bg-white/60 p-3 text-[10px] text-ink-400">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Los cobros en efectivo son simulados. En un sistema real se conciliarían con la pasarela de pagos y la contabilidad de la plataforma.
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current ? `Cobro ${current.id}` : ''}
        subtitle={current ? `Vence ${formatDate(current.dueAt)} · ${COLLECTION_STATUS[current.status]?.label}` : ''}
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setSelected(null)}>Cerrar</Button>
              {['pending', 'overdue'].includes(current.status) && (
                <Button variant="success" size="sm" icon={Check} onClick={() => { settleCollection(current.id); setSelected(null) }}>Marcar liquidado</Button>
              )}
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-700 p-5 text-white">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/50">Efectivo a liquidar</p>
              <p className="mt-1 text-[30px] font-extrabold tracking-tight">{money(current.amount)}</p>
              <p className="mt-1 text-[11px] text-white/70">Comisión: {money(current.commission)}</p>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-ink-200 p-3">
              <Avatar name={currentDriver?.name || 'Conductor'} size={38} />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-bold text-ink-900">{currentDriver?.name || '—'}</p>
                <p className="text-[10px] text-ink-400">{currentDriver?.phone} · {currentDriver?.bank}</p>
              </div>
              <Badge tone={COLLECTION_STATUS[current.status]?.tone}>{COLLECTION_STATUS[current.status]?.label}</Badge>
            </div>
            <div className="space-y-2 text-[12px]">
              {[
                ['Reserva', current.bookingId],
                ['Método', 'Efectivo'],
                ['Vencimiento', formatDate(current.dueAt)],
                ['Liquidado', current.settledAt ? formatDateTime(current.settledAt) : 'Pendiente'],
                ['Nota', current.note || '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-4 border-b border-ink-50 pb-2 last:border-0">
                  <span className="text-ink-400">{k}</span>
                  <span className="text-right font-semibold text-ink-800">{v}</span>
                </div>
              ))}
            </div>
            <div className="rounded-xl bg-ink-50 p-3 text-[10.5px] leading-relaxed text-ink-500">
              La liquidación manual actualiza el estado del cobro en la demo. No se genera ningún movimiento bancario.
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Registrar cobro en efectivo"
        description="Crea un cobro manual simulado para un conductor."
        footer={<><Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancelar</Button><Button icon={Check} onClick={create}>Registrar</Button></>}
      >
        <div className="space-y-3.5">
          <Field label="Conductor" required>
            <Select value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })}>
              {drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </Field>
          <Field label="Reserva asociada (opcional)">
            <Select value={form.bookingId} onChange={(e) => setForm({ ...form, bookingId: e.target.value })}>
              <option value="">Sin reserva</option>
              {bookings.filter((b) => b.status === 'completed').slice(0, 30).map((b) => <option key={b.id} value={b.id}>{b.id} · {b.from.name} → {b.to.name}</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Importe" required>
              <Input value={form.amount} onChange={(e) => { setForm({ ...form, amount: e.target.value }); setError('') }} placeholder="0,00" inputMode="decimal" />
            </Field>
            <Field label="Comisión" hint="Por defecto, 20 %.">
              <Input value={form.commission} onChange={(e) => setForm({ ...form, commission: e.target.value })} placeholder="0,00" inputMode="decimal" />
            </Field>
          </div>
          <Field label="Vencimiento">
            <Input type="date" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} />
          </Field>
          <Field label="Nota">
            <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Ej. Liquidación semanal de efectivo" />
          </Field>
          {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
        </div>
      </Modal>
    </div>
  )
}
