import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  Check,
  ChevronRight,
  CreditCard,
  Download,
  Landmark,
  Plus,
  Receipt,
  RefreshCcw,
  Search,
  ShieldCheck,
  Smartphone,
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
} from '../../lib/utils'
import {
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
  StatusBadge,
  Tabs,
  InfoBanner,
} from '../../components/ui'

export default function CustomerPayments() {
  const { session, customers, transactions, bookings, updateCustomer, createTicket, toast } = useApp()
  const navigate = useNavigate()
  const customer = customers.find((c) => c.id === session.customerId) || customers[0]
  const [tab, setTab] = useState('movements')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [addOpen, setAddOpen] = useState(false)
  const [refundOpen, setRefundOpen] = useState(null)
  const [refundReason, setRefundReason] = useState('')
  const [cardForm, setCardForm] = useState({ holder: customer?.name || '', number: '', expiry: '', cvv: '' })
  const [cardError, setCardError] = useState('')

  const myTx = useMemo(
    () =>
      transactions
        .filter((t) => t.customerId === customer?.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [transactions, customer],
  )
  const completedTx = myTx.filter((t) => t.type === 'trip' && t.status === 'completed')
  const totalPaid = completedTx.reduce((sum, t) => sum + t.amount, 0)
  const pending = myTx.filter((t) => t.status === 'pending').reduce((sum, t) => sum + t.amount, 0)
  const refunded = myTx.filter((t) => t.status === 'refunded').reduce((sum, t) => sum + t.amount, 0)

  const rows = myTx.filter((t) => {
    if (!query) return true
    const booking = bookings.find((b) => b.id === t.bookingId)
    return `${t.id} ${t.bookingId} ${booking?.to?.name || ''}`.toLowerCase().includes(query.toLowerCase())
  })

  const addCard = () => {
    if (!cardForm.holder.trim() || !cardForm.number.trim() || !cardForm.expiry.trim() || !cardForm.cvv.trim()) {
      setCardError('Completa todos los campos de la tarjeta simulada.')
      return
    }
    const digits = cardForm.number.replace(/\s/g, '')
    if (!/^\d{16}$/.test(digits)) {
      setCardError('El número debe tener 16 dígitos (datos ficticios).')
      return
    }
    if (!/^\d{2}\/\d{2}$/.test(cardForm.expiry)) {
      setCardError('La caducidad debe tener formato MM/AA.')
      return
    }
    updateCustomer(customer.id, { card: digits.slice(-4), cardHolder: cardForm.holder })
    setAddOpen(false)
    setCardError('')
    toast('Método de pago simulado añadido. No se ha validado ninguna tarjeta real.', 'success', 'Método añadido')
  }

  const requestRefund = () => {
    if (!refundReason.trim()) {
      toast('Indica el motivo de la solicitud.', 'warning')
      return
    }
    createTicket({
      customerId: customer.id,
      subject: `Solicitud de reembolso · ${refundOpen.id}`,
      category: 'Pagos',
      priority: 'high',
      message: `${refundReason} — Transacción ${refundOpen.id}, viaje ${refundOpen.bookingId}, importe ${money(refundOpen.amount)}.`,
    })
    setRefundOpen(null)
    setRefundReason('')
  }

  const downloadInvoice = (t) => {
    const b = bookings.find((x) => x.id === t.bookingId)
    downloadCSV(`movego-factura-${t.id}.csv`, [
      ['MOVEGO · Factura simplificada (DEMO)'],
      ['Número', t.id],
      ['Fecha', formatDateTime(t.createdAt)],
      ['Cliente', customer?.name],
      ['NIF', 'DEMO-00000000'],
      ['Concepto', b ? `Servicio de transporte ${b.from.name} → ${b.to.name}` : 'Servicio de transporte'],
      ['Base imponible', (t.amount / 1.21).toFixed(2)],
      ['IVA (21 %)', (t.amount - t.amount / 1.21).toFixed(2)],
      ['Total', t.amount.toFixed(2)],
      ['Estado', t.status],
      ['Este documento es ficticio y no tiene validez fiscal.'],
    ])
    toast('Factura de demostración descargada.', 'success')
  }

  const columns = [
    {
      key: 'id',
      label: 'Transacción',
      sortable: true,
      render: (t) => (
        <div>
          <p className="font-bold text-ink-900">{t.id}</p>
          <p className="mt-0.5 text-[10px] text-ink-400">{t.type === 'trip' ? 'Viaje' : t.type === 'refund' ? 'Reembolso' : 'Movimiento'} · {t.bookingId || '—'}</p>
        </div>
      ),
    },
    {
      key: 'concept',
      label: 'Concepto',
      render: (t) => {
        const b = bookings.find((x) => x.id === t.bookingId)
        return <span className="text-[12px] text-ink-600">{b ? `${b.from.name} → ${b.to.name}` : t.note || '—'}</span>
      },
    },
    {
      key: 'createdAt',
      label: 'Fecha',
      sortable: true,
      render: (t) => <span className="text-[11.5px] text-ink-500">{formatDate(t.createdAt)}</span>,
    },
    {
      key: 'method',
      label: 'Método',
      render: (t) => (
        <span className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-500">
          {t.method === 'card' ? <CreditCard className="h-3.5 w-3.5 text-ink-400" /> : <Banknote className="h-3.5 w-3.5 text-ink-400" />}
          {paymentMethodLabel(t.method)}
        </span>
      ),
    },
    {
      key: 'amount',
      label: 'Importe',
      sortable: true,
      render: (t) => (
        <span className={cn('font-bold', t.type === 'refund' ? 'text-emerald-600' : 'text-ink-900')}>
          {t.type === 'refund' ? '+' : ''}{money(t.amount)}
        </span>
      ),
    },
    { key: 'status', label: 'Estado', sortable: true, render: (t) => <StatusBadge map={paymentStatus} value={t.status} /> },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Pagos"
        subtitle="Consulta tus movimientos, métodos de pago y facturas simuladas."
        actions={<Button variant="secondary" icon={Plus} onClick={() => setAddOpen(true)}>Añadir método</Button>}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total pagado', value: money(totalPaid), icon: CreditCard, cls: 'bg-brand-50 text-brand-600' },
          { label: 'Pagos pendientes', value: money(pending), icon: RefreshCcw, cls: 'bg-amber-50 text-amber-600' },
          { label: 'Reembolsado', value: money(refunded), icon: ArrowDownLeft, cls: 'bg-emerald-50 text-emerald-600' },
          { label: 'Movimientos', value: myTx.length, icon: Receipt, cls: 'bg-violet-50 text-violet-600' },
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

      <div className="mb-4 grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'movements', label: 'Movimientos', count: myTx.length },
                { id: 'methods', label: 'Métodos' },
                { id: 'invoices', label: 'Facturas', count: completedTx.length },
              ]}
            />
            {tab === 'movements' && <SearchInput value={query} onChange={setQuery} placeholder="Buscar movimiento…" className="sm:w-60" />}
          </div>
          {tab === 'movements' && (
            <DataTable
              columns={columns}
              data={rows}
              pageSize={6}
              onRowClick={setSelected}
              initialSort={{ key: 'createdAt', dir: 'desc' }}
              empty={<EmptyState icon={Receipt} title="Sin movimientos" description="Los pagos de tus viajes aparecerán aquí." />}
            />
          )}
          {tab === 'methods' && (
            <div className="p-4">
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-brand-800 p-5 text-white shadow-lift">
                <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full border border-white/10" />
                <div className="absolute -bottom-16 right-10 h-32 w-32 rounded-full bg-white/[0.04]" />
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/40">MOVEGO · tarjeta demo</p>
                    <p className="mt-6 font-mono text-[17px] tracking-[0.14em]">•••• •••• •••• {customer?.card || '4242'}</p>
                  </div>
                  <CreditCard className="h-7 w-7 text-white/50" />
                </div>
                <div className="mt-5 flex items-end justify-between">
                  <div>
                    <p className="text-[8px] uppercase tracking-wider text-white/30">Titular</p>
                    <p className="text-[11px] font-semibold uppercase">{customer?.cardHolder || customer?.name}</p>
                  </div>
                  <div>
                    <p className="text-[8px] uppercase tracking-wider text-white/30">Caducidad</p>
                    <p className="text-[11px] font-semibold">08/28</p>
                  </div>
                  <div className="flex -space-x-2">
                    <span className="h-6 w-6 rounded-full bg-red-500/80" />
                    <span className="h-6 w-6 rounded-full bg-amber-400/80" />
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={Plus} onClick={() => setAddOpen(true)}>Reemplazar tarjeta</Button>
                <Badge tone="green">Predeterminada</Badge>
              </div>
              <div className="mt-4 space-y-2">
                {[
                  { icon: Banknote, title: 'Efectivo', desc: 'Pago directo al conductor al finalizar', badge: 'Disponible' },
                  { icon: Wallet, title: 'Monedero MOVEGO', desc: 'Saldo de demostración: 48,50 €', badge: '48,50 €' },
                ].map((m) => (
                  <div key={m.title} className="flex items-center gap-3 rounded-xl border border-ink-200 p-3">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-100 text-ink-500"><m.icon className="h-4 w-4" /></span>
                    <div className="flex-1">
                      <p className="text-[12px] font-semibold text-ink-800">{m.title}</p>
                      <p className="text-[10px] text-ink-400">{m.desc}</p>
                    </div>
                    <Badge tone="slate">{m.badge}</Badge>
                  </div>
                ))}
              </div>
              <InfoBanner tone="amber" className="mt-4">
                No se almacena ningún dato real de tarjeta. Todo el sistema de pagos de esta demo es una simulación local.
              </InfoBanner>
            </div>
          )}
          {tab === 'invoices' && (
            <div>
              {completedTx.length === 0 ? (
                <EmptyState icon={Receipt} title="Sin facturas" />
              ) : (
                <div className="divide-y divide-ink-100">
                  {completedTx.map((t) => {
                    const b = bookings.find((x) => x.id === t.bookingId)
                    return (
                      <div key={t.id} className="flex items-center gap-3 px-4 py-3.5">
                        <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-100 text-ink-500"><Receipt className="h-4 w-4" /></span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-semibold text-ink-800">{t.id} · {b?.to?.name || 'Servicio'}</p>
                          <p className="text-[10px] text-ink-400">{formatDate(t.createdAt)} · {paymentMethodLabel(t.method)}</p>
                        </div>
                        <p className="text-[12px] font-bold text-ink-900">{money(t.amount)}</p>
                        <Button size="sm" variant="ghost" icon={Download} onClick={() => downloadInvoice(t)}>PDF</Button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><ShieldCheck className="h-4 w-4" /></span>
              <div>
                <p className="text-[12px] font-bold text-ink-900">Pagos protegidos</p>
                <p className="text-[10px] text-ink-400">Demostración sin cargos reales</p>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-500">
              El flujo de pago calcula la tarifa, genera un identificador de transacción y registra la comisión de plataforma. Todo de forma simulada.
            </p>
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-ink-50 px-2.5 py-2 text-[9.5px] text-ink-500">
              <Landmark className="h-3.5 w-3.5" /> Datos guardados en LocalStorage
            </div>
          </div>
          <div className="card p-5">
            <p className="text-[11px] font-bold text-ink-800">¿Problemas con un cargo?</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-ink-500">Abre una solicitud de revisión y el equipo de soporte la verá en el panel administrativo.</p>
            <Button size="sm" variant="secondary" className="mt-3 w-full" onClick={() => navigate('/cliente/soporte')}>
              Ir a soporte
            </Button>
          </div>
        </div>
      </div>

      <p className="flex items-start gap-1.5 text-[10px] text-ink-400">
        <CalendarDays className="mt-0.5 h-3 w-3 shrink-0" />
        Los movimientos mostrados son ficticios. Las facturas generadas son documentos de demostración no válidos fiscalmente.
      </p>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Añadir método de pago simulado"
        description="No uses datos reales de tarjeta. Esta demo no procesa pagos."
        footer={<><Button variant="secondary" onClick={() => setAddOpen(false)}>Cancelar</Button><Button icon={Check} onClick={addCard}>Guardar método</Button></>}
      >
        <div className="space-y-3.5">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[10.5px] text-amber-800">
            Introduce cualquier número ficticio de 16 dígitos. No se envía a ningún servicio de pago.
          </div>
          <Field label="Titular" required>
            <Input value={cardForm.holder} onChange={(e) => setCardForm({ ...cardForm, holder: e.target.value })} placeholder="Nombre del titular" />
          </Field>
          <Field label="Número de tarjeta" required>
            <Input
              value={cardForm.number}
              onChange={(e) => setCardForm({ ...cardForm, number: e.target.value.replace(/[^\d ]/g, '').slice(0, 19) })}
              placeholder="4242 4242 4242 4242"
              inputMode="numeric"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Caducidad" required>
              <Input
                value={cardForm.expiry}
                onChange={(e) => {
                  const v = e.target.value.replace(/[^\d/]/g, '').slice(0, 5)
                  setCardForm({ ...cardForm, expiry: v.length > 2 && !v.includes('/') ? `${v.slice(0, 2)}/${v.slice(2)}` : v })
                }}
                placeholder="MM/AA"
              />
            </Field>
            <Field label="CVV" required>
              <Input
                value={cardForm.cvv}
                onChange={(e) => setCardForm({ ...cardForm, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                placeholder="123"
                type="password"
              />
            </Field>
          </div>
          {cardError && <p className="text-[11px] font-medium text-red-600">{cardError}</p>}
        </div>
      </Modal>

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Transacción ${selected.id}` : ''}
        subtitle={selected ? formatDateTime(selected.createdAt) : ''}
        footer={
          selected && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" icon={RefreshCcw} onClick={() => { setRefundOpen(selected); setSelected(null) }}>
                Solicitar reembolso
              </Button>
              <Button size="sm" icon={Download} onClick={() => downloadInvoice(selected)}>Descargar</Button>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-navy-950 to-brand-800 p-5 text-white">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">Importe</p>
              <p className="mt-1 text-[32px] font-extrabold">{money(selected.amount)}</p>
              <div className="mt-2 flex items-center gap-2">
                <StatusBadge map={paymentStatus} value={selected.status} />
                <span className="text-[10px] text-white/50">{paymentMethodLabel(selected.method)}</span>
              </div>
            </div>
            <div className="space-y-2 text-[12px]">
              {[
                ['ID de transacción', selected.id],
                ['Viaje', selected.bookingId || '—'],
                ['Tipo', selected.type === 'trip' ? 'Pago de viaje' : selected.type === 'refund' ? 'Reembolso' : selected.type],
                ['Comisión plataforma', money(selected.commission)],
                ['Ganancia conductor', money(selected.driverEarning)],
                ['Nota', selected.note || '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-4 border-b border-ink-50 pb-2 last:border-0">
                  <span className="text-ink-400">{k}</span>
                  <span className="text-right font-semibold text-ink-800">{v}</span>
                </div>
              ))}
            </div>
            <InfoBanner tone="slate">
              Este movimiento pertenece a la contabilidad simulada de MOVEGO. No corresponde a un cargo bancario real.
            </InfoBanner>
          </div>
        )}
      </Drawer>

      <Modal
        open={!!refundOpen}
        onClose={() => setRefundOpen(null)}
        title="Solicitar reembolso"
        description="La solicitud se enviará al módulo de soporte de la demo para revisión."
        footer={<><Button variant="secondary" onClick={() => setRefundOpen(null)}>Cancelar</Button><Button icon={RefreshCcw} onClick={requestRefund}>Enviar solicitud</Button></>}
      >
        {refundOpen && (
          <div className="space-y-3">
            <div className="rounded-xl bg-ink-50 p-3 text-[11.5px] text-ink-700">
              <p><span className="text-ink-400">Transacción:</span> <b>{refundOpen.id}</b></p>
              <p><span className="text-ink-400">Importe:</span> <b>{money(refundOpen.amount)}</b></p>
            </div>
            <Field label="Motivo de la solicitud" required>
              <textarea
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                className="input min-h-[90px] text-[12px]"
                placeholder="Explícanos qué ha ocurrido…"
              />
            </Field>
          </div>
        )}
      </Modal>
    </div>
  )
}
