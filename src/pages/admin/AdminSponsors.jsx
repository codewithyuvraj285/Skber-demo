import { useMemo, useState } from 'react'
import {
  BadgeCheck,
  Banknote,
  Building2,
  Check,
  ChevronRight,
  Download,
  Eye,
  Handshake,
  Mail,
  MousePointerClick,
  Pencil,
  Phone,
  Plus,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  compactNumber,
  downloadCSV,
  formatDate,
  formatDateTime,
  money,
  number,
  toISODateInput,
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
  Tabs,
} from '../../components/ui'

const EMPTY = {
  company: '',
  contact: '',
  email: '',
  phone: '',
  tier: 'Bronce',
  status: 'pending',
  monthlyFee: '',
  startDate: toISODateInput(new Date().toISOString()),
  endDate: '',
  notes: '',
}

const TIER_TONE = { Oro: 'amber', Plata: 'slate', Bronce: 'red' }
const STATUS_TONE = { active: 'green', pending: 'amber', paused: 'slate', ended: 'red' }

export default function AdminSponsors() {
  const { sponsors, addSponsor, updateSponsor, deleteSponsor, recordSponsorPayment, toast } = useApp()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [payTarget, setPayTarget] = useState(null)
  const [payAmount, setPayAmount] = useState('')

  const filtered = useMemo(
    () =>
      sponsors.filter((s) => {
        if (tab !== 'all' && s.status !== tab) return false
        if (query) {
          const q = query.toLowerCase()
          return `${s.company} ${s.contact} ${s.email} ${s.tier}`.toLowerCase().includes(q)
        }
        return true
      }),
    [sponsors, tab, query],
  )

  const current = selected ? sponsors.find((s) => s.id === selected) : null
  const active = sponsors.filter((s) => s.status === 'active')
  const monthly = sponsors.reduce((sum, s) => sum + (s.monthlyFee || 0), 0)
  const totalPaid = sponsors.reduce((sum, s) => sum + (s.totalPaid || 0), 0)
  const impressions = sponsors.reduce((sum, s) => sum + (s.impressions || 0), 0)

  const openAdd = () => {
    setEditing(null)
    setForm(EMPTY)
    setError('')
    setFormOpen(true)
  }

  const openEdit = (s) => {
    setEditing(s)
    setForm({
      company: s.company,
      contact: s.contact,
      email: s.email,
      phone: s.phone,
      tier: s.tier,
      status: s.status,
      monthlyFee: s.monthlyFee,
      startDate: toISODateInput(s.startDate),
      endDate: toISODateInput(s.endDate),
      notes: s.notes || '',
    })
    setError('')
    setFormOpen(true)
  }

  const save = () => {
    if (!form.company.trim() || !form.contact.trim() || !form.email.trim()) {
      setError('Empresa, contacto y correo son obligatorios.')
      return
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setError('El correo electrónico no es válido.')
      return
    }
    const patch = {
      ...form,
      monthlyFee: Number(form.monthlyFee) || 0,
      startDate: form.startDate ? new Date(`${form.startDate}T12:00:00`).toISOString() : new Date().toISOString(),
      endDate: form.endDate ? new Date(`${form.endDate}T12:00:00`).toISOString() : new Date(Date.now() + 365 * 86400000).toISOString(),
    }
    if (editing) {
      updateSponsor(editing.id, patch)
      toast('Patrocinador actualizado.', 'success')
    } else {
      addSponsor(patch)
      toast('Patrocinador añadido a la demo.', 'success', 'Nuevo patrocinador')
    }
    setFormOpen(false)
  }

  const registerPayment = () => {
    const amount = Number(String(payAmount).replace(',', '.'))
    if (!amount || amount <= 0) {
      toast('Introduce un importe válido.', 'warning')
      return
    }
    recordSponsorPayment(payTarget.id, amount)
    setPayTarget(null)
    setPayAmount('')
  }

  const exportCsv = () => {
    downloadCSV('movego-patrocinadores.csv', [
      ['MOVEGO · Patrocinadores (DEMO)'],
      [],
      ['ID', 'Empresa', 'Contacto', 'Email', 'Nivel', 'Estado', 'Cuota mensual', 'Total pagado', 'Impresiones', 'Clics', 'Conversiones'],
      ...filtered.map((s) => [
        s.id,
        s.company,
        s.contact,
        s.email,
        s.tier,
        s.status,
        s.monthlyFee,
        s.totalPaid,
        s.impressions,
        s.clicks,
        s.conversions,
      ]),
      [],
      ['Datos ficticios sin validez contractual.'],
    ])
    toast('Patrocinadores exportados.', 'success')
  }

  const columns = [
    {
      key: 'company',
      label: 'Patrocinador',
      sortable: true,
      render: (s) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={s.company} size={32} square />
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink-900">{s.company}</p>
            <p className="text-[10px] text-ink-400">{s.contact} · {s.id}</p>
          </div>
        </div>
      ),
    },
    { key: 'tier', label: 'Nivel', sortable: true, render: (s) => <Badge tone={TIER_TONE[s.tier] || 'slate'}>{s.tier}</Badge> },
    { key: 'monthlyFee', label: 'Cuota', sortable: true, render: (s) => <span className="font-bold text-ink-900">{money(s.monthlyFee)}<span className="text-[9px] font-normal text-ink-400">/mes</span></span> },
    { key: 'totalPaid', label: 'Pagado', sortable: true, render: (s) => <span className="text-[11.5px] text-ink-600">{money(s.totalPaid)}</span> },
    {
      key: 'impressions',
      label: 'Rendimiento',
      sortable: true,
      render: (s) => (
        <div className="text-[10.5px] text-ink-500">
          <p className="font-semibold text-ink-700">{compactNumber(s.impressions)} impresiones</p>
          <p>{compactNumber(s.clicks)} clics · {s.conversions} conv.</p>
        </div>
      ),
    },
    { key: 'endDate', label: 'Vigencia', sortable: true, render: (s) => <span className="text-[10.5px] text-ink-500">hasta {formatDate(s.endDate)}</span> },
    { key: 'status', label: 'Estado', sortable: true, render: (s) => <Badge tone={STATUS_TONE[s.status] || 'slate'} dot>{s.status === 'active' ? 'Activo' : s.status === 'pending' ? 'Pendiente' : s.status === 'paused' ? 'Pausado' : 'Finalizado'}</Badge> },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Patrocinadores"
        subtitle="Acuerdos comerciales, cuotas, pagos y rendimiento de campañas de la demo."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Button icon={Plus} onClick={openAdd}>Añadir patrocinador</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Acuerdos activos" value={active.length} icon={Handshake} tone="green" sub={`${sponsors.length} en total`} />
        <StatCard label="Ingreso mensual" value={money(monthly)} icon={Banknote} tone="brand" sub="Cuotas simuladas" />
        <StatCard label="Facturado histórico" value={money(totalPaid)} icon={TrendingUp} tone="teal" sub="Pagos registrados" />
        <StatCard label="Impresiones" value={compactNumber(impressions)} icon={Eye} tone="violet" sub="Campañas demo" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'all', label: 'Todos', count: sponsors.length },
              { id: 'active', label: 'Activos', count: active.length },
              { id: 'pending', label: 'Pendientes', count: sponsors.filter((s) => s.status === 'pending').length },
              { id: 'paused', label: 'Pausados', count: sponsors.filter((s) => s.status === 'paused').length },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Empresa, contacto, email…" className="sm:w-64" />
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={7}
          initialSort={{ key: 'company', dir: 'asc' }}
          onRowClick={(s) => setSelected(s.id)}
          empty={<EmptyState icon={Handshake} title="Sin patrocinadores" description="Ajusta los filtros o añade un acuerdo a la demo." action={<Button size="sm" onClick={openAdd}>Añadir patrocinador</Button>} />}
        />
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current?.company}
        subtitle={current ? `${current.id} · ${current.tier} · desde ${formatDate(current.startDate)}` : ''}
        width="max-w-2xl"
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" icon={Pencil} onClick={() => { openEdit(current); setSelected(null) }}>Editar</Button>
              <Button size="sm" icon={Banknote} onClick={() => { setPayTarget(current); setPayAmount(String(current.monthlyFee || '')) }}>Registrar pago</Button>
              <Button variant="danger" size="sm" icon={Trash2} onClick={() => { setDeleteTarget(current); setSelected(null) }}>Eliminar</Button>
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-navy-950 to-emerald-900 p-5 text-white">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">Cuota mensual</p>
                  <p className="mt-1 text-[30px] font-extrabold tracking-tight">{money(current.monthlyFee)}</p>
                  <p className="text-[11px] text-white/60">Total pagado: {money(current.totalPaid)}</p>
                </div>
                <Badge tone="amber">{current.tier}</Badge>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                ['Impresiones', compactNumber(current.impressions), Eye],
                ['Clics', compactNumber(current.clicks), MousePointerClick],
                ['Conversiones', number(current.conversions), Target],
              ].map(([k, v, Icon]) => (
                <div key={k} className="rounded-xl bg-ink-50 p-3 text-center">
                  <Icon className="mx-auto h-4 w-4 text-ink-400" />
                  <p className="mt-1 text-[15px] font-extrabold text-ink-950">{v}</p>
                  <p className="text-[9px] text-ink-400">{k}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-[11.5px]">
              <p className="flex items-center gap-2 text-ink-600"><Building2 className="h-3.5 w-3.5 text-ink-400" /> {current.company}</p>
              <p className="flex items-center gap-2 text-ink-600"><Mail className="h-3.5 w-3.5 text-ink-400" /> {current.email}</p>
              <p className="flex items-center gap-2 text-ink-600"><Phone className="h-3.5 w-3.5 text-ink-400" /> {current.phone}</p>
              <p className="flex items-center gap-2 text-ink-600"><BadgeCheck className="h-3.5 w-3.5 text-ink-400" /> {current.contact}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10.5px]">
              <div className="rounded-xl border border-ink-100 p-2.5"><p className="text-ink-400">Inicio</p><p className="mt-0.5 font-semibold text-ink-800">{formatDate(current.startDate)}</p></div>
              <div className="rounded-xl border border-ink-100 p-2.5"><p className="text-ink-400">Fin</p><p className="mt-0.5 font-semibold text-ink-800">{formatDate(current.endDate)}</p></div>
            </div>

            {current.notes && <p className="rounded-xl bg-amber-50 p-3 text-[10.5px] leading-relaxed text-amber-800">{current.notes}</p>}

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Pagos registrados</p>
              {current.payments?.length ? (
                <div className="mt-1.5 divide-y divide-ink-50 rounded-xl border border-ink-100">
                  {current.payments.map((p) => (
                    <div key={p.id} className="flex items-center gap-2.5 px-3 py-2.5 text-[10.5px]">
                      <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600"><Banknote className="h-3.5 w-3.5" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-ink-700">{p.concept}</p>
                        <p className="text-[9px] text-ink-400">{p.id} · {formatDateTime(p.date)}</p>
                      </div>
                      <span className="font-bold text-ink-900">{money(p.amount)}</span>
                      <Badge tone={p.status === 'paid' ? 'green' : 'amber'}>{p.status === 'paid' ? 'Pagado' : 'Pendiente'}</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-[11px] text-ink-400">Sin pagos registrados.</p>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar patrocinador' : 'Añadir patrocinador'}
        description="Los acuerdos y pagos son ficticios y se guardan en LocalStorage."
        size="lg"
        footer={<><Button variant="secondary" onClick={() => setFormOpen(false)}>Cancelar</Button><Button icon={Check} onClick={save}>{editing ? 'Guardar cambios' : 'Crear acuerdo'}</Button></>}
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Field label="Empresa" required>
            <Input value={form.company} onChange={(e) => { setForm({ ...form, company: e.target.value }); setError('') }} placeholder="Ej. Iberia Energía" />
          </Field>
          <Field label="Persona de contacto" required>
            <Input value={form.contact} onChange={(e) => { setForm({ ...form, contact: e.target.value }); setError('') }} placeholder="Nombre y apellidos" />
          </Field>
          <Field label="Correo electrónico" required>
            <Input value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setError('') }} placeholder="contacto@empresa.demo" />
          </Field>
          <Field label="Teléfono">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+34 900 000 000" />
          </Field>
          <Field label="Nivel">
            <Select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
              {['Oro', 'Plata', 'Bronce'].map((t) => <option key={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="Estado">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="active">Activo</option>
              <option value="pending">Pendiente</option>
              <option value="paused">Pausado</option>
              <option value="ended">Finalizado</option>
            </Select>
          </Field>
          <Field label="Cuota mensual (€)">
            <Input value={form.monthlyFee} onChange={(e) => setForm({ ...form, monthlyFee: e.target.value })} placeholder="0,00" inputMode="decimal" />
          </Field>
          <Field label="Fin del acuerdo">
            <Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </Field>
          <Field label="Inicio del acuerdo">
            <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </Field>
          <Field label="Notas" className="sm:col-span-2">
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input min-h-[70px] text-[12px]" placeholder="Alcance de la campaña, observaciones…" />
          </Field>
          {error && <p className="text-[11px] font-medium text-red-600 sm:col-span-2">{error}</p>}
        </div>
      </Modal>

      <Modal
        open={!!payTarget}
        onClose={() => { setPayTarget(null); setPayAmount('') }}
        title="Registrar pago de patrocinio"
        description={payTarget ? `${payTarget.company} · cuota ${money(payTarget.monthlyFee)}` : ''}
        footer={<><Button variant="secondary" onClick={() => { setPayTarget(null); setPayAmount('') }}>Cancelar</Button><Button icon={Banknote} onClick={registerPayment}>Registrar pago</Button></>}
      >
        <Field label="Importe recibido" required hint="Se añadirá al histórico del patrocinador.">
          <Input value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder="0,00" inputMode="decimal" />
        </Field>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteSponsor(deleteTarget.id)
          toast('Patrocinador eliminado de la demo.', 'warning')
          setDeleteTarget(null)
        }}
        title="¿Eliminar patrocinador?"
        description="Se eliminará el acuerdo y su historial de pagos de la demo."
        confirmLabel="Eliminar"
      >
        {deleteTarget && (
          <div className="rounded-xl bg-ink-50 p-3 text-[11.5px] text-ink-600">
            <p className="font-semibold text-ink-800">{deleteTarget.company}</p>
            <p>{deleteTarget.contact} · {deleteTarget.email}</p>
            <p className="mt-1 text-[10.5px] text-ink-400">{money(deleteTarget.totalPaid)} facturados históricamente</p>
          </div>
        )}
      </ConfirmModal>
    </div>
  )
}
