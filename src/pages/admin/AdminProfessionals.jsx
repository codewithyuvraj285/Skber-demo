import { useMemo, useState } from 'react'
import {
  BriefcaseBusiness,
  Check,
  ChevronRight,
  Download,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  SearchX,
  Star,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  cn,
  downloadCSV,
  formatDate,
  money,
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

const CATEGORIES = ['Diseño', 'Desarrollo', 'Marketing', 'Vídeo', 'Contenido', 'Fotografía', 'Redacción', 'Traducción']
const AVAILABILITY = ['Disponible', 'Parcial', 'Ocupado']
const AVAILABILITY_TONE = { Disponible: 'green', Parcial: 'amber', Ocupado: 'red' }

const EMPTY = {
  name: '',
  category: 'Diseño',
  role: '',
  email: '',
  phone: '',
  city: 'Madrid',
  experience: 3,
  rate: 45,
  availability: 'Disponible',
  portfolio: '',
  skills: '',
  notes: '',
}

export default function AdminProfessionals() {
  const { professionals, addProfessional, updateProfessional, deleteProfessional, toast } = useApp()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const filtered = useMemo(
    () =>
      professionals.filter((p) => {
        if (tab !== 'all' && p.category !== tab) return false
        if (query) {
          const q = query.toLowerCase()
          return `${p.name} ${p.role} ${p.category} ${p.email} ${p.city} ${(p.skills || []).join(' ')}`
            .toLowerCase()
            .includes(q)
        }
        return true
      }),
    [professionals, tab, query],
  )

  const current = selected ? professionals.find((p) => p.id === selected) : null
  const available = professionals.filter((p) => p.availability === 'Disponible')
  const categories = [...new Set(professionals.map((p) => p.category))]
  const avgRate = professionals.length
    ? professionals.reduce((s, p) => s + (p.rate || 0), 0) / professionals.length
    : 0

  const openAdd = () => {
    setEditing(null)
    setForm(EMPTY)
    setError('')
    setFormOpen(true)
  }

  const openEdit = (p) => {
    setEditing(p)
    setForm({
      name: p.name,
      category: p.category,
      role: p.role,
      email: p.email,
      phone: p.phone,
      city: p.city,
      experience: p.experience,
      rate: p.rate,
      availability: p.availability,
      portfolio: p.portfolio || '',
      skills: (p.skills || []).join(', '),
      notes: p.notes || '',
    })
    setError('')
    setFormOpen(true)
  }

  const save = () => {
    if (!form.name.trim() || !form.role.trim() || !form.email.trim()) {
      setError('Nombre, especialidad y correo son obligatorios.')
      return
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setError('El correo electrónico no es válido.')
      return
    }
    const patch = {
      ...form,
      experience: Number(form.experience) || 0,
      rate: Number(form.rate) || 0,
    }
    if (editing) {
      updateProfessional(editing.id, patch)
      toast('Perfil profesional actualizado.', 'success')
    } else {
      addProfessional(patch)
      toast('Profesional añadido al directorio.', 'success', 'Directorio')
    }
    setFormOpen(false)
  }

  const remove = () => {
    deleteProfessional(deleteTarget.id)
    toast('Perfil eliminado del directorio.', 'warning')
    setDeleteTarget(null)
  }

  const exportCsv = () => {
    downloadCSV('movego-directorio-profesional.csv', [
      ['MOVEGO · Directorio profesional (DEMO)'],
      [],
      ['ID', 'Nombre', 'Categoría', 'Especialidad', 'Email', 'Teléfono', 'Ciudad', 'Experiencia', 'Tarifa/h', 'Disponibilidad', 'Portfolio', 'Skills'],
      ...filtered.map((p) => [
        p.id,
        p.name,
        p.category,
        p.role,
        p.email,
        p.phone,
        p.city,
        `${p.experience} años`,
        p.rate,
        p.availability,
        p.portfolio,
        (p.skills || []).join(' | '),
      ]),
      [],
      ['Contactos ficticios de demostración.'],
    ])
    toast('Directorio exportado.', 'success')
  }

  const columns = [
    {
      key: 'name',
      label: 'Profesional',
      sortable: true,
      render: (p) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={p.name} size={32} square />
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink-900">{p.name}</p>
            <p className="text-[10px] text-ink-400">{p.id} · {p.city}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Especialidad',
      sortable: true,
      render: (p) => (
        <div>
          <p className="text-[11.5px] font-semibold text-ink-700">{p.role}</p>
          <p className="text-[10px] text-ink-400">{p.category}</p>
        </div>
      ),
    },
    { key: 'experience', label: 'Experiencia', sortable: true, render: (p) => <span className="text-[11px] text-ink-500">{p.experience} años</span> },
    { key: 'rate', label: 'Tarifa', sortable: true, render: (p) => <span className="font-bold text-ink-900">{money(p.rate)}<span className="text-[9px] font-normal text-ink-400">/h</span></span> },
    {
      key: 'skills',
      label: 'Skills',
      render: (p) => (
        <div className="flex max-w-[210px] flex-wrap gap-1">
          {(p.skills || []).slice(0, 3).map((s) => <span key={s} className="rounded bg-ink-100 px-1.5 py-0.5 text-[9px] font-medium text-ink-600">{s}</span>)}
          {(p.skills || []).length > 3 && <span className="text-[9px] text-ink-400">+{p.skills.length - 3}</span>}
        </div>
      ),
    },
    {
      key: 'availability',
      label: 'Disponibilidad',
      sortable: true,
      render: (p) => <Badge tone={AVAILABILITY_TONE[p.availability]} dot>{p.availability}</Badge>,
    },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Directorio profesional"
        subtitle="Talento externo de la red MOVEGO: diseño, desarrollo, marketing, vídeo y contenido."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Button icon={Plus} onClick={openAdd}>Añadir profesional</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Profesionales" value={professionals.length} icon={BriefcaseBusiness} tone="brand" sub={`${categories.length} disciplinas`} />
        <StatCard label="Disponibles" value={available.length} icon={Users} tone="green" sub="Para nuevos encargos" />
        <StatCard label="Tarifa media" value={`${money(avgRate)}/h`} icon={Wallet} tone="violet" sub="Tarifas simuladas" />
        <StatCard label="Ciudades" value={new Set(professionals.map((p) => p.city)).size} icon={MapPin} tone="amber" sub="Red nacional" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'all', label: 'Todos', count: professionals.length },
              ...categories.slice(0, 4).map((c) => ({ id: c, label: c, count: professionals.filter((p) => p.category === c).length })),
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Nombre, skill, ciudad…" className="sm:w-64" />
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={8}
          initialSort={{ key: 'name', dir: 'asc' }}
          onRowClick={(p) => setSelected(p.id)}
          empty={<EmptyState icon={BriefcaseBusiness} title="Sin profesionales" description="Ajusta los filtros o añade un perfil al directorio." action={<Button size="sm" onClick={openAdd}>Añadir profesional</Button>} />}
        />
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current?.name}
        subtitle={current ? `${current.role} · ${current.city}` : ''}
        width="max-w-2xl"
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" icon={Pencil} onClick={() => { openEdit(current); setSelected(null) }}>Editar</Button>
              <Button variant="danger" size="sm" icon={Trash2} onClick={() => { setDeleteTarget(current); setSelected(null) }}>Eliminar</Button>
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-navy-950 to-emerald-900 p-5 text-white">
              <div className="flex items-start gap-3">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-[18px] font-extrabold">
                  {current.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[16px] font-extrabold">{current.name}</p>
                  <p className="text-[11px] text-white/70">{current.role}</p>
                  <Badge tone={AVAILABILITY_TONE[current.availability]}>{current.availability}</Badge>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div><p className="text-[9px] uppercase tracking-wider text-white/40">Tarifa</p><p className="text-[14px] font-bold">{money(current.rate)}/h</p></div>
                <div><p className="text-[9px] uppercase tracking-wider text-white/40">Experiencia</p><p className="text-[14px] font-bold">{current.experience} años</p></div>
                <div><p className="text-[9px] uppercase tracking-wider text-white/40">Alta</p><p className="text-[14px] font-bold">{formatDate(current.addedAt)}</p></div>
              </div>
            </div>

            <div className="space-y-2 text-[11.5px]">
              <p className="flex items-center gap-2 text-ink-600"><Mail className="h-3.5 w-3.5 text-ink-400" /> {current.email}</p>
              <p className="flex items-center gap-2 text-ink-600"><Phone className="h-3.5 w-3.5 text-ink-400" /> {current.phone}</p>
              <p className="flex items-center gap-2 text-ink-600"><MapPin className="h-3.5 w-3.5 text-ink-400" /> {current.city}, España</p>
              {current.portfolio && (
                <a href={current.portfolio} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-semibold text-brand-600 hover:underline">
                  <ExternalLink className="h-3.5 w-3.5" /> {current.portfolio}
                </a>
              )}
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Especialidades</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(current.skills || []).map((s) => <Badge key={s} tone="slate">{s}</Badge>)}
              </div>
            </div>

            {current.notes && (
              <div className="rounded-xl bg-ink-50 p-3 text-[10.5px] leading-relaxed text-ink-600">
                <Star className="mr-1 inline h-3 w-3 text-amber-400" /> {current.notes}
              </div>
            )}

            <div className="rounded-xl border border-ink-200 p-3 text-[10px] leading-relaxed text-ink-400">
              Perfil de demostración. El enlace de portfolio es ficticio y no se ha verificado.
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar profesional' : 'Añadir profesional'}
        description="Los perfiles se guardan solo en este navegador."
        size="lg"
        footer={<><Button variant="secondary" onClick={() => setFormOpen(false)}>Cancelar</Button><Button icon={Check} onClick={save}>{editing ? 'Guardar cambios' : 'Crear perfil'}</Button></>}
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Field label="Nombre completo" required>
            <Input value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setError('') }} placeholder="Ej. Marta Ibáñez" />
          </Field>
          <Field label="Categoría">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Especialidad" required className="sm:col-span-2">
            <Input value={form.role} onChange={(e) => { setForm({ ...form, role: e.target.value }); setError('') }} placeholder="Ej. Diseñadora de producto UI/UX" />
          </Field>
          <Field label="Correo electrónico" required>
            <Input value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setError('') }} placeholder="nombre@estudio.demo" />
          </Field>
          <Field label="Teléfono">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+34 600 000 000" />
          </Field>
          <Field label="Ciudad">
            <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Madrid" />
          </Field>
          <Field label="Años de experiencia">
            <Input type="number" min="0" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} />
          </Field>
          <Field label="Tarifa por hora (€)">
            <Input type="number" min="0" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} />
          </Field>
          <Field label="Disponibilidad">
            <Select value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
              {AVAILABILITY.map((a) => <option key={a}>{a}</option>)}
            </Select>
          </Field>
          <Field label="Portfolio (URL)" className="sm:col-span-2">
            <Input value={form.portfolio} onChange={(e) => setForm({ ...form, portfolio: e.target.value })} placeholder="https://portfolio.demo" />
          </Field>
          <Field label="Skills" hint="Separa las habilidades con comas." className="sm:col-span-2">
            <Input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="Figma, Design systems, UX research" />
          </Field>
          <Field label="Notas internas" className="sm:col-span-2">
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input min-h-[70px] text-[12px]" placeholder="Colaboraciones, valoración, disponibilidad real…" />
          </Field>
          {error && <p className="text-[11px] font-medium text-red-600 sm:col-span-2">{error}</p>}
        </div>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={remove}
        title="¿Eliminar profesional?"
        description="Se eliminará el perfil del directorio de la demo."
        confirmLabel="Eliminar perfil"
      >
        {deleteTarget && (
          <div className="rounded-xl bg-ink-50 p-3 text-[11.5px] text-ink-600">
            <p className="font-semibold text-ink-800">{deleteTarget.name}</p>
            <p>{deleteTarget.role} · {deleteTarget.city}</p>
            <p className="mt-1 flex items-center gap-1 text-[10.5px] text-red-600"><SearchX className="h-3 w-3" /> Esta acción no se puede deshacer.</p>
          </div>
        )}
      </ConfirmModal>
    </div>
  )
}
