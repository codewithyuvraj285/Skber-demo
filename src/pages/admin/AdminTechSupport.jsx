import { useMemo, useState } from 'react'
import {
  Check,
  ChevronRight,
  Clock3,
  Download,
  Laptop,
  Plus,
  Server,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  downloadCSV,
  formatDateTime,
  priority,
  relativeTime,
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
  StatCard,
  Tabs,
} from '../../components/ui'

const TECHNICIANS = ['Iván Serrano', 'Elena Prats', 'Sergio Vidal', 'Sin asignar']
const TECH_CATEGORIES = ['App móvil', 'GPS / Mapas', 'Facturación', 'Notificaciones', 'Backend', 'Panel admin', 'Pagos', 'Otro']
const TECH_STATUS = {
  open: { label: 'Abierta', tone: 'blue' },
  pending: { label: 'En espera', tone: 'amber' },
  in_progress: { label: 'En proceso', tone: 'violet' },
  resolved: { label: 'Resuelta', tone: 'green' },
  closed: { label: 'Cerrada', tone: 'slate' },
}

const EMPTY = {
  title: '',
  category: 'App móvil',
  priority: 'medium',
  reporter: 'Equipo QA interno',
  device: 'Web · Chrome',
  notes: '',
}

export default function AdminTechSupport() {
  const { techTickets, createTechTicket, updateTechTicket, toast } = useApp()
  const [tab, setTab] = useState('active')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [noteDraft, setNoteDraft] = useState('')

  const sorted = useMemo(
    () => [...techTickets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [techTickets],
  )

  const filtered = useMemo(
    () =>
      sorted.filter((t) => {
        if (tab === 'active' && !['open', 'pending', 'in_progress'].includes(t.status)) return false
        if (tab === 'resolved' && !['resolved', 'closed'].includes(t.status)) return false
        if (query) {
          const q = query.toLowerCase()
          return `${t.id} ${t.title} ${t.category} ${t.reporter} ${t.technician} ${t.device}`.toLowerCase().includes(q)
        }
        return true
      }),
    [sorted, tab, query],
  )

  const current = selected ? techTickets.find((t) => t.id === selected) : null

  const open = techTickets.filter((t) => t.status === 'open').length
  const inProgress = techTickets.filter((t) => t.status === 'in_progress').length
  const resolved = techTickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length
  const urgent = techTickets.filter((t) => t.priority === 'urgent' && !['resolved', 'closed'].includes(t.status)).length

  const openTicket = (id) => {
    setSelected(id)
    const ticket = techTickets.find((t) => t.id === id)
    setNoteDraft(ticket?.notes || '')
  }

  const create = () => {
    if (!form.title.trim()) {
      setError('El título de la incidencia es obligatorio.')
      return
    }
    createTechTicket(form)
    setCreateOpen(false)
    setForm(EMPTY)
    setError('')
  }

  const updateField = (patch) => {
    updateTechTicket(current.id, patch)
    toast('Incidencia técnica actualizada.', 'success', 'Soporte técnico')
  }

  const exportCsv = () => {
    downloadCSV('movego-soporte-tecnico.csv', [
      ['MOVEGO · Soporte técnico (DEMO)'],
      [],
      ['ID', 'Título', 'Categoría', 'Prioridad', 'Estado', 'Reportado por', 'Dispositivo', 'Técnico', 'Creado', 'Notas'],
      ...filtered.map((t) => [
        t.id,
        t.title,
        t.category,
        priority[t.priority]?.es || t.priority,
        TECH_STATUS[t.status]?.label || t.status,
        t.reporter,
        t.device,
        t.technician,
        formatDateTime(t.createdAt),
        t.notes,
      ]),
      [],
      ['Datos ficticios de demostración.'],
    ])
    toast('Incidencias exportadas.', 'success')
  }

  const columns = [
    {
      key: 'id',
      label: 'Incidencia',
      sortable: true,
      render: (t) => (
        <div>
          <p className="font-bold text-ink-900">{t.id}</p>
          <p className="max-w-[260px] truncate text-[10.5px] text-ink-500">{t.title}</p>
        </div>
      ),
    },
    { key: 'category', label: 'Categoría', sortable: true, render: (t) => <Badge tone="slate">{t.category}</Badge> },
    { key: 'priority', label: 'Prioridad', sortable: true, render: (t) => <Badge tone={priority[t.priority]?.tone} dot>{priority[t.priority]?.es}</Badge> },
    { key: 'status', label: 'Estado', sortable: true, render: (t) => <Badge tone={TECH_STATUS[t.status]?.tone} dot>{TECH_STATUS[t.status]?.label || t.status}</Badge> },
    { key: 'technician', label: 'Técnico', sortable: true, render: (t) => <span className="text-[10.5px] text-ink-500">{t.technician}</span> },
    { key: 'device', label: 'Entorno', render: (t) => <span className="text-[10px] text-ink-400">{t.device}</span> },
    { key: 'createdAt', label: 'Creada', sortable: true, render: (t) => <span className="text-[10.5px] text-ink-400">{relativeTime(t.createdAt)}</span> },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Soporte técnico"
        subtitle="Incidencias de producto, app, mapas e infraestructura con seguimiento interno."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Button icon={Plus} onClick={() => { setError(''); setCreateOpen(true) }}>Nueva incidencia</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Abiertas" value={open} icon={Wrench} tone="brand" sub={`${urgent} urgentes`} />
        <StatCard label="En proceso" value={inProgress} icon={Clock3} tone="violet" sub="Con técnico asignado" />
        <StatCard label="Resueltas" value={resolved} icon={Check} tone="green" sub="Histórico demo" />
        <StatCard label="Tiempo medio" value="3,2 h" icon={Server} tone="amber" sub="SLA simulado" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'active', label: 'Activas', count: open + inProgress + techTickets.filter((t) => t.status === 'pending').length },
              { id: 'resolved', label: 'Resueltas', count: resolved },
              { id: 'all', label: 'Todas', count: techTickets.length },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="ID, título, técnico…" className="sm:w-64" />
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={7}
          initialSort={{ key: 'createdAt', dir: 'desc', sortValue: (t) => new Date(t.createdAt).getTime() }}
          onRowClick={(t) => openTicket(t.id)}
          empty={<EmptyState icon={Wrench} title="Sin incidencias" description="No hay incidencias técnicas con este filtro." action={<Button size="sm" onClick={() => setCreateOpen(true)}>Nueva incidencia</Button>} />}
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {[
          { label: 'App móvil', icon: Laptop, value: techTickets.filter((t) => t.category === 'App móvil').length },
          { label: 'GPS / Mapas', icon: Server, value: techTickets.filter((t) => t.category === 'GPS / Mapas').length },
          { label: 'Facturación', icon: Server, value: techTickets.filter((t) => t.category === 'Facturación').length },
          { label: 'Notificaciones', icon: Server, value: techTickets.filter((t) => t.category === 'Notificaciones').length },
        ].map((c) => (
          <span key={c.label} className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-white px-3 py-1.5 text-[10px] font-semibold text-ink-600">
            <c.icon className="h-3 w-3 text-ink-400" /> {c.label} <span className="rounded-full bg-ink-100 px-1.5 text-[9px] text-ink-500">{c.value}</span>
          </span>
        ))}
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current ? `${current.id} · ${current.title}` : ''}
        subtitle={current ? `${current.category} · ${formatDateTime(current.createdAt)}` : ''}
        width="max-w-2xl"
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setSelected(null)}>Cerrar</Button>
              {!['resolved', 'closed'].includes(current.status) ? (
                <Button variant="success" size="sm" icon={Check} onClick={() => updateField({ status: 'resolved' })}>Marcar resuelta</Button>
              ) : (
                <Button variant="secondary" size="sm" onClick={() => updateField({ status: 'in_progress' })}>Reabrir</Button>
              )}
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={TECH_STATUS[current.status]?.tone} dot>{TECH_STATUS[current.status]?.label}</Badge>
              <Badge tone={priority[current.priority]?.tone}>{priority[current.priority]?.es}</Badge>
              <Badge tone="slate">{current.category}</Badge>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-navy-950 to-slate-800 p-5 text-white">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">{current.id}</p>
              <p className="mt-1 text-[15px] font-bold leading-snug">{current.title}</p>
              <p className="mt-2 text-[10.5px] text-white/60">Reportado por {current.reporter}</p>
              <p className="font-mono text-[10px] text-white/40">{current.device}</p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Estado">
                <Select value={current.status} onChange={(e) => updateField({ status: e.target.value })}>
                  {Object.entries(TECH_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </Select>
              </Field>
              <Field label="Prioridad">
                <Select value={current.priority} onChange={(e) => updateField({ priority: e.target.value })}>
                  {Object.entries(priority).map(([k, v]) => <option key={k} value={k}>{v.es}</option>)}
                </Select>
              </Field>
              <Field label="Técnico asignado" className="sm:col-span-2">
                <Select value={current.technician} onChange={(e) => updateField({ technician: e.target.value })}>
                  {TECHNICIANS.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </Field>
            </div>

            <div className="rounded-xl border border-ink-100 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Diagnóstico y notas</p>
              <textarea
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                className="input mt-2 min-h-[110px] text-[12px]"
                placeholder="Pasos de reproducción, causa raíz, solución…"
              />
              <div className="mt-2 flex justify-end">
                <Button size="sm" icon={Check} onClick={() => updateField({ notes: noteDraft })}>Guardar notas</Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10.5px]">
              <div className="rounded-xl bg-ink-50 p-2.5"><p className="text-ink-400">Creada</p><p className="mt-0.5 font-semibold text-ink-800">{relativeTime(current.createdAt)}</p></div>
              <div className="rounded-xl bg-ink-50 p-2.5"><p className="text-ink-400">Entorno</p><p className="mt-0.5 font-semibold text-ink-800">{current.device}</p></div>
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-ink-50 p-3 text-[10px] leading-relaxed text-ink-500">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Ticket técnico simulado. No se conecta con herramientas reales de monitorización.
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nueva incidencia técnica"
        description="Registra una incidencia interna para el equipo técnico."
        footer={<><Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancelar</Button><Button icon={Check} onClick={create}>Crear incidencia</Button></>}
      >
        <div className="space-y-3.5">
          <Field label="Título" required>
            <Input value={form.title} onChange={(e) => { setForm({ ...form, title: e.target.value }); setError('') }} placeholder="Ej. La app se cierra al abrir el mapa" />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Categoría">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {TECH_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Prioridad">
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {Object.entries(priority).map(([k, v]) => <option key={k} value={k}>{v.es}</option>)}
              </Select>
            </Field>
            <Field label="Reportado por">
              <Input value={form.reporter} onChange={(e) => setForm({ ...form, reporter: e.target.value })} />
            </Field>
            <Field label="Entorno / dispositivo">
              <Input value={form.device} onChange={(e) => setForm({ ...form, device: e.target.value })} placeholder="Pixel 8 · Android 14" />
            </Field>
          </div>
          <Field label="Notas iniciales">
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input min-h-[90px] text-[12px]" placeholder="Pasos para reproducir, impacto, evidencias…" />
          </Field>
          {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
        </div>
      </Modal>
    </div>
  )
}
