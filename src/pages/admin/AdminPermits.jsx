import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  CalendarClock,
  Check,
  ChevronRight,
  CircleAlert,
  Download,
  FileBadge,
  Pencil,
  ShieldCheck,
  ShieldX,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  cn,
  downloadCSV,
  formatDate,
  toISODateInput,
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

const PERMIT_STATUS = {
  active: { label: 'Vigente', tone: 'green' },
  expiring: { label: 'Por vencer', tone: 'amber' },
  expired: { label: 'Caducado', tone: 'red' },
}

export default function AdminPermits() {
  const { permits, vehicles, drivers, updatePermit, updateVehicle, toast } = useApp()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})
  const [error, setError] = useState('')

  const vehicleOf = (permit) => vehicles.find((v) => v.id === permit.vehicleId)
  const driverOf = (permit) => {
    const vehicle = vehicleOf(permit)
    return drivers.find((d) => d.id === vehicle?.driverId)
  }

  const sorted = useMemo(
    () => [...permits].sort((a, b) => new Date(a.validTo) - new Date(b.validTo)),
    [permits],
  )

  const filtered = useMemo(
    () =>
      sorted.filter((p) => {
        if (tab !== 'all' && p.status !== tab) return false
        if (query) {
          const q = query.toLowerCase()
          const vehicle = vehicleOf(p)
          return `${p.id} ${p.number} ${p.type} ${p.authority} ${vehicle?.plate || ''} ${vehicle?.make || ''} ${vehicle?.model || ''}`
            .toLowerCase()
            .includes(q)
        }
        return true
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sorted, tab, query, vehicles],
  )

  const current = selected ? permits.find((p) => p.id === selected) : null
  const currentVehicle = current ? vehicleOf(current) : null
  const currentDriver = current ? driverOf(current) : null

  const active = permits.filter((p) => p.status === 'active')
  const expiring = permits.filter((p) => p.status === 'expiring')
  const expired = permits.filter((p) => p.status === 'expired')

  const openEdit = (permit) => {
    setEditing(permit)
    setForm({
      type: permit.type,
      number: permit.number,
      authority: permit.authority,
      validTo: toISODateInput(permit.validTo),
      notes: permit.notes || '',
    })
    setError('')
  }

  const save = () => {
    if (!form.number?.trim() || !form.validTo) {
      setError('Número de permiso y vencimiento son obligatorios.')
      return
    }
    const validTo = new Date(`${form.validTo}T12:00:00`).toISOString()
    const status = new Date(validTo) < new Date()
      ? 'expired'
      : new Date(validTo) < new Date(Date.now() + 60 * 86400000)
        ? 'expiring'
        : 'active'
    const patch = {
      type: form.type,
      number: form.number.trim(),
      authority: form.authority,
      validTo,
      notes: form.notes,
      status,
    }
    updatePermit(editing.id, patch)
    const vehicle = vehicles.find((v) => v.id === editing.vehicleId)
    if (vehicle) {
      updateVehicle(vehicle.id, { permitNumber: patch.number, permitExpiry: validTo })
    }
    toast('Permiso actualizado y sincronizado con el vehículo.', 'success', 'Permisos legales')
    setEditing(null)
  }

  const exportCsv = () => {
    downloadCSV('movego-permisos.csv', [
      ['MOVEGO · Permisos legales VTC (DEMO)'],
      ['Documento sin validez administrativa.'],
      [],
      ['ID', 'Vehículo', 'Matrícula', 'Conductor', 'Tipo', 'Número', 'Autoridad', 'Desde', 'Hasta', 'Estado'],
      ...filtered.map((p) => {
        const vehicle = vehicleOf(p)
        return [
          p.id,
          vehicle ? `${vehicle.make} ${vehicle.model}` : p.vehicleId,
          vehicle?.plate || '',
          driverOf(p)?.name || '',
          p.type,
          p.number,
          p.authority,
          formatDate(p.validFrom),
          formatDate(p.validTo),
          PERMIT_STATUS[p.status]?.label || p.status,
        ]
      }),
      [],
      ['Datos ficticios de demostración.'],
    ])
    toast('Permisos exportados.', 'success')
  }

  const columns = [
    {
      key: 'id',
      label: 'Permiso',
      sortable: true,
      render: (p) => (
        <div>
          <p className="font-bold text-ink-900">{p.id}</p>
          <p className="text-[10px] text-ink-400">{p.number}</p>
        </div>
      ),
    },
    {
      key: 'vehicleId',
      label: 'Vehículo',
      render: (p) => {
        const vehicle = vehicleOf(p)
        return (
          <div>
            <p className="text-[11.5px] font-semibold text-ink-700">{vehicle ? `${vehicle.make} ${vehicle.model}` : p.vehicleId}</p>
            <p className="font-mono text-[10px] text-ink-400">{vehicle?.plate || '—'}</p>
          </div>
        )
      },
    },
    { key: 'type', label: 'Tipo', sortable: true, render: (p) => <Badge tone="slate">{p.type}</Badge> },
    { key: 'authority', label: 'Autoridad', render: (p) => <span className="text-[10.5px] text-ink-500">{p.authority}</span> },
    {
      key: 'validTo',
      label: 'Vence',
      sortable: true,
      render: (p) => (
        <span className={cn('text-[11px]', p.status === 'expired' ? 'font-semibold text-red-600' : p.status === 'expiring' ? 'font-semibold text-amber-600' : 'text-ink-500')}>
          {formatDate(p.validTo)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Estado',
      sortable: true,
      render: (p) => <Badge tone={PERMIT_STATUS[p.status]?.tone} dot>{PERMIT_STATUS[p.status]?.label || p.status}</Badge>,
    },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Permisos legales"
        subtitle="Autorizaciones VTC, licencias municipales y vigencia documental de la flota."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Badge tone={expiring.length || expired.length ? 'amber' : 'green'} dot>{expiring.length + expired.length} por revisar</Badge>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Permisos vigentes" value={active.length} icon={FileBadge} tone="green" sub={`${permits.length} expedientes`} />
        <StatCard label="Por vencer" value={expiring.length} icon={CalendarClock} tone="amber" sub="Próximos 60 días" />
        <StatCard label="Caducados" value={expired.length} icon={ShieldX} tone="red" sub="No aptos para operar" />
        <StatCard label="Autoridad principal" value="CAM" icon={Building2} tone="brand" sub="Comunidad de Madrid" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'all', label: 'Todos', count: permits.length },
              { id: 'active', label: 'Vigentes', count: active.length },
              { id: 'expiring', label: 'Por vencer', count: expiring.length },
              { id: 'expired', label: 'Caducados', count: expired.length },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Permiso, matrícula, autoridad…" className="sm:w-64" />
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={8}
          initialSort={{ key: 'validTo', dir: 'asc' }}
          onRowClick={(p) => setSelected(p.id)}
          empty={<EmptyState icon={FileBadge} title="Sin permisos" description="Ajusta los filtros para ver otros expedientes." />}
        />
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-ink-200 bg-white/60 p-3 text-[10px] leading-relaxed text-ink-400">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Los permisos son ficticios y no representan autorizaciones reales. En producción se verificarían con la autoridad competente.
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current ? `Permiso ${current.id}` : ''}
        subtitle={current ? `${current.type} · ${current.number}` : ''}
        width="max-w-2xl"
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setSelected(null)}>Cerrar</Button>
              <Button size="sm" icon={Pencil} onClick={() => { openEdit(current); setSelected(null) }}>Renovar / editar</Button>
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className={cn('rounded-2xl p-5 text-white', current.status === 'expired' ? 'bg-gradient-to-br from-red-600 to-rose-800' : current.status === 'expiring' ? 'bg-gradient-to-br from-amber-500 to-orange-700' : 'bg-gradient-to-br from-navy-950 to-emerald-900')}>
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/50">{current.authority}</p>
              <p className="mt-1 text-[24px] font-extrabold tracking-tight">{current.type}</p>
              <p className="font-mono text-[11px] text-white/70">{current.number}</p>
              <div className="mt-2 flex items-center gap-2">
                <Badge tone={PERMIT_STATUS[current.status]?.tone}>{PERMIT_STATUS[current.status]?.label}</Badge>
                <span className="text-[10px] text-white/60">Vence {formatDate(current.validTo)}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-ink-200 p-3">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-ink-100 text-ink-600"><FileBadge className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-bold text-ink-900">{currentVehicle ? `${currentVehicle.make} ${currentVehicle.model}` : current.vehicleId}</p>
                <p className="font-mono text-[10px] text-ink-400">{currentVehicle?.plate || '—'} · {currentDriver?.name || 'Sin conductor'}</p>
              </div>
              <Badge tone="slate">{current.fileName}</Badge>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                ['Tipo', current.type],
                ['Número', current.number],
                ['Autoridad', current.authority],
                ['Estado', PERMIT_STATUS[current.status]?.label || current.status],
                ['Vigente desde', formatDate(current.validFrom)],
                ['Vigente hasta', formatDate(current.validTo)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-ink-50 p-2.5">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">{k}</p>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-ink-800">{v}</p>
                </div>
              ))}
            </div>

            {current.notes && (
              <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-[10.5px] leading-relaxed text-amber-800">
                <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {current.notes}
              </div>
            )}

            {current.status !== 'active' && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-[10.5px] leading-relaxed text-red-700">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Un permiso caducado impide operar legalmente. La demo permite renovarlo para continuar con las pruebas.
              </div>
            )}

            <div className="flex items-start gap-2 rounded-xl border border-ink-200 p-3 text-[10px] leading-relaxed text-ink-400">
              <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Expediente de demostración sin validez administrativa.
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Renovar / editar permiso"
        description={editing ? `${editing.id} · los cambios se guardan en la demo.` : ''}
        footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancelar</Button><Button icon={Check} onClick={save}>Guardar permiso</Button></>}
      >
        <div className="space-y-3.5">
          <Field label="Tipo de permiso">
            <Select value={form.type || ''} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option>Autorización VTC</option>
              <option>Licencia de moto VTC</option>
              <option>Licencia municipal</option>
              <option>Autorización interurbana</option>
            </Select>
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Número" required>
              <Input value={form.number || ''} onChange={(e) => { setForm({ ...form, number: e.target.value }); setError('') }} placeholder="VTC-MAD-00000" />
            </Field>
            <Field label="Vencimiento" required>
              <Input type="date" value={form.validTo || ''} onChange={(e) => { setForm({ ...form, validTo: e.target.value }); setError('') }} />
            </Field>
          </div>
          <Field label="Autoridad competente">
            <Input value={form.authority || ''} onChange={(e) => setForm({ ...form, authority: e.target.value })} placeholder="Comunidad de Madrid" />
          </Field>
          <Field label="Notas">
            <textarea value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input min-h-[70px] text-[12px]" placeholder="Observaciones del expediente…" />
          </Field>
          <p className="text-[10.5px] text-ink-400">El estado se calcula automáticamente según la fecha de vencimiento.</p>
          {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
        </div>
      </Modal>
    </div>
  )
}
