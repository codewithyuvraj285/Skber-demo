import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  BadgeCheck,
  Ban,
  Car,
  Check,
  ChevronRight,
  CircleAlert,
  Download,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Power,
  ShieldCheck,
  Star,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  cn,
  documentTypeLabels,
  downloadCSV,
  formatDate,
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

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  city: 'Madrid',
  licenseNumber: '',
  licenseExpiry: '',
  vehicleId: '',
  bank: '',
  notes: '',
  verification: 'pending',
}

export default function AdminDrivers() {
  const { drivers, vehicles, bookings, addDriver, updateDriver, toggleDriverActive, toast } = useApp()
  const [params] = useSearchParams()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState(params.get('q') || '')
  const [verification, setVerification] = useState('all')
  const [selected, setSelected] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [suspendTarget, setSuspendTarget] = useState(null)

  const filtered = useMemo(
    () =>
      drivers.filter((d) => {
        if (tab === 'online' && d.status === 'offline') return false
        if (tab === 'offline' && d.status !== 'offline') return false
        if (tab === 'ontrip' && d.status !== 'on_trip') return false
        if (verification !== 'all' && d.verification !== verification) return false
        if (query) {
          const q = query.toLowerCase()
          const vehicle = vehicles.find((v) => v.id === d.vehicleId)
          return `${d.name} ${d.email} ${d.phone} ${d.id} ${d.licenseNumber} ${vehicle?.plate || ''}`.toLowerCase().includes(q)
        }
        return true
      }),
    [drivers, vehicles, tab, verification, query],
  )

  const current = selected ? drivers.find((d) => d.id === selected) : null
  const currentVehicle = current ? vehicles.find((v) => v.id === current.vehicleId) : null
  const currentBookings = current
    ? bookings.filter((b) => b.driverId === current.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    : []

  const online = drivers.filter((d) => d.status !== 'offline').length
  const pending = drivers.filter((d) => d.verification !== 'approved').length
  const earnings = drivers.reduce((s, d) => s + (d.earnings || 0), 0)

  const openAdd = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setError('')
    setFormOpen(true)
  }

  const openEdit = (d) => {
    setEditing(d)
    setForm({
      name: d.name,
      email: d.email,
      phone: d.phone,
      city: d.city || 'Madrid',
      licenseNumber: d.licenseNumber || '',
      licenseExpiry: d.licenseExpiry ? new Date(d.licenseExpiry).toISOString().slice(0, 10) : '',
      vehicleId: d.vehicleId || '',
      bank: d.bank || '',
      notes: d.notes || '',
      verification: d.verification || 'pending',
    })
    setError('')
    setFormOpen(true)
  }

  const save = () => {
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      setError('Nombre, correo y teléfono son obligatorios.')
      return
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setError('El correo electrónico no es válido.')
      return
    }
    const patch = {
      ...form,
      licenseExpiry: form.licenseExpiry ? new Date(`${form.licenseExpiry}T12:00:00`).toISOString() : null,
      vehicleId: form.vehicleId || null,
    }
    if (editing) {
      updateDriver(editing.id, patch)
      toast('Conductor actualizado en la demo.', 'success')
    } else {
      addDriver(patch)
      toast('Conductor añadido. Debe completar la verificación.', 'success', 'Nuevo conductor')
    }
    setFormOpen(false)
  }

  const exportCsv = () => {
    downloadCSV('movego-conductores.csv', [
      ['MOVEGO · Conductores (DEMO)'],
      [],
      ['ID', 'Nombre', 'Email', 'Teléfono', 'Ciudad', 'Estado', 'Verificación', 'Viajes', 'Valoración', 'Ganancias', 'Vehículo'],
      ...filtered.map((d) => {
        const v = vehicles.find((x) => x.id === d.vehicleId)
        return [
          d.id,
          d.name,
          d.email,
          d.phone,
          d.city,
          d.status,
          d.verification,
          d.trips,
          d.rating,
          d.earnings,
          v ? `${v.make} ${v.model} · ${v.plate}` : '—',
        ]
      }),
      [],
      ['Datos ficticios sin validez legal.'],
    ])
    toast('Listado de conductores exportado.', 'success')
  }

  const columns = [
    {
      key: 'name',
      label: 'Conductor',
      sortable: true,
      render: (d) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={d.name} size={32} src={d.faceSnapshot || undefined} status={d.status} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink-900">{d.name}</p>
            <p className="text-[10px] text-ink-400">{d.id} · {d.city}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'vehicle',
      label: 'Vehículo',
      render: (d) => {
        const v = vehicles.find((x) => x.id === d.vehicleId)
        return v ? (
          <div>
            <p className="text-[11.5px] font-semibold text-ink-700">{v.make} {v.model}</p>
            <p className="font-mono text-[10px] text-ink-400">{v.plate}</p>
          </div>
        ) : (
          <span className="text-[11px] text-ink-400">Sin asignar</span>
        )
      },
    },
    { key: 'trips', label: 'Viajes', sortable: true, render: (d) => <span className="font-semibold text-ink-700">{d.trips?.toLocaleString('es-ES') || 0}</span> },
    {
      key: 'rating',
      label: 'Valoración',
      sortable: true,
      render: (d) => (
        <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-600">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {d.rating ? d.rating.toFixed(2).replace('.', ',') : '—'}
        </span>
      ),
    },
    {
      key: 'earnings',
      label: 'Ganancias',
      sortable: true,
      render: (d) => <span className="font-bold text-ink-900">{money(d.earnings)}</span>,
    },
    { key: 'verification', label: 'Verificación', sortable: true, render: (d) => <StatusBadge map={verificationStatus} value={d.verification} /> },
    {
      key: 'status',
      label: 'Estado',
      sortable: true,
      render: (d) => (
        <Badge tone={d.status === 'on_trip' ? 'amber' : d.status === 'online' ? 'green' : 'slate'} dot>
          {d.status === 'on_trip' ? 'En viaje' : d.status === 'online' ? 'Disponible' : 'Desconectado'}
        </Badge>
      ),
    },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Conductores"
        subtitle="Flota de conductores, documentación, estado de conexión y rendimiento simulado."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Button icon={Plus} onClick={openAdd}>Añadir conductor</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Conductores totales" value={drivers.length} icon={Car} tone="brand" sub={`${online} conectados ahora`} />
        <StatCard label="Verificación pendiente" value={pending} icon={BadgeCheck} tone="amber" sub="Requieren revisión" />
        <StatCard label="Ganancias históricas" value={money(earnings)} icon={Wallet} tone="green" sub="Neto simulado" />
        <StatCard label="Valoración media" value={(
          drivers.filter((d) => d.rating > 0).reduce((s, d) => s + d.rating, 0) /
          Math.max(1, drivers.filter((d) => d.rating > 0).length)
        ).toFixed(2).replace('.', ',')} icon={Star} tone="violet" sub="Flota demo" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'all', label: 'Todos', count: drivers.length },
              { id: 'online', label: 'Conectados', count: drivers.filter((d) => d.status !== 'offline').length },
              { id: 'ontrip', label: 'En viaje', count: drivers.filter((d) => d.status === 'on_trip').length },
              { id: 'offline', label: 'Desconectados', count: drivers.filter((d) => d.status === 'offline').length },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select value={verification} onChange={(e) => setVerification(e.target.value)} className="!h-9 !py-1.5 sm:w-44">
              <option value="all">Toda verificación</option>
              <option value="approved">Aprobados</option>
              <option value="pending">Pendientes</option>
              <option value="rejected">Rechazados</option>
              <option value="suspended">Suspendidos</option>
            </Select>
            <SearchInput value={query} onChange={setQuery} placeholder="Nombre, email, matrícula…" className="sm:w-64" />
          </div>
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={8}
          initialSort={{ key: 'name', dir: 'asc' }}
          onRowClick={(d) => setSelected(d.id)}
          empty={<EmptyState icon={Car} title="Sin conductores" description="Ajusta los filtros o añade un conductor a la demo." action={<Button size="sm" onClick={openAdd}>Añadir conductor</Button>} />}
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
                variant={current.status === 'offline' ? 'success' : 'secondary'}
                size="sm"
                icon={Power}
                onClick={() => { toggleDriverActive(current.id); toast(current.status === 'offline' ? 'Conductor conectado (demo).' : 'Conductor desconectado.', 'info') }}
              >
                {current.status === 'offline' ? 'Conectar' : 'Desconectar'}
              </Button>
              <Button
                variant="danger"
                size="sm"
                icon={Ban}
                onClick={() => { setSuspendTarget(current); setSelected(null) }}
              >
                Suspender
              </Button>
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={current.name} size={56} src={current.faceSnapshot || undefined} status={current.status} />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold text-ink-900">{current.name}</p>
                <p className="text-[11px] text-ink-400">{current.email}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <StatusBadge map={verificationStatus} value={current.verification} />
                  <Badge tone={current.status === 'on_trip' ? 'amber' : current.status === 'online' ? 'green' : 'slate'} dot>
                    {current.status === 'on_trip' ? 'En viaje' : current.status === 'online' ? 'Disponible' : 'Desconectado'}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                ['Viajes', current.trips?.toLocaleString('es-ES') || 0, Car],
                ['Valoración', current.rating ? current.rating.toFixed(2).replace('.', ',') : '—', Star],
                ['Ganancias', money(current.earnings), TrendingUp],
                ['Aceptación', `${current.acceptance || 0} %`, BadgeCheck],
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
              <p className="flex items-center gap-2 text-ink-600"><MapPin className="h-3.5 w-3.5 text-ink-400" /> {current.city}, España</p>
              <p className="flex items-center gap-2 text-ink-600"><ShieldCheck className="h-3.5 w-3.5 text-ink-400" /> Permiso {current.licenseNumber} · vence {formatDate(current.licenseExpiry)}</p>
            </div>

            <div className="rounded-xl border border-ink-200 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Documentación</p>
              <div className="mt-2 space-y-2">
                {['face', 'identity', 'license', 'insurance', 'permit'].map((key) => (
                  <div key={key} className="flex items-center justify-between text-[11px]">
                    <span className="text-ink-500">{documentTypeLabels[key]}</span>
                    <StatusBadge map={verificationStatus} value={current.docs?.[key] || 'unverified'} />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-ink-200 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Vehículo asignado</p>
              {currentVehicle ? (
                <div className="mt-1.5 flex items-center justify-between">
                  <div>
                    <p className="text-[12px] font-semibold text-ink-800">{currentVehicle.make} {currentVehicle.model}</p>
                    <p className="text-[10px] text-ink-400">{currentVehicle.color} · {currentVehicle.year}</p>
                  </div>
                  <span className="rounded-md border border-ink-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink-700">{currentVehicle.plate}</span>
                </div>
              ) : (
                <p className="mt-1 text-[11px] text-ink-400">Sin vehículo asignado.</p>
              )}
            </div>

            {current.notes && (
              <div className="rounded-xl bg-amber-50 p-3 text-[10.5px] leading-relaxed text-amber-800">
                <CircleAlert className="mr-1 inline h-3 w-3" /> {current.notes}
              </div>
            )}

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Últimos viajes</p>
              {currentBookings.length === 0 ? (
                <p className="mt-1 text-[11px] text-ink-400">Sin viajes registrados.</p>
              ) : (
                <div className="mt-1.5 space-y-1">
                  {currentBookings.slice(0, 5).map((b) => (
                    <div key={b.id} className="flex items-center gap-2 rounded-lg bg-ink-50 px-2.5 py-2 text-[10.5px]">
                      <span className="font-bold text-ink-700">{b.id}</span>
                      <span className="min-w-0 flex-1 truncate text-ink-500">{b.from.name} → {b.to.name}</span>
                      <span className="font-semibold text-ink-800">{money(b.driverEarning || b.fare * 0.8)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar conductor' : 'Añadir conductor'}
        description="Los datos se guardan solo en el navegador de esta demo."
        size="lg"
        footer={<><Button variant="secondary" onClick={() => setFormOpen(false)}>Cancelar</Button><Button icon={Check} onClick={save}>{editing ? 'Guardar cambios' : 'Crear conductor'}</Button></>}
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Field label="Nombre completo" required>
            <Input value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setError('') }} placeholder="Ej. Carlos Mendoza" />
          </Field>
          <Field label="Correo electrónico" required>
            <Input value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setError('') }} placeholder="conductor@demo.movego" />
          </Field>
          <Field label="Teléfono" required>
            <Input value={form.phone} onChange={(e) => { setForm({ ...form, phone: e.target.value }); setError('') }} placeholder="+34 600 000 000" />
          </Field>
          <Field label="Ciudad">
            <Select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
              {['Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Bilbao'].map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Permiso de conducir">
            <Input value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} placeholder="L-0000000" />
          </Field>
          <Field label="Caducidad del permiso">
            <Input type="date" value={form.licenseExpiry} onChange={(e) => setForm({ ...form, licenseExpiry: e.target.value })} />
          </Field>
          <Field label="Vehículo asignado">
            <Select value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>
              <option value="">Sin asignar</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.plate} · {v.make} {v.model}</option>)}
            </Select>
          </Field>
          <Field label="Estado de verificación">
            <Select value={form.verification} onChange={(e) => setForm({ ...form, verification: e.target.value })}>
              <option value="pending">Pendiente</option>
              <option value="approved">Aprobado</option>
              <option value="rejected">Rechazado</option>
              <option value="suspended">Suspendido</option>
            </Select>
          </Field>
          <Field label="Cuenta bancaria (simulada)" className="sm:col-span-2" hint="IBAN ficticio; no se realizan transferencias.">
            <Input value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })} placeholder="ES00 •••• •••• 0000" />
          </Field>
          <Field label="Notas internas" className="sm:col-span-2">
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input min-h-[70px] text-[12px]" placeholder="Turnos, incidencias, observaciones…" />
          </Field>
          {error && <p className="text-[11px] font-medium text-red-600 sm:col-span-2">{error}</p>}
        </div>
      </Modal>

      <ConfirmModal
        open={!!suspendTarget}
        onClose={() => setSuspendTarget(null)}
        onConfirm={() => {
          updateDriver(suspendTarget.id, { status: 'offline', verification: 'suspended', notes: `${suspendTarget.notes || ''} Cuenta suspendida por administración en la demo.`.trim() })
          toast('Conductor suspendido. No recibirá viajes.', 'warning', 'Conductor suspendido')
          setSuspendTarget(null)
        }}
        title="¿Suspender conductor?"
        description="Su verificación quedará suspendida y se desconectará de la demo."
        confirmLabel="Suspender"
      >
        {suspendTarget && (
          <div className="rounded-xl bg-ink-50 p-3 text-[11.5px] text-ink-600">
            <p className="font-semibold text-ink-800">{suspendTarget.name}</p>
            <p>{suspendTarget.id} · {suspendTarget.email}</p>
            <p className="mt-1 text-[10.5px] text-ink-400">Puedes reactivarlo editando su verificación.</p>
          </div>
        )}
      </ConfirmModal>
    </div>
  )
}
