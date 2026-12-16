import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  Check,
  ChevronRight,
  CircleAlert,
  Download,
  FileText,
  Pencil,
  ShieldCheck,
  ShieldX,
  Wallet,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  cn,
  downloadCSV,
  formatDate,
  money,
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

const INSURANCE_STATUS = {
  active: { label: 'Vigente', tone: 'green' },
  expiring: { label: 'Por vencer', tone: 'amber' },
  expired: { label: 'Caducado', tone: 'red' },
}

export default function AdminInsurance() {
  const { insurances, vehicles, drivers, updateInsurance, updateVehicle, toast } = useApp()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})
  const [error, setError] = useState('')

  const vehicleOf = (insurance) => vehicles.find((v) => v.id === insurance.vehicleId)
  const driverOf = (insurance) => {
    const vehicle = vehicleOf(insurance)
    return drivers.find((d) => d.id === vehicle?.driverId)
  }

  const sorted = useMemo(
    () => [...insurances].sort((a, b) => new Date(a.validTo) - new Date(b.validTo)),
    [insurances],
  )

  const filtered = useMemo(
    () =>
      sorted.filter((i) => {
        if (tab !== 'all' && i.status !== tab) return false
        if (query) {
          const q = query.toLowerCase()
          const vehicle = vehicleOf(i)
          return `${i.id} ${i.provider} ${i.policyNumber} ${vehicle?.plate || ''} ${vehicle?.make || ''} ${vehicle?.model || ''}`
            .toLowerCase()
            .includes(q)
        }
        return true
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sorted, tab, query, vehicles],
  )

  const current = selected ? insurances.find((i) => i.id === selected) : null
  const currentVehicle = current ? vehicleOf(current) : null
  const currentDriver = current ? driverOf(current) : null

  const active = insurances.filter((i) => i.status === 'active')
  const expiring = insurances.filter((i) => i.status === 'expiring')
  const expired = insurances.filter((i) => i.status === 'expired')
  const annualPremium = insurances.reduce((s, i) => s + (i.premium || 0), 0)

  const openEdit = (insurance) => {
    setEditing(insurance)
    setForm({
      provider: insurance.provider,
      policyNumber: insurance.policyNumber,
      validTo: toISODateInput(insurance.validTo),
      coverage: insurance.coverage,
      premium: insurance.premium,
      notes: insurance.notes || '',
    })
    setError('')
  }

  const save = () => {
    if (!form.provider?.trim() || !form.policyNumber?.trim() || !form.validTo) {
      setError('Aseguradora, póliza y vencimiento son obligatorios.')
      return
    }
    const validTo = new Date(`${form.validTo}T12:00:00`).toISOString()
    const status = new Date(validTo) < new Date()
      ? 'expired'
      : new Date(validTo) < new Date(Date.now() + 45 * 86400000)
        ? 'expiring'
        : 'active'
    const patch = {
      provider: form.provider.trim(),
      policyNumber: form.policyNumber.trim(),
      validTo,
      coverage: form.coverage,
      premium: Number(String(form.premium).replace(',', '.')) || 0,
      notes: form.notes,
      status,
    }
    updateInsurance(editing.id, patch)
    const vehicle = vehicles.find((v) => v.id === editing.vehicleId)
    if (vehicle) {
      updateVehicle(vehicle.id, {
        insuranceProvider: patch.provider,
        insurancePolicy: patch.policyNumber,
        insuranceExpiry: validTo,
      })
    }
    toast('Póliza actualizada. La ficha del vehículo también se ha sincronizado.', 'success', 'Seguros')
    setEditing(null)
  }

  const exportCsv = () => {
    downloadCSV('movego-seguros.csv', [
      ['MOVEGO · Seguros de flota (DEMO)'],
      ['Documento sin validez legal.'],
      [],
      ['ID', 'Vehículo', 'Matrícula', 'Conductor', 'Aseguradora', 'Póliza', 'Desde', 'Hasta', 'Cobertura', 'Prima', 'Estado'],
      ...filtered.map((i) => {
        const vehicle = vehicleOf(i)
        return [
          i.id,
          vehicle ? `${vehicle.make} ${vehicle.model}` : i.vehicleId,
          vehicle?.plate || '',
          driverOf(i)?.name || '',
          i.provider,
          i.policyNumber,
          formatDate(i.validFrom),
          formatDate(i.validTo),
          i.coverage,
          i.premium,
          INSURANCE_STATUS[i.status]?.label || i.status,
        ]
      }),
      [],
      ['Datos ficticios de demostración.'],
    ])
    toast('Pólizas exportadas.', 'success')
  }

  const columns = [
    {
      key: 'id',
      label: 'Póliza',
      sortable: true,
      render: (i) => (
        <div>
          <p className="font-bold text-ink-900">{i.id}</p>
          <p className="text-[10px] text-ink-400">{i.policyNumber}</p>
        </div>
      ),
    },
    {
      key: 'vehicleId',
      label: 'Vehículo',
      render: (i) => {
        const vehicle = vehicleOf(i)
        return (
          <div>
            <p className="text-[11.5px] font-semibold text-ink-700">{vehicle ? `${vehicle.make} ${vehicle.model}` : i.vehicleId}</p>
            <p className="font-mono text-[10px] text-ink-400">{vehicle?.plate || '—'}</p>
          </div>
        )
      },
    },
    { key: 'provider', label: 'Aseguradora', sortable: true, render: (i) => <span className="text-[11.5px] text-ink-600">{i.provider}</span> },
    { key: 'coverage', label: 'Cobertura', render: (i) => <span className="text-[10.5px] text-ink-500">{i.coverage}</span> },
    { key: 'premium', label: 'Prima', sortable: true, render: (i) => <span className="font-bold text-ink-900">{money(i.premium)}</span> },
    {
      key: 'validTo',
      label: 'Vence',
      sortable: true,
      render: (i) => (
        <span className={cn('text-[11px]', i.status === 'expired' ? 'font-semibold text-red-600' : i.status === 'expiring' ? 'font-semibold text-amber-600' : 'text-ink-500')}>
          {formatDate(i.validTo)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Estado',
      sortable: true,
      render: (i) => <Badge tone={INSURANCE_STATUS[i.status]?.tone} dot>{INSURANCE_STATUS[i.status]?.label || i.status}</Badge>,
    },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Seguros"
        subtitle="Control de pólizas de la flota, vencimientos y coberturas simuladas."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Badge tone={expiring.length || expired.length ? 'amber' : 'green'} dot>{expiring.length + expired.length} requieren atención</Badge>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Pólizas vigentes" value={active.length} icon={ShieldCheck} tone="green" sub={`${insurances.length} en cartera`} />
        <StatCard label="Por vencer" value={expiring.length} icon={CalendarClock} tone="amber" sub="Próximos 45 días" />
        <StatCard label="Caducadas" value={expired.length} icon={ShieldX} tone="red" sub="Vehículos inmovilizados" />
        <StatCard label="Prima anual" value={money(annualPremium)} icon={Wallet} tone="brand" sub="Importe simulado" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'all', label: 'Todas', count: insurances.length },
              { id: 'active', label: 'Vigentes', count: active.length },
              { id: 'expiring', label: 'Por vencer', count: expiring.length },
              { id: 'expired', label: 'Caducadas', count: expired.length },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Póliza, aseguradora, matrícula…" className="sm:w-64" />
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={8}
          initialSort={{ key: 'validTo', dir: 'asc' }}
          onRowClick={(i) => setSelected(i.id)}
          empty={<EmptyState icon={ShieldCheck} title="Sin pólizas" description="Ajusta los filtros para ver otros seguros." />}
        />
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current ? `Póliza ${current.id}` : ''}
        subtitle={current ? `${current.provider} · ${current.policyNumber}` : ''}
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
            <div className={cn('rounded-2xl p-5 text-white', current.status === 'expired' ? 'bg-gradient-to-br from-red-600 to-rose-800' : current.status === 'expiring' ? 'bg-gradient-to-br from-amber-500 to-orange-700' : 'bg-gradient-to-br from-emerald-700 to-teal-900')}>
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/50">{current.coverage}</p>
              <p className="mt-1 text-[26px] font-extrabold tracking-tight">{current.provider}</p>
              <p className="text-[11px] text-white/70">Prima anual · {money(current.premium)}</p>
              <div className="mt-2 flex items-center gap-2">
                <Badge tone={INSURANCE_STATUS[current.status]?.tone}>{INSURANCE_STATUS[current.status]?.label}</Badge>
                <span className="text-[10px] text-white/60">Vence {formatDate(current.validTo)}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-ink-200 p-3">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-ink-100 text-ink-600"><FileText className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-bold text-ink-900">{currentVehicle ? `${currentVehicle.make} ${currentVehicle.model}` : current.vehicleId}</p>
                <p className="font-mono text-[10px] text-ink-400">{currentVehicle?.plate || '—'} · {currentDriver?.name || 'Sin conductor'}</p>
              </div>
              <Badge tone="slate">{current.fileName}</Badge>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                ['Nº de póliza', current.policyNumber],
                ['Aseguradora', current.provider],
                ['Vigente desde', formatDate(current.validFrom)],
                ['Vigente hasta', formatDate(current.validTo)],
                ['Cobertura', current.coverage],
                ['Prima anual', money(current.premium)],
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

            {current.status === 'expired' && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-[10.5px] leading-relaxed text-red-700">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                El vehículo no debería operar sin seguro vigente. En la demo puedes renovar la póliza desde esta ficha.
              </div>
            )}

            <div className="flex items-start gap-2 rounded-xl border border-ink-200 p-3 text-[10px] leading-relaxed text-ink-400">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Póliza simulada. No se valida con ninguna aseguradora real.
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Renovar / editar póliza"
        description={editing ? `${editing.id} · los cambios se guardan en la demo.` : ''}
        footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancelar</Button><Button icon={Check} onClick={save}>Guardar póliza</Button></>}
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Aseguradora" required>
              <Input value={form.provider || ''} onChange={(e) => { setForm({ ...form, provider: e.target.value }); setError('') }} placeholder="Mutua Madrileña" />
            </Field>
            <Field label="Número de póliza" required>
              <Input value={form.policyNumber || ''} onChange={(e) => { setForm({ ...form, policyNumber: e.target.value }); setError('') }} placeholder="MM-000000" />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Vencimiento" required>
              <Input type="date" value={form.validTo || ''} onChange={(e) => { setForm({ ...form, validTo: e.target.value }); setError('') }} />
            </Field>
            <Field label="Prima anual (€)">
              <Input value={form.premium ?? ''} onChange={(e) => setForm({ ...form, premium: e.target.value })} inputMode="decimal" />
            </Field>
          </div>
          <Field label="Cobertura">
            <Select value={form.coverage || ''} onChange={(e) => setForm({ ...form, coverage: e.target.value })}>
              <option>Responsabilidad civil ampliada</option>
              <option>Todo riesgo con franquicia</option>
              <option>Todo riesgo sin franquicia</option>
              <option>Cobertura básica</option>
            </Select>
          </Field>
          <Field label="Notas">
            <textarea value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input min-h-[70px] text-[12px]" placeholder="Observaciones de la póliza…" />
          </Field>
          <p className="text-[10.5px] text-ink-400">El estado se calcula automáticamente según la fecha de vencimiento.</p>
          {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
        </div>
      </Modal>
    </div>
  )
}
