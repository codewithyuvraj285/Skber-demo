import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  CreditCard,
  Globe2,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { formatDate, money, verificationStatus } from '../../lib/utils'
import {
  Avatar,
  Badge,
  Button,
  ConfirmModal,
  Field,
  InfoBanner,
  Input,
  PageHeader,
  Select,
  StatusBadge,
  Tabs,
  Toggle,
} from '../../components/ui'

export default function CustomerProfile() {
  const {
    session,
    customers,
    bookings,
    settings,
    updateCustomer,
    updateSettings,
    logout,
    toast,
    verificationRequests,
  } = useApp()
  const navigate = useNavigate()
  const customer = customers.find((c) => c.id === session.customerId) || customers[0]
  const [tab, setTab] = useState('profile')
  const [editing, setEditing] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [form, setForm] = useState({
    name: customer?.name || '',
    email: customer?.email || '',
    phone: customer?.phone || '',
    city: customer?.city || 'Madrid',
    address: customer?.address || '',
    birthDate: customer?.birthDate || '',
    notes: customer?.notes || '',
  })
  const [error, setError] = useState('')

  const completed = bookings.filter((b) => b.customerId === customer?.id && b.status === 'completed')
  const pendingVerifications = verificationRequests.filter(
    (v) => v.subjectType === 'customer' && v.subjectId === customer?.id && v.status === 'pending',
  )

  const save = () => {
    if (!form.name.trim() || !form.email.trim()) {
      setError('El nombre y el correo son obligatorios.')
      return
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setError('El correo electrónico no es válido.')
      return
    }
    updateCustomer(customer.id, { ...form })
    setEditing(false)
    setError('')
    toast('Perfil actualizado en la demo. Los cambios se reflejan en todas las interfaces.', 'success', 'Perfil guardado')
  }

  return (
    <div>
      <PageHeader
        title="Mi perfil"
        subtitle="Datos personales, verificación y preferencias de tu cuenta de demostración."
        actions={
          editing ? (
            <div className="flex gap-2">
              <Button variant="secondary" icon={X} onClick={() => setEditing(false)}>Cancelar</Button>
              <Button icon={Save} onClick={save}>Guardar cambios</Button>
            </div>
          ) : (
            <Button icon={Pencil} onClick={() => setEditing(true)}>Editar perfil</Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
        {/* Identity card */}
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="h-20 bg-gradient-to-r from-brand-600 via-blue-500 to-sky-400" />
            <div className="px-5 pb-5">
              <div className="-mt-8 flex items-end justify-between">
                <div className="rounded-full border-4 border-white">
                  <Avatar name={customer?.name} size={64} src={customer?.faceSnapshot || undefined} />
                </div>
                <StatusBadge map={verificationStatus} value={customer?.verification?.face || 'unverified'} />
              </div>
              <h2 className="mt-3 text-[17px] font-extrabold tracking-tight text-ink-950">{customer?.name}</h2>
              <p className="text-[11.5px] text-ink-400">Cliente desde {formatDate(customer?.joined)}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-ink-100 pt-3 text-center">
                <div>
                  <p className="text-[15px] font-extrabold text-ink-900">{completed.length}</p>
                  <p className="text-[9px] text-ink-400">Viajes</p>
                </div>
                <div>
                  <p className="text-[15px] font-extrabold text-ink-900">{customer?.rating?.toFixed(2).replace('.', ',') || '—'}</p>
                  <p className="text-[9px] text-ink-400">Valoración</p>
                </div>
                <div>
                  <p className="text-[15px] font-extrabold text-ink-900">{money(completed.reduce((s, b) => s + b.fare, 0))}</p>
                  <p className="text-[9px] text-ink-400">Gasto demo</p>
                </div>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Contacto</p>
            <div className="mt-3 space-y-2.5 text-[11.5px]">
              <p className="flex items-center gap-2 text-ink-600"><Mail className="h-3.5 w-3.5 text-ink-400" /> <span className="truncate">{customer?.email}</span></p>
              <p className="flex items-center gap-2 text-ink-600"><Phone className="h-3.5 w-3.5 text-ink-400" /> {customer?.phone}</p>
              <p className="flex items-center gap-2 text-ink-600"><MapPin className="h-3.5 w-3.5 text-ink-400" /> {customer?.city}, España</p>
              <p className="flex items-center gap-2 text-ink-600"><CalendarDays className="h-3.5 w-3.5 text-ink-400" /> Alta: {formatDate(customer?.joined)}</p>
            </div>
            <Button variant="secondary" size="sm" className="mt-3 w-full" icon={ShieldCheck} onClick={() => navigate('/cliente/verificacion')}>
              Gestionar verificación
            </Button>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800"><Sparkles className="h-3.5 w-3.5" /> Cuenta de demostración</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-amber-700/80">
              Este perfil no existe en ningún sistema real. Puedes editar los datos libremente; se guardan solo en este navegador.
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="card overflow-hidden">
          <div className="border-b border-ink-100 px-3 pt-2">
            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'profile', label: 'Datos personales' },
                { id: 'preferences', label: 'Preferencias' },
                { id: 'security', label: 'Cuenta y seguridad' },
              ]}
            />
          </div>

          {tab === 'profile' && (
            <div className="p-5">
              {pendingVerifications.length > 0 && (
                <InfoBanner tone="amber" className="mb-4">
                  Tienes {pendingVerifications.length} documento(s) de verificación pendiente(s) de revisión simulada.
                </InfoBanner>
              )}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Field label="Nombre completo" required>
                  <Input value={form.name} disabled={!editing} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </Field>
                <Field label="Correo electrónico" required>
                  <Input value={form.email} disabled={!editing} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </Field>
                <Field label="Teléfono">
                  <Input value={form.phone} disabled={!editing} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </Field>
                <Field label="Ciudad">
                  <Select value={form.city} disabled={!editing} onChange={(e) => setForm({ ...form, city: e.target.value })}>
                    {['Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Bilbao'].map((c) => <option key={c}>{c}</option>)}
                  </Select>
                </Field>
                <Field label="Dirección habitual">
                  <Input value={form.address} disabled={!editing} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </Field>
                <Field label="Fecha de nacimiento">
                  <Input type="date" value={form.birthDate?.slice(0, 10) || ''} disabled={!editing} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} />
                </Field>
                <Field label="Notas de la cuenta" className="sm:col-span-2" hint="Solo visibles en este prototipo y en el panel administrativo.">
                  <textarea
                    value={form.notes}
                    disabled={!editing}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="input min-h-[80px] text-[12px]"
                  />
                </Field>
              </div>
              {error && <p className="mt-2 text-[11.5px] font-medium text-red-600">{error}</p>}
              {editing && (
                <div className="mt-4 flex justify-end gap-2">
                  <Button variant="secondary" onClick={() => setEditing(false)}>Descartar</Button>
                  <Button icon={Check} onClick={save}>Guardar cambios</Button>
                </div>
              )}

              <div className="mt-6 border-t border-ink-100 pt-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Documentos de verificación</p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {[
                    { key: 'face', label: 'Verificación facial', icon: UserRound, value: customer?.verification?.face },
                    { key: 'identity', label: 'Documento de identidad', icon: BadgeCheck, value: customer?.verification?.identity },
                  ].map((doc) => (
                    <div key={doc.key} className="flex items-center gap-2.5 rounded-xl border border-ink-200 p-2.5">
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-100 text-ink-500"><doc.icon className="h-4 w-4" /></span>
                      <div className="flex-1">
                        <p className="text-[11px] font-semibold text-ink-800">{doc.label}</p>
                        <p className="text-[9.5px] text-ink-400">Simulación de KYC</p>
                      </div>
                      <StatusBadge map={verificationStatus} value={doc.value || 'unverified'} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'preferences' && (
            <div className="space-y-5 p-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Idioma de la interfaz</p>
                <div className="mt-2 flex gap-2">
                  {[
                    { id: 'es', label: 'Español', sub: 'Interfaz principal' },
                    { id: 'en', label: 'English', sub: 'Partial translation' },
                  ].map((lang) => (
                    <button
                      key={lang.id}
                      onClick={() => {
                        updateSettings({ locale: lang.id })
                        toast(lang.id === 'es' ? 'Interfaz en español.' : 'Interface switched to English.', 'info')
                      }}
                      className={`flex flex-1 items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                        (settings.locale || 'es') === lang.id ? 'border-brand-300 bg-brand-50/50 ring-2 ring-brand-100' : 'border-ink-200 hover:bg-ink-50'
                      }`}
                    >
                      <Globe2 className="h-4 w-4 text-brand-500" />
                      <span>
                        <span className="block text-[12px] font-bold text-ink-800">{lang.label}</span>
                        <span className="text-[10px] text-ink-400">{lang.sub}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 border-t border-ink-100 pt-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Notificaciones simuladas</p>
                <Toggle
                  checked={settings.notificationsEmail}
                  onChange={(v) => {
                    updateSettings({ notificationsEmail: v })
                    toast(v ? 'Notificaciones por email activadas.' : 'Notificaciones por email desactivadas.', 'info')
                  }}
                  label="Resumen por correo"
                  description="Avisos de viajes, pagos y verificaciones (solo en la demo)."
                />
                <Toggle
                  checked
                  onChange={(v) => toast(v ? 'Avisos push simulados activados.' : 'Avisos push simulados desactivados.', 'info')}
                  label="Avisos push en la app"
                  description="Notificaciones dentro de la interfaz de demostración."
                />
              </div>

              <div className="border-t border-ink-100 pt-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Método de pago predeterminado</p>
                <div className="mt-2 flex items-center gap-3 rounded-xl border border-ink-200 p-3">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy-950 text-white"><CreditCard className="h-4 w-4" /></span>
                  <div className="flex-1">
                    <p className="text-[12px] font-semibold text-ink-800">Tarjeta de demostración</p>
                    <p className="text-[10px] text-ink-400">•••• •••• •••• {customer?.card || '4242'} · caduca 08/28</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => navigate('/cliente/pagos')}>Gestionar</Button>
                </div>
              </div>
            </div>
          )}

          {tab === 'security' && (
            <div className="space-y-4 p-5">
              <div className="flex items-center gap-3 rounded-xl border border-ink-200 p-3.5">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-600"><KeyRound className="h-4 w-4" /></span>
                <div className="flex-1">
                  <p className="text-[12px] font-semibold text-ink-800">Contraseña de la demo</p>
                  <p className="text-[10.5px] text-ink-400">No hay contraseña real. El acceso se gestiona con la cuenta demo.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => toast('Cambio de contraseña deshabilitado en la demo.', 'info')}>Cambiar</Button>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-ink-200 p-3.5">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600"><Smartphone className="h-4 w-4" /></span>
                <div className="flex-1">
                  <p className="text-[12px] font-semibold text-ink-800">Verificación en dos pasos</p>
                  <p className="text-[10.5px] text-ink-400">Simulada. No se envían códigos SMS reales.</p>
                </div>
                <Badge tone="green">Activa</Badge>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-ink-200 p-3.5">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-100 text-ink-500"><Building2 className="h-4 w-4" /></span>
                <div className="flex-1">
                  <p className="text-[12px] font-semibold text-ink-800">Sesiones activas</p>
                  <p className="text-[10.5px] text-ink-400">1 sesión de navegador · este dispositivo.</p>
                </div>
                <Badge tone="slate">1</Badge>
              </div>

              <InfoBanner tone="slate">
                Todos los datos de esta cuenta se almacenan en LocalStorage bajo la clave <code className="font-mono text-[10px]">movego.demo.state.v3</code>.
              </InfoBanner>

              <div className="border-t border-ink-100 pt-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-800"><LogOut className="h-3.5 w-3.5" /> Cerrar sesión demo</p>
                    <p className="text-[10.5px] text-ink-400">Vuelve a la pantalla de acceso sin borrar los datos.</p>
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      logout()
                      toast('Sesión cerrada. Puedes volver a entrar cuando quieras.', 'info')
                      navigate('/')
                    }}
                  >
                    Cerrar sesión
                  </Button>
                </div>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/50 p-3.5">
                <p className="flex items-center gap-1.5 text-[12px] font-semibold text-red-800"><Trash2 className="h-3.5 w-3.5" /> Eliminar esta cuenta de la demo</p>
                <p className="mt-0.5 text-[10.5px] text-red-600/80">El cliente se eliminará de la lista compartida. Los viajes históricos permanecerán.</p>
                <Button variant="danger" size="sm" className="mt-2" onClick={() => setDeleteOpen(true)}>Eliminar cuenta</Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          updateCustomer(customer.id, { status: 'deleted', name: `${customer.name} (eliminado)` })
          setDeleteOpen(false)
          toast('Cuenta marcada como eliminada en la demo. Los datos históricos se conservan.', 'warning')
        }}
        title="¿Eliminar tu cuenta de demostración?"
        description="Esta acción es irreversible dentro de la demo."
        confirmLabel="Sí, eliminar cuenta"
      >
        <p className="text-[11.5px] leading-relaxed text-ink-500">
          Se marcará tu perfil como eliminado en el panel administrativo. No se borrarán los registros de viajes ni los pagos simulados.
        </p>
      </ConfirmModal>
    </div>
  )
}
