import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CarFront,
  Check,
  ChevronRight,
  CircleAlert,
  Download,
  Fuel,
  Gauge,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  categoryById,
  docStatus,
  downloadCSV,
  formatDate,
  money,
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
  Tabs,
} from '../../components/ui'

const EMPTY_FORM = {
  plate: '',
  make: '',
  model: '',
  year: new Date().getFullYear(),
  color: 'Blanco',
  category: 'comfort',
  driverId: '',
  status: 'available',
  insuranceProvider: '',
  insurancePolicy: '',
  insuranceExpiry: '',
  permitNumber: '',
  permitExpiry: '',
  km: 0,
  notes: '',
}

const STATUS_TONE = { available: 'green', on_trip: 'amber', maintenance: 'red', offline: 'slate' }
const STATUS_LABEL = { available: 'Disponible', on_trip: 'En viaje', maintenance: 'En taller', offline: 'Fuera de servicio' }

export default function AdminVehicles() {
  const { vehicles, drivers, bookings, addVehicle, updateVehicle, deleteVehicle, updateDriver, toast } = useApp()
  const [params] = useSearchParams()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState(params.get('q') || '')
  const [category, setCategory] = useState('all')
  const [selected, setSelected] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const filtered = useMemo(
    () =>
      vehicles.filter((v) => {
        if (tab !== 'all' && v.status !== tab) return false
        if (category !== 'all' && v.category !== category) return false
        if (query) {
          const q = query.toLowerCase()
          return `${v.plate} ${v.make} ${v.model} ${v.color} ${v.id}`.toLowerCase().includes(q)
        }
        return true
      }),
    [vehicles, tab, category, query],
  )

  const current = selected ? vehicles.find((v) => v.id === selected) : null
  const currentDriver = current ? drivers.find((d) => d.id === current.driverId) : null
  const currentBookings = current ? bookings.filter((b) => b.vehicleId === current.id) : []
  const expiring = vehicles.filter((v) => ['expiring', 'expired'].includes(docStatus(v.insuranceExpiry).key) || ['expiring', 'expired'].includes(docStatus(v.permitExpiry).key))

  const openAdd = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setError('')
    setFormOpen(true)
  }

  const openEdit = (v) => {
    setEditing(v)
    setForm({
      plate: v.plate,
      make: v.make,
      model: v.model,
      year: v.year,
      color: v.color,
      category: v.category,
      driverId: v.driverId || '',
      status: v.status,
      insuranceProvider: v.insuranceProvider || '',
      insurancePolicy: v.insurancePolicy || '',
      insuranceExpiry: v.insuranceExpiry ? new Date(v.insuranceExpiry).toISOString().slice(0, 10) : '',
      permitNumber: v.permitNumber || '',
      permitExpiry: v.permitExpiry ? new Date(v.permitExpiry).toISOString().slice(0, 10) : '',
      km: v.km || 0,
      notes: v.notes || '',
    })
    setError('')
    setFormOpen(true)
  }

  const save = () => {
    if (!form.plate.trim() || !form.make.trim() || !form.model.trim()) {
      setError('Matrícula, marca y modelo son obligatorios.')
      return
    }
    const duplicate = vehicles.find(
      (v) => v.plate.replace(/\s/g, '').toLowerCase() === form.plate.replace(/\s/g, '').toLowerCase() && v.id !== editing?.id,
    )
    if (duplicate) {
      setError('Ya existe un vehículo con esa matrícula en la demo.')
      return
    }
    const patch = {
      ...form,
      year: Number(form.year),
      km: Number(form.km) || 0,
      driverId: form.driverId || null,
      insuranceExpiry: form.insuranceExpiry ? new Date(`${form.insuranceExpiry}T12:00:00`).toISOString() : null,
      permitExpiry: form.permitExpiry ? new Date(`${form.permitExpiry}T12:00:00`).toISOString() : null,
    }
    if (editing) {
      updateVehicle(editing.id, patch)
      if (form.driverId) updateDriver(form.driverId, { vehicleId: editing.id })
      toast('Vehículo actualizado en la demo.', 'success')
    } else {
      addVehicle(patch)
      toast('Vehículo añadido a la flota simulada.', 'success', 'Nuevo vehículo')
    }
    setFormOpen(false)
  }

  const changeStatus = (v, status) => {
    updateVehicle(v.id, { status })
    toast(`Vehículo ${v.plate} marcado como ${STATUS_LABEL[status].toLowerCase()}.`, 'info')
  }

  const exportCsv = () => {
    downloadCSV('movego-vehiculos.csv', [
      ['MOVEGO · Vehículos (DEMO)'],
      [],
      ['ID', 'Matrícula', 'Marca', 'Modelo', 'Año', 'Categoría', 'Conductor', 'Estado', 'Km', 'Seguro', 'Vence seguro', 'Permiso VTC'],
      ...filtered.map((v) => [
        v.id,
        v.plate,
        v.make,
        v.model,
        v.year,
        categoryById(v.category).name,
        drivers.find((d) => d.id === v.driverId)?.name || '—',
        STATUS_LABEL[v.status],
        v.km,
        v.insuranceProvider,
        formatDate(v.insuranceExpiry),
        v.permitNumber,
      ]),
      [],
      ['Datos ficticios sin validez legal.'],
    ])
    toast('Flota exportada en CSV.', 'success')
  }

  const columns = [
    {
      key: 'plate',
      label: 'Vehículo',
      sortable: true,
      render: (v) => (
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-100 text-ink-500"><CarFront className="h-4 w-4" /></span>
          <div>
            <p className="font-semibold text-ink-900">{v.make} {v.model}</p>
            <p className="font-mono text-[10px] text-ink-400">{v.plate} · {v.year}</p>
          </div>
        </div>
      ),
    },
    { key: 'category', label: 'Categoría', sortable: true, render: (v) => <Badge tone="slate">{categoryById(v.category).name.replace('MOVEGO ', '')}</Badge> },
    {
      key: 'driverId',
      label: 'Conductor',
      render: (v) => <span className="text-[11.5px] text-ink-600">{drivers.find((d) => d.id === v.driverId)?.name || 'Sin asignar'}</span>,
    },
    { key: 'km', label: 'Kilómetros', sortable: true, render: (v) => <span className="text-[11.5px] text-ink-500">{v.km.toLocaleString('es-ES')} km</span> },
    {
      key: 'insuranceExpiry',
      label: 'Seguro',
      sortable: true,
      render: (v) => {
        const s = docStatus(v.insuranceExpiry)
        return <Badge tone={s.key === 'expired' ? 'red' : s.key === 'expiring' ? 'amber' : 'green'}>{s.label}</Badge>
      },
    },
    { key: 'permitExpiry', label: 'Permiso VTC', sortable: true, render: (v) => <span className="text-[11px] text-ink-500">{formatDate(v.permitExpiry)}</span> },
    { key: 'status', label: 'Estado', sortable: true, render: (v) => <Badge tone={STATUS_TONE[v.status]} dot>{STATUS_LABEL[v.status]}</Badge> },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Vehículos"
        subtitle="Flota, asignaciones, seguros y permisos de la operación simulada."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Button icon={Plus} onClick={openAdd}>Añadir vehículo</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Vehículos" value={vehicles.length} icon={CarFront} tone="brand" sub={`${vehicles.filter((v) => v.status === 'available').length} disponibles`} />
        <StatCard label="En viaje" value={vehicles.filter((v) => v.status === 'on_trip').length} icon={Gauge} tone="violet" sub="Asignados ahora" />
        <StatCard label="En taller" value={vehicles.filter((v) => v.status === 'maintenance').length} icon={Wrench} tone="red" sub="No asignables" />
        <StatCard label="Docs. por vencer" value={expiring.length} icon={ShieldCheck} tone="amber" sub="Seguro o permiso" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'all', label: 'Todos', count: vehicles.length },
              { id: 'available', label: 'Disponibles', count: vehicles.filter((v) => v.status === 'available').length },
              { id: 'on_trip', label: 'En viaje', count: vehicles.filter((v) => v.status === 'on_trip').length },
              { id: 'maintenance', label: 'En taller', count: vehicles.filter((v) => v.status === 'maintenance').length },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select value={category} onChange={(e) => setCategory(e.target.value)} className="!h-9 !py-1.5 sm:w-40">
              <option value="all">Todas las categorías</option>
              {['lite', 'comfort', 'xl', 'premium', 'moto'].map((c) => <option key={c} value={c}>{categoryById(c).name}</option>)}
            </Select>
            <SearchInput value={query} onChange={setQuery} placeholder="Matrícula, marca, modelo…" className="sm:w-60" />
          </div>
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={8}
          initialSort={{ key: 'plate', dir: 'asc' }}
          onRowClick={(v) => setSelected(v.id)}
          empty={<EmptyState icon={CarFront} title="Sin vehículos" description="Ajusta los filtros o añade un vehículo a la demo." action={<Button size="sm" onClick={openAdd}>Añadir vehículo</Button>} />}
        />
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current ? `${current.make} ${current.model}` : ''}
        subtitle={current ? `${current.plate} · ${categoryById(current.category).name}` : ''}
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" icon={Pencil} onClick={() => { openEdit(current); setSelected(null) }}>Editar</Button>
              {current.status !== 'maintenance' ? (
                <Button variant="secondary" size="sm" icon={Wrench} onClick={() => { changeStatus(current, 'maintenance'); setSelected(null) }}>Enviar a taller</Button>
              ) : (
                <Button variant="success" size="sm" icon={Check} onClick={() => { changeStatus(current, 'available'); setSelected(null) }}>Marcar disponible</Button>
              )}
              <Button variant="danger" size="sm" icon={Trash2} onClick={() => { setDeleteTarget(current); setSelected(null) }}>Eliminar</Button>
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-ink-200 p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-ink-100 text-ink-700"><CarFront className="h-6 w-6" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-extrabold text-ink-950">{current.make} {current.model}</p>
                  <p className="text-[11px] text-ink-400">{current.color} · {current.year} · {current.km.toLocaleString('es-ES')} km</p>
                </div>
                <span className="rounded-md border border-ink-200 px-2 py-1 font-mono text-[11px] font-bold text-ink-700">{current.plate}</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[10.5px]">
                <div className="rounded-lg bg-ink-50 p-2.5"><p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Categoría</p><p className="mt-0.5 font-semibold text-ink-800">{categoryById(current.category).name}</p></div>
                <div className="rounded-lg bg-ink-50 p-2.5"><p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">Estado</p><p className="mt-0.5 font-semibold text-ink-800">{STATUS_LABEL[current.status]}</p></div>
              </div>
            </div>

            {currentDriver ? (
              <div className="flex items-center gap-3 rounded-xl border border-ink-200 p-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600"><Fuel className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-semibold text-ink-800">{currentDriver.name}</p>
                  <p className="text-[10px] text-ink-400">{currentDriver.phone} · {currentDriver.city}</p>
                </div>
                <Badge tone={currentDriver.verification === 'approved' ? 'green' : 'amber'}>{currentDriver.verification === 'approved' ? 'Verificado' : 'Pendiente'}</Badge>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-ink-200 p-3 text-[11px] text-ink-400">Sin conductor asignado.</div>
            )}

            <div className="rounded-xl border border-ink-200 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Documentación</p>
              <div className="mt-2 space-y-2 text-[11px]">
                <div className="flex items-center justify-between"><span className="text-ink-500">Seguro · {current.insuranceProvider}</span><Badge tone={docStatus(current.insuranceExpiry).key === 'expired' ? 'red' : docStatus(current.insuranceExpiry).key === 'expiring' ? 'amber' : 'green'}>{formatDate(current.insuranceExpiry)}</Badge></div>
                <div className="flex items-center justify-between"><span className="text-ink-500">Póliza</span><span className="font-semibold text-ink-800">{current.insurancePolicy}</span></div>
                <div className="flex items-center justify-between"><span className="text-ink-500">Permiso VTC</span><span className="font-semibold text-ink-800">{current.permitNumber}</span></div>
                <div className="flex items-center justify-between"><span className="text-ink-500">Vence permiso</span><span className="font-semibold text-ink-800">{formatDate(current.permitExpiry)}</span></div>
              </div>
            </div>

            {current.notes && (
              <div className="rounded-xl bg-amber-50 p-3 text-[10.5px] leading-relaxed text-amber-800">
                <CircleAlert className="mr-1 inline h-3 w-3" /> {current.notes}
              </div>
            )}

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Últimos servicios</p>
              {currentBookings.length === 0 ? (
                <p className="mt-1 text-[11px] text-ink-400">Sin viajes con este vehículo.</p>
              ) : (
                <div className="mt-1.5 space-y-1">
                  {currentBookings.slice(0, 5).map((b) => (
                    <div key={b.id} className="flex items-center gap-2 rounded-lg bg-ink-50 px-2.5 py-2 text-[10.5px]">
                      <span className="font-bold text-ink-700">{b.id}</span>
                      <span className="min-w-0 flex-1 truncate text-ink-500">{b.from.name} → {b.to.name}</span>
                      <span className="font-semibold text-ink-800">{money(b.fare)}</span>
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
        title={editing ? 'Editar vehículo' : 'Añadir vehículo'}
        description="La flota y la documentación son ficticias."
        size="lg"
        footer={<><Button variant="secondary" onClick={() => setFormOpen(false)}>Cancelar</Button><Button icon={Check} onClick={save}>{editing ? 'Guardar cambios' : 'Crear vehículo'}</Button></>}
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Field label="Matrícula" required>
            <Input value={form.plate} onChange={(e) => { setForm({ ...form, plate: e.target.value.toUpperCase() }); setError('') }} placeholder="0000 XXX" />
          </Field>
          <Field label="Categoría">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {['lite', 'comfort', 'xl', 'premium', 'moto'].map((c) => <option key={c} value={c}>{categoryById(c).name}</option>)}
            </Select>
          </Field>
          <Field label="Marca" required>
            <Input value={form.make} onChange={(e) => { setForm({ ...form, make: e.target.value }); setError('') }} placeholder="Toyota" />
          </Field>
          <Field label="Modelo" required>
            <Input value={form.model} onChange={(e) => { setForm({ ...form, model: e.target.value }); setError('') }} placeholder="Prius" />
          </Field>
          <Field label="Año">
            <Input type="number" min="2000" max="2030" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
          </Field>
          <Field label="Color">
            <Input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} placeholder="Blanco" />
          </Field>
          <Field label="Conductor asignado">
            <Select value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })}>
              <option value="">Sin asignar</option>
              {drivers.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.id}</option>)}
            </Select>
          </Field>
          <Field label="Estado operativo">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Kilómetros">
            <Input type="number" min="0" value={form.km} onChange={(e) => setForm({ ...form, km: e.target.value })} />
          </Field>
          <Field label="Aseguradora">
            <Input value={form.insuranceProvider} onChange={(e) => setForm({ ...form, insuranceProvider: e.target.value })} placeholder="Mutua Madrileña" />
          </Field>
          <Field label="Número de póliza">
            <Input value={form.insurancePolicy} onChange={(e) => setForm({ ...form, insurancePolicy: e.target.value })} placeholder="MM-000000" />
          </Field>
          <Field label="Vencimiento del seguro">
            <Input type="date" value={form.insuranceExpiry} onChange={(e) => setForm({ ...form, insuranceExpiry: e.target.value })} />
          </Field>
          <Field label="Permiso VTC">
            <Input value={form.permitNumber} onChange={(e) => setForm({ ...form, permitNumber: e.target.value })} placeholder="VTC-MAD-00000" />
          </Field>
          <Field label="Vencimiento del permiso">
            <Input type="date" value={form.permitExpiry} onChange={(e) => setForm({ ...form, permitExpiry: e.target.value })} />
          </Field>
          <Field label="Notas internas" className="sm:col-span-2">
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input min-h-[70px] text-[12px]" placeholder="Observaciones, incidencias, configuración…" />
          </Field>
          {error && <p className="text-[11px] font-medium text-red-600 sm:col-span-2">{error}</p>}
        </div>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteVehicle(deleteTarget.id)
          toast('Vehículo eliminado de la demo.', 'warning')
          setDeleteTarget(null)
        }}
        title="¿Eliminar vehículo?"
        description="Se eliminará de la flota simulada y se desasignará del conductor."
        confirmLabel="Eliminar vehículo"
      >
        {deleteTarget && (
          <div className="rounded-xl bg-ink-50 p-3 text-[11.5px] text-ink-600">
            <p className="font-semibold text-ink-800">{deleteTarget.make} {deleteTarget.model}</p>
            <p>{deleteTarget.plate} · {categoryById(deleteTarget.category).name}</p>
            <p className="mt-1 text-[10.5px] text-red-600">Esta acción no se puede deshacer en la demo.</p>
          </div>
        )}
      </ConfirmModal>
    </div>
  )
}
