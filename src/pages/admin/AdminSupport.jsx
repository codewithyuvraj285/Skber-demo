import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  ChevronRight,
  Clock3,
  Download,
  LifeBuoy,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  cn,
  downloadCSV,
  formatDateTime,
  priority,
  relativeTime,
  supportStatus,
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

const AGENTS = ['Nuria Castro', 'Álex Romero', 'Sofía Gil', 'Sin asignar']
const CATEGORIES = ['Viaje', 'Pagos', 'Cuenta', 'Facturación', 'Objetos perdidos', 'Seguridad', 'Otro']

export default function AdminSupport() {
  const { tickets, customers, replyTicket, updateTicket, createTicket, toast } = useApp()
  const [tab, setTab] = useState('active')
  const [query, setQuery] = useState('')
  const [agentFilter, setAgentFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [reply, setReply] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({ customerId: 'c1', subject: '', category: 'Viaje', priority: 'medium', message: '', assignee: 'Sin asignar' })
  const [error, setError] = useState('')
  const bottomRef = useRef(null)

  const sorted = useMemo(
    () => [...tickets].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)),
    [tickets],
  )

  const filtered = useMemo(
    () =>
      sorted.filter((t) => {
        if (tab === 'active' && !['open', 'pending', 'in_progress'].includes(t.status)) return false
        if (tab === 'resolved' && !['resolved', 'closed'].includes(t.status)) return false
        if (agentFilter !== 'all' && t.agent !== agentFilter) return false
        if (query) {
          const q = query.toLowerCase()
          const customer = customers.find((c) => c.id === t.customerId)
          return `${t.id} ${t.subject} ${t.category} ${customer?.name || ''} ${t.agent}`.toLowerCase().includes(q)
        }
        return true
      }),
    [sorted, tab, agentFilter, query, customers],
  )

  const current = selected ? tickets.find((t) => t.id === selected) : null
  const currentCustomer = current ? customers.find((c) => c.id === current.customerId) : null

  useEffect(() => {
    if (current) {
      setReply('')
      window.setTimeout(() => bottomRef.current?.scrollIntoView({ block: 'nearest' }), 60)
    }
  }, [selected]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [current?.messages?.length])

  const open = tickets.filter((t) => t.status === 'open').length
  const pending = tickets.filter((t) => t.status === 'pending').length
  const inProgress = tickets.filter((t) => t.status === 'in_progress').length
  const resolved = tickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length
  const urgent = tickets.filter((t) => t.priority === 'urgent' && t.status !== 'resolved').length

  const send = () => {
    if (!reply.trim() || !current) return
    replyTicket(current.id, 'agent', reply, current.agent === 'Sin asignar' ? 'Equipo MOVEGO' : current.agent)
    setReply('')
    toast('Respuesta enviada al cliente (simulado).', 'success', 'Soporte')
  }

  const changeStatus = (status) => {
    updateTicket(current.id, { status })
    toast(`Ticket marcado como ${supportStatus[status]?.es.toLowerCase()}.`, 'info')
  }

  const create = () => {
    if (!form.subject.trim() || !form.message.trim()) {
      setError('Asunto y mensaje inicial son obligatorios.')
      return
    }
    createTicket(form)
    setCreateOpen(false)
    setForm({ customerId: 'c1', subject: '', category: 'Viaje', priority: 'medium', message: '', assignee: 'Sin asignar' })
    setError('')
    toast('Ticket creado en la demo.', 'success', 'Atención al cliente')
  }

  const exportCsv = () => {
    downloadCSV('movego-soporte.csv', [
      ['MOVEGO · Tickets de soporte (DEMO)'],
      [],
      ['ID', 'Asunto', 'Cliente', 'Categoría', 'Prioridad', 'Estado', 'Agente', 'Creado', 'Actualizado', 'Mensajes'],
      ...filtered.map((t) => [
        t.id,
        t.subject,
        customers.find((c) => c.id === t.customerId)?.name || t.customerId,
        t.category,
        priority[t.priority]?.es || t.priority,
        supportStatus[t.status]?.es || t.status,
        t.agent,
        formatDateTime(t.createdAt),
        formatDateTime(t.updatedAt),
        t.messages.length,
      ]),
      [],
      ['Datos ficticios de demostración.'],
    ])
    toast('Tickets exportados.', 'success')
  }

  const columns = [
    {
      key: 'id',
      label: 'Ticket',
      sortable: true,
      render: (t) => (
        <div>
          <p className="font-bold text-ink-900">{t.id}</p>
          <p className="max-w-[220px] truncate text-[10.5px] text-ink-500">{t.subject}</p>
        </div>
      ),
    },
    {
      key: 'customerId',
      label: 'Cliente',
      render: (t) => {
        const customer = customers.find((c) => c.id === t.customerId)
        return (
          <div className="flex items-center gap-2">
            <Avatar name={customer?.name || t.customerId} size={26} />
            <span className="text-[11px] text-ink-600">{customer?.name || t.customerId}</span>
          </div>
        )
      },
    },
    { key: 'category', label: 'Categoría', sortable: true, render: (t) => <Badge tone="slate">{t.category}</Badge> },
    { key: 'priority', label: 'Prioridad', sortable: true, render: (t) => <Badge tone={priority[t.priority]?.tone} dot>{priority[t.priority]?.es}</Badge> },
    { key: 'status', label: 'Estado', sortable: true, render: (t) => <Badge tone={supportStatus[t.status]?.tone} dot>{supportStatus[t.status]?.es}</Badge> },
    { key: 'agent', label: 'Agente', sortable: true, render: (t) => <span className="text-[10.5px] text-ink-500">{t.agent}</span> },
    { key: 'updatedAt', label: 'Actualizado', sortable: true, render: (t) => <span className="text-[10.5px] text-ink-400">{relativeTime(t.updatedAt)}</span> },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Atención al cliente"
        subtitle="Bandeja de tickets, conversaciones y seguimiento de incidencias de clientes."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Button icon={Plus} onClick={() => setCreateOpen(true)}>Nuevo ticket</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Abiertos" value={open} icon={LifeBuoy} tone="brand" sub={`${urgent} urgentes`} />
        <StatCard label="En espera" value={pending} icon={Clock3} tone="amber" sub="Respuesta del cliente" />
        <StatCard label="En proceso" value={inProgress} icon={MessageSquare} tone="violet" sub="Atendidos por el equipo" />
        <StatCard label="Resueltos" value={resolved} icon={Check} tone="green" sub="Histórico demo" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'active', label: 'Activos', count: open + pending + inProgress },
              { id: 'resolved', label: 'Resueltos', count: resolved },
              { id: 'all', label: 'Todos', count: tickets.length },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select value={agentFilter} onChange={(e) => setAgentFilter(e.target.value)} className="!h-9 !py-1.5 sm:w-44">
              <option value="all">Todos los agentes</option>
              {AGENTS.map((a) => <option key={a} value={a}>{a}</option>)}
            </Select>
            <SearchInput value={query} onChange={setQuery} placeholder="Ticket, cliente, asunto…" className="sm:w-60" />
          </div>
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={8}
          initialSort={{ key: 'updatedAt', dir: 'desc', sortValue: (t) => new Date(t.updatedAt).getTime() }}
          onRowClick={(t) => setSelected(t.id)}
          empty={<EmptyState icon={LifeBuoy} title="Sin tickets" description="Ajusta los filtros o crea un ticket de demostración." action={<Button size="sm" onClick={() => setCreateOpen(true)}>Nuevo ticket</Button>} />}
        />
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current ? `${current.id} · ${current.subject}` : ''}
        subtitle={current ? `${current.category} · abierto ${formatDateTime(current.createdAt)}` : ''}
        width="max-w-2xl"
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              {current.status !== 'resolved' ? (
                <>
                  <Button variant="secondary" size="sm" onClick={() => changeStatus('pending')}>En espera</Button>
                  <Button variant="success" size="sm" icon={Check} onClick={() => changeStatus('resolved')}>Resolver ticket</Button>
                </>
              ) : (
                <Button variant="secondary" size="sm" onClick={() => changeStatus('in_progress')}>Reabrir</Button>
              )}
            </div>
          )
        }
      >
        {current && (
          <div className="flex h-full flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={supportStatus[current.status]?.tone} dot>{supportStatus[current.status]?.es}</Badge>
              <Badge tone={priority[current.priority]?.tone}>{priority[current.priority]?.es}</Badge>
              <Badge tone="slate">{current.category}</Badge>
              {current.messages.length > 0 && <span className="text-[10px] text-ink-400">{current.messages.length} mensajes</span>}
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-ink-200 p-3">
              <Avatar name={currentCustomer?.name || 'Cliente'} size={38} />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-bold text-ink-900">{currentCustomer?.name || current.customerId}</p>
                <p className="text-[10px] text-ink-400">{currentCustomer?.email} · {currentCustomer?.phone}</p>
              </div>
              <div className="w-36">
                <Select value={current.agent} onChange={(e) => updateTicket(current.id, { agent: e.target.value })} className="!h-8 !py-1 text-[10.5px]">
                  {AGENTS.map((a) => <option key={a} value={a}>{a}</option>)}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <div className="rounded-xl bg-ink-50 p-2.5">
                <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Prioridad</p>
                <Select
                  value={current.priority}
                  onChange={(e) => updateTicket(current.id, { priority: e.target.value })}
                  className="mt-1 !h-7 border-none bg-transparent !px-0 !py-0 text-[11px] font-semibold"
                >
                  {Object.entries(priority).map(([k, v]) => <option key={k} value={k}>{v.es}</option>)}
                </Select>
              </div>
              <div className="rounded-xl bg-ink-50 p-2.5">
                <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Categoría</p>
                <p className="mt-1 text-[11px] font-semibold text-ink-800">{current.category}</p>
              </div>
              <div className="rounded-xl bg-ink-50 p-2.5">
                <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Actualizado</p>
                <p className="mt-1 text-[11px] font-semibold text-ink-800">{relativeTime(current.updatedAt)}</p>
              </div>
            </div>

            <div className="min-h-[220px] flex-1 space-y-3 overflow-y-auto rounded-xl bg-ink-50/60 p-3">
              {current.messages.length === 0 ? (
                <p className="py-8 text-center text-[11px] text-ink-400">Sin mensajes todavía.</p>
              ) : (
                current.messages.map((m) => {
                  const isAgent = m.from === 'agent'
                  return (
                    <div key={m.id} className={cn('flex gap-2.5', isAgent && 'flex-row-reverse')}>
                      <Avatar name={m.author} size={28} />
                      <div className={cn('max-w-[78%]', isAgent && 'text-right')}>
                        <div className={cn('rounded-2xl px-3 py-2 text-[11px] leading-relaxed', isAgent ? 'rounded-tr-sm bg-navy-950 text-white' : 'rounded-tl-sm border border-ink-100 bg-white text-ink-700')}>
                          {m.text}
                        </div>
                        <p className="mt-1 text-[9px] text-ink-400">{m.author} · {relativeTime(m.at)}</p>
                      </div>
                    </div>
                  )
                })
              )}
              <div ref={bottomRef} />
            </div>

            <div className="flex items-end gap-2">
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    send()
                  }
                }}
                className="input min-h-[46px] flex-1 text-[12px]"
                placeholder="Escribe una respuesta al cliente… (Enter para enviar)"
              />
              <Button icon={Send} onClick={send} disabled={!reply.trim()}>Enviar</Button>
            </div>
            <p className="flex items-center gap-1.5 text-[9.5px] text-ink-400">
              <ShieldCheck className="h-3 w-3" /> Respuesta simulada. No se envía ningún correo ni notificación real.
            </p>
          </div>
        )}
      </Drawer>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nuevo ticket de soporte"
        description="Crea una incidencia en nombre de un cliente de la demo."
        footer={<><Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancelar</Button><Button icon={Check} onClick={create}>Crear ticket</Button></>}
      >
        <div className="space-y-3.5">
          <Field label="Cliente" required>
            <Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
              {customers.filter((c) => c.status !== 'deleted').map((c) => <option key={c.id} value={c.id}>{c.name} · {c.email}</option>)}
            </Select>
          </Field>
          <Field label="Asunto" required>
            <Input value={form.subject} onChange={(e) => { setForm({ ...form, subject: e.target.value }); setError('') }} placeholder="Ej. Cargo duplicado en el último viaje" />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Categoría">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Prioridad">
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {Object.entries(priority).map(([k, v]) => <option key={k} value={k}>{v.es}</option>)}
              </Select>
            </Field>
            <Field label="Agente">
              <Select value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })}>
                {AGENTS.map((a) => <option key={a} value={a}>{a}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Mensaje inicial" required>
            <textarea value={form.message} onChange={(e) => { setForm({ ...form, message: e.target.value }); setError('') }} className="input min-h-[90px] text-[12px]" placeholder="Describe la incidencia…" />
          </Field>
          <div className="flex items-start gap-2 rounded-xl bg-ink-50 p-3 text-[10px] leading-relaxed text-ink-500">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" /> El ticket aparecerá también en el panel del cliente.
          </div>
          {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
        </div>
      </Modal>
    </div>
  )
}
