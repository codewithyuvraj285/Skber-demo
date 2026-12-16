import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Ban,
  CalendarDays,
  Check,
  ChevronRight,
  Download,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Star,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  cn,
  downloadCSV,
  formatDate,
  formatDateTime,
  money,
  verificationStatus,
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

export default function AdminCustomers() {
  const { customers, bookings, transactions, addCustomer, updateCustomer, toggleCustomerBlock, toast, verificationRequests } = useApp()
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  const [status, setStatus] = useState('all')
  const [city, setCity] = useState('all')
  const [selected, setSelected] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: 'Madrid', address: '', notes: '' })
  const [error, setError] = useState('')
  const [blockTarget, setBlockTarget] = useState(null)

  const cities = useMemo(() => [...new Set(customers.map((c) => c.city))], [customers])

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (status !== 'all' && c.status !== status) return false
      if (city !== 'all' && c.city !== city) return false
      if (query) {
        const q = query.toLowerCase()
        return `${c.name} ${c.email} ${c.phone} ${c.id}`.toLowerCase().includes(q)
      }
      return true
    })
  }, [customers, status, city, query])

  const current = selected ? customers.find((c) => c.id === selected) : null
  const currentBookings = current ? bookings.filter((b) => b.customerId === current.id) : []
  const currentTx = current ? transactions.filter((t) => t.customerId === current.id) : []
  const active = customers.filter((c) => c.status === 'active').length
  const blocked = customers.filter((c) => c.status === 'blocked').length
  const totalSpend = customers.reduce((s, c) => s + (c.spend || 0), 0)

  const openAdd = () => {
    setEditing(null)
    setForm({ name: '', email: '', phone: '', city: 'Madrid', address: '', notes: '' })
    setError('')
    setFormOpen(true)
  }

  const openEdit = (c) => {
    setEditing(c)
    setForm({
      name: c.name, email: c.email, phone: c.phone, city: c.city,
      address: c.address || '', notes: c.notes || '',
    })
    setError('')
    setFormOpen(true)
  }

  const save = () => {
    if (!form.name.trim() || !form.email.trim()) {
      setError('Nombre y correo son obligatorios.')
      return
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setError('El correo no es válido.')
      return
    }
    if (editing) {
      updateCustomer(editing.id, { ...form })
      toast('Cliente actualizado en la demo.', 'success')
    } else {
      const id = addCustomer(form)
      updateCustomer(id, { address: form.address, notes: form.notes, joined: new Date().toISOString() })
      toast('Cliente añadido a la demo.', 'success', 'Nuevo cliente')
    }
    setFormOpen(false)
  }

  const exportCsv = () => {
    downloadCSV('movego-clientes.csv', [
      ['MOVEGO · Clientes (DEMO)'],
      [],
      ['ID', 'Nombre', 'Email', 'Teléfono', 'Ciudad', 'Estado', 'Alta', 'Viajes', 'Gasto', 'Valoración'],
      ...filtered.map((c) => [c.id, c.name, c.email, c.phone, c.city, c.status, formatDate(c.joined), c.trips, c.spend, c.rating]),
      [],
      ['Datos ficticios de demostración.'],
    ])
    toast('Listado de clientes exportado.', 'success')
  }

  const columns = [
    {
      key: 'name',
      label: 'Cliente',
      sortable: true,
      render: (c) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={c.name} size={30} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink-900">{c.name}</p>
            <p className="text-[10px] text-ink-400">{c.id} · {c.city}</p>
          </div>
        </div>
      ),
    },
    { key: 'email', label: 'Contacto', render: (c) => <div><p className="text-[11.5px] text-ink-600">{c.email}</p><p className="text-[10px] text-ink-400">{c.phone}</p></div> },
    { key: 'trips', label: 'Viajes', sortable: true, render: (c) => <span className="font-semibold text-ink-700">{c.trips}</span> },
    { key: 'spend', label: 'Gasto', sortable: true, render: (c) => <span className="font-bold text-ink-900">{money(c.spend)}</span> },
    { key: 'rating', label: 'Rating', sortable: true, render: (c) => <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-600"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{c.rating || '—'}</span> },
    {
      key: 'verification',
      label: 'Verificación',
      render: (c) => (
        <StatusBadge map={verificationStatus} value={c.verification?.identity === 'approved' && c.verification?.face === 'approved' ? 'approved' : c.verification?.identity === 'pending' || c.verification?.face === 'pending' ? 'pending' : c.verification?.face === 'rejected' ? 'rejected' : 'unverified'} />
      ),
    },
    { key: 'status', label: 'Estado', sortable: true, render: (c) => <Badge tone={c.status === 'active' ? 'green' : c.status === 'blocked' ? 'red' : 'slate'}>{c.status === 'active' ? 'Activo' : c.status === 'blocked' ? 'Bloqueado' : 'Eliminado'}</Badge> },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Clientes"
        subtitle="Gestión de cuentas de cliente, actividad y verificaciones de la demo."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Button icon={Plus} onClick={openAdd}>Añadir cliente</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Clientes totales" value={customers.length} icon={Users} tone="brand" sub={`${active} activos`} />
        <StatCard label="Clientes bloqueados" value={blocked} icon={Ban} tone="red" sub="Requieren revisión" />
        <StatCard label="Gasto acumulado" value={money(totalSpend)} icon={Wallet} tone="green" sub="Histórico ficticio" />
        <StatCard label="Verificaciones pendientes" value={verificationRequests.filter((v) => v.subjectType === 'customer' && v.status === 'pending').length} icon={ShieldCheck} tone="amber" sub="KYC de la demo" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={status}
            onChange={setStatus}
            tabs={[
              { id: 'all', label: 'Todos', count: customers.length },
              { id: 'active', label: 'Activos', count: active },
              { id: 'blocked', label: 'Bloqueados', count: blocked },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select value={city} onChange={(e) => setCity(e.target.value)} className="!h-9 !py-1.5 sm:w-36">
              <option value="all">Todas las ciudades</option>
              {cities.map((c) => <option key={c}>{c}</option>)}
            </Select>
            <SearchInput value={query} onChange={setQuery} placeholder="Nombre, email o ID…" className="sm:w-60" />
          </div>
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={8}
          initialSort={{ key: 'name', dir: 'asc' }}
          onRowClick={(c) => setSelected(c.id)}
          empty={<EmptyState icon={Users} title="Sin clientes" description="Ajusta los filtros o añade un cliente a la demo." action={<Button size="sm" onClick={openAdd}>Añadir cliente</Button>} />}
        />
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current?.name}
        subtitle={current ? `${current.id} · alta ${formatDate(current.joined)}` : ''}
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" icon={Pencil} onClick={() => { openEdit(current); setSelected(null) }}>Editar</Button>
              <Button
                variant={current.status === 'blocked' ? 'success' : 'danger'}
                size="sm"
                icon={current.status === 'blocked' ? Check : Ban}
                onClick={() => { setBlockTarget(current); setSelected(null) }}
              >
                {current.status === 'blocked' ? 'Desbloquear' : 'Bloquear'}
              </Button>
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={current.name} size={56} src={current.faceSnapshot || undefined} />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold text-ink-900">{current.name}</p>
                <p className="text-[11px] text-ink-400">{current.email}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Badge tone={current.status === 'active' ? 'green' : 'red'}>{current.status === 'active' ? 'Activo' : current.status === 'blocked' ? 'Bloqueado' : 'Eliminado'}</Badge>
                  <Badge tone="slate">{current.city}</Badge>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['Viajes', current.trips, UserRound],
                ['Gasto', money(current.spend), Wallet],
                ['Valoración', current.rating || '—', Star],
                ['Método', `•••• ${current.card || '—'}`, CalendarDays],
              ].map(([k, v, Icon]) => (
                <div key={k} className="rounded-xl bg-ink-50 p-3">
                  <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-ink-400"><Icon className="h-3 w-3" /> {k}</p>
                  <p className="mt-1 text-[13px] font-bold text-ink-900">{v}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2 text-[11.5px]">
              <p className="flex items-center gap-2 text-ink-600"><Mail className="h-3.5 w-3.5 text-ink-400" /> {current.email}</p>
              <p className="flex items-center gap-2 text-ink-600"><Phone className="h-3.5 w-3.5 text-ink-400" /> {current.phone}</p>
              <p className="flex items-center gap-2 text-ink-600"><MapPin className="h-3.5 w-3.5 text-ink-400" /> {current.address || 'Sin dirección'}</p>
            </div>
            <div className="rounded-xl border border-ink-100 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Verificación</p>
                <Badge tone="slate">KYC demo</Badge>
              </div>
              <div className="mt-2 space-y-2">
                {[['Facial', current.verification?.face], ['Identidad', current.verification?.identity]].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between text-[11px]">
                    <span className="text-ink-500">{label}</span>
                    <StatusBadge map={verificationStatus} value={value || 'unverified'} />
                  </div>
                ))}
              </div>
            </div>
            {current.notes && <p className="rounded-xl bg-amber-50 p-3 text-[10.5px] leading-relaxed text-amber-800">{current.notes}</p>}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Últimos viajes</p>
              {currentBookings.length === 0 ? (
                <p className="mt-1 text-[11px] text-ink-400">Sin viajes registrados.</p>
              ) : (
                <div className="mt-1.5 space-y-1">
                  {currentBookings.slice(0, 4).map((b) => (
                    <div key={b.id} className="flex items-center gap-2 rounded-lg bg-ink-50 px-2.5 py-2 text-[10.5px]">
                      <span className="font-bold text-ink-700">{b.id}</span>
                      <span className="min-w-0 flex-1 truncate text-ink-500">{b.from.name} → {b.to.name}</span>
                      <span className="font-semibold text-ink-800">{money(b.fare)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="text-[9.5px] text-ink-400">{currentTx.length} transacciones simuladas · {formatDateTime(new Date().toISOString())}</p>
          </div>
        )}
      </Drawer>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar cliente' : 'Añadir cliente'}
        description="Los datos se guardan solo en esta demo."
        footer={<><Button variant="secondary" onClick={() => setFormOpen(false)}>Cancelar</Button><Button icon={Check} onClick={save}>{editing ? 'Guardar cambios' : 'Crear cliente'}</Button></>}
      >
        <div className="space-y-3.5">
          <Field label="Nombre completo" required>
            <Input value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setError('') }} placeholder="Ej. María López" />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Correo electrónico" required>
              <Input value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setError('') }} placeholder="maria@demo.movego" />
            </Field>
            <Field label="Teléfono">
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+34 600 000 000" />
            </Field>
            <Field label="Ciudad">
              <Select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
                {['Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Bilbao'].map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Dirección">
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Calle, número, distrito" />
            </Field>
          </div>
          <Field label="Notas internas">
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input min-h-[70px] text-[12px]" placeholder="Preferencias, incidencias, observaciones…" />
          </Field>
          {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
        </div>
      </Modal>

      <ConfirmModal
        open={!!blockTarget}
        onClose={() => setBlockTarget(null)}
        onConfirm={() => {
          toggleCustomerBlock(blockTarget.id)
          toast(blockTarget.status === 'blocked' ? 'Cliente desbloqueado en la demo.' : 'Cliente bloqueado en la demo.', blockTarget.status === 'blocked' ? 'success' : 'warning')
          setBlockTarget(null)
        }}
        title={blockTarget?.status === 'blocked' ? '¿Desbloquear cliente?' : '¿Bloquear cliente?'}
        description={blockTarget?.status === 'blocked' ? 'Podrá volver a reservar viajes en la demo.' : 'No podrá reservar viajes en la demo hasta ser desbloqueado.'}
        confirmLabel={blockTarget?.status === 'blocked' ? 'Desbloquear' : 'Bloquear'}
      >
        {blockTarget && (
          <div className="rounded-xl bg-ink-50 p-3 text-[11.5px] text-ink-600">
            <p className="font-semibold text-ink-800">{blockTarget.name}</p>
            <p>{blockTarget.id} · {blockTarget.email}</p>
          </div>
        )}
      </ConfirmModal>
    </div>
  )
}
