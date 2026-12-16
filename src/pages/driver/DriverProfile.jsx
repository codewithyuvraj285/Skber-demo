import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BadgeCheck,
  Banknote,
  CalendarDays,
  CarFront,
  Check,
  CreditCard,
  FileText,
  Globe2,
  Landmark,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  ShieldCheck,
  Star,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { categoryById, cn, documentTypeLabels, formatDate, money, verificationStatus } from '../../lib/utils'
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

export default function DriverProfile() {
  const { session, drivers, vehicles, bookings, settings, updateDriver, updateSettings, logout, toast } = useApp()
  const navigate = useNavigate()
  const driver = drivers.find((d) => d.id === session.driverId) || drivers[0]
  const vehicle = vehicles.find((v) => v.id === driver?.vehicleId)
  const [tab, setTab] = useState('profile')
  const [editing, setEditing] = useState(false)
  const [deactivateOpen, setDeactivateOpen] = useState(false)
  const [form, setForm] = useState({
    name: driver?.name || '',
    email: driver?.email || '',
    phone: driver?.phone || '',
    city: driver?.city || 'Madrid',
    licenseNumber: driver?.licenseNumber || '',
    bank: driver?.bank || '',
    notes: driver?.notes || '',
  })
  const [error, setError] = useState('')

  const myTrips = bookings.filter((b) => b.driverId === driver?.id && b.status === 'completed')
  const earned = myTrips.reduce((s, b) => s + (b.driverEarning || b.fare * 0.8), 0)

  const save = () => {
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      setError('Nombre, correo y teléfono son obligatorios.')
      return
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setError('El correo electrónico no es válido.')
      return
    }
    updateDriver(driver.id, { ...form })
    setEditing(false)
    setError('')
    toast('Perfil del conductor actualizado en la demo.', 'success', 'Cambios guardados')
  }

  const docs = [
    { key: 'face', label: documentTypeLabels.face, value: driver?.docs?.face },
    { key: 'identity', label: documentTypeLabels.identity, value: driver?.docs?.identity },
    { key: 'license', label: documentTypeLabels.license, value: driver?.docs?.license },
    { key: 'insurance', label: documentTypeLabels.insurance, value: driver?.docs?.insurance },
    { key: 'permit', label: documentTypeLabels.permit, value: driver?.docs?.permit },
  ]

  return (
    <div>
      <PageHeader
        title="Mi perfil de conductor"
        subtitle="Datos profesionales, vehículo y preferencias de la cuenta de demostración."
        actions={
          editing ? (
            <div className="flex gap-2">
              <Button variant="secondary" icon={X} onClick={() => setEditing(false)}>Cancelar</Button>
              <Button icon={Save} onClick={save}>Guardar</Button>
            </div>
          ) : (
            <Button icon={Pencil} onClick={() => setEditing(true)}>Editar perfil</Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="h-20 bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-400" />
            <div className="px-5 pb-5">
              <div className="-mt-8 flex items-end justify-between">
                <div className="rounded-full border-4 border-white">
                  <Avatar name={driver?.name} size={64} src={driver?.faceSnapshot || undefined} />
                </div>
                <StatusBadge map={verificationStatus} value={driver?.verification || 'unverified'} />
              </div>
              <h2 className="mt-3 text-[17px] font-extrabold tracking-tight text-ink-950">{driver?.name}</h2>
              <p className="text-[11.5px] text-ink-400">Conductor desde {formatDate(driver?.joined)}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-ink-100 pt-3 text-center">
                <div>
                  <p className="text-[15px] font-extrabold text-ink-900">{driver?.trips?.toLocaleString('es-ES') || 0}</p>
                  <p className="text-[9px] text-ink-400">Viajes</p>
                </div>
                <div>
                  <p className="text-[15px] font-extrabold text-ink-900">{driver?.rating ? driver.rating.toFixed(2).replace('.', ',') : '—'}</p>
                  <p className="text-[9px] text-ink-400">Rating</p>
                </div>
                <div>
                  <p className="text-[15px] font-extrabold text-ink-900">{money(earned)}</p>
                  <p className="text-[9px] text-ink-400">Ganado demo</p>
                </div>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Contacto</p>
            <div className="mt-3 space-y-2.5 text-[11.5px]">
              <p className="flex items-center gap-2 text-ink-600"><Mail className="h-3.5 w-3.5 text-ink-400" /> <span className="truncate">{driver?.email}</span></p>
              <p className="flex items-center gap-2 text-ink-600"><Phone className="h-3.5 w-3.5 text-ink-400" /> {driver?.phone}</p>
              <p className="flex items-center gap-2 text-ink-600"><MapPin className="h-3.5 w-3.5 text-ink-400" /> {driver?.city}, España</p>
              <p className="flex items-center gap-2 text-ink-600"><CreditCard className="h-3.5 w-3.5 text-ink-400" /> {driver?.licenseNumber}</p>
            </div>
            <Button variant="secondary" size="sm" className="mt-3 w-full" icon={BadgeCheck} onClick={() => navigate('/conductor/verificacion')}>
              Revisar documentación
            </Button>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Estado</p>
              <Badge tone={driver?.status === 'offline' ? 'slate' : driver?.status === 'on_trip' ? 'amber' : 'green'} dot>
                {driver?.status === 'offline' ? 'Desconectado' : driver?.status === 'on_trip' ? 'En viaje' : 'Disponible'}
              </Badge>
            </div>
            <p className="mt-2 text-[10.5px] leading-relaxed text-ink-500">
              Puedes cambiar tu disponibilidad desde el panel principal del conductor.
            </p>
            <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => navigate('/conductor')}>Ir al panel</Button>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-ink-100 px-3 pt-2">
            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'profile', label: 'Datos profesionales' },
                { id: 'vehicle', label: 'Vehículo' },
                { id: 'preferences', label: 'Preferencias' },
                { id: 'account', label: 'Cuenta' },
              ]}
            />
          </div>

          {tab === 'profile' && (
            <div className="p-5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Field label="Nombre completo" required>
                  <Input value={form.name} disabled={!editing} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </Field>
                <Field label="Correo electrónico" required>
                  <Input value={form.email} disabled={!editing} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </Field>
                <Field label="Teléfono" required>
                  <Input value={form.phone} disabled={!editing} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </Field>
                <Field label="Ciudad">
                  <Select value={form.city} disabled={!editing} onChange={(e) => setForm({ ...form, city: e.target.value })}>
                    {['Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Bilbao'].map((c) => <option key={c}>{c}</option>)}
                  </Select>
                </Field>
                <Field label="Número de permiso de conducir">
                  <Input value={form.licenseNumber} disabled={!editing} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} />
                </Field>
                <Field label="Caducidad del permiso">
                  <Input value={driver?.licenseExpiry ? new Date(driver.licenseExpiry).toLocaleDateString('es-ES') : '—'} disabled />
                </Field>
                <Field label="Cuenta bancaria (simulada)" className="sm:col-span-2" hint="IBAN ficticio. No se realizan transferencias.">
                  <Input value={form.bank} disabled={!editing} onChange={(e) => setForm({ ...form, bank: e.target.value })} />
                </Field>
                <Field label="Notas internas" className="sm:col-span-2">
                  <textarea
                    value={form.notes}
                    disabled={!editing}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="input min-h-[80px] text-[12px]"
                  />
                </Field>
              </div>
              {error && <p className="mt-2 text-[11.5px] font-medium text-red-600">{error}</p>}

              <div className="mt-5 border-t border-ink-100 pt-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Documentación</p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {docs.map((doc) => (
                    <div key={doc.key} className="flex items-center gap-2.5 rounded-xl border border-ink-200 p-2.5">
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-100 text-ink-500"><FileText className="h-4 w-4" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-semibold text-ink-800">{doc.label}</p>
                        <p className="text-[9.5px] text-ink-400">Verificación simulada</p>
                      </div>
                      <StatusBadge map={verificationStatus} value={doc.value || 'unverified'} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'vehicle' && (
            <div className="p-5">
              {vehicle ? (
                <>
                  <div className="rounded-2xl border border-ink-200 p-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-xl bg-ink-100 text-ink-700"><CarFront className="h-6 w-6" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-extrabold text-ink-950">{vehicle.make} {vehicle.model}</p>
                        <p className="text-[11px] text-ink-400">{vehicle.year} · {vehicle.color} · {categoryById(vehicle.category).name}</p>
                      </div>
                      <span className="rounded-md border border-ink-200 bg-white px-2 py-1 font-mono text-[11px] font-bold text-ink-700">{vehicle.plate}</span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[10.5px] sm:grid-cols-4">
                      {[
                        ['Kilómetros', `${vehicle.km.toLocaleString('es-ES')} km`],
                        ['Seguro', vehicle.insuranceProvider],
                        ['Póliza', vehicle.insurancePolicy],
                        ['Vence', formatDate(vehicle.insuranceExpiry)],
                      ].map(([k, v]) => (
                        <div key={k} className="rounded-lg bg-ink-50 p-2.5">
                          <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">{k}</p>
                          <p className="mt-0.5 font-semibold text-ink-800">{v}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <InfoBanner tone="slate" className="mt-4">
                    El vehículo se gestiona desde administración → Vehículos. Los datos son ficticios y la documentación no se valida.
                  </InfoBanner>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    <Button variant="secondary" icon={ShieldCheck} onClick={() => navigate('/conductor/verificacion')}>Documentación del vehículo</Button>
                    <Button variant="ghost" icon={Landmark} onClick={() => toast('La asignación de vehículo se modifica desde el panel admin.', 'info')}>Solicitar cambio</Button>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-dashed border-ink-200 p-6 text-center">
                  <CarFront className="mx-auto h-8 w-8 text-ink-300" />
                  <p className="mt-2 text-[12px] font-semibold text-ink-700">Sin vehículo asignado</p>
                  <p className="text-[10.5px] text-ink-400">Operaciones debe asignarte un vehículo en la demo.</p>
                </div>
              )}
            </div>
          )}

          {tab === 'preferences' && (
            <div className="space-y-4 p-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Idioma</p>
                <div className="mt-2 flex gap-2">
                  {[{ id: 'es', label: 'Español' }, { id: 'en', label: 'English' }].map((lang) => (
                    <button
                      key={lang.id}
                      onClick={() => { updateSettings({ locale: lang.id }); toast(lang.id === 'es' ? 'Interfaz en español.' : 'Interface switched to English.', 'info') }}
                      className={cn(
                        'flex flex-1 items-center gap-2 rounded-xl border p-3 text-left transition',
                        (settings.locale || 'es') === lang.id ? 'border-brand-300 bg-brand-50/50 ring-2 ring-brand-100' : 'border-ink-200 hover:bg-ink-50',
                      )}
                    >
                      <Globe2 className="h-4 w-4 text-brand-500" />
                      <span className="text-[12px] font-bold text-ink-800">{lang.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-3 border-t border-ink-100 pt-4">
                <Toggle checked={settings.notificationsEmail} onChange={(v) => { updateSettings({ notificationsEmail: v }); toast(v ? 'Avisos por email activados.' : 'Avisos por email desactivados.', 'info') }} label="Resumen diario por email" description="Ganancias y viajes del día (simulado)." />
                <Toggle checked onChange={(v) => toast(v ? 'Aviso de nuevas solicitudes activado.' : 'Aviso de nuevas solicitudes desactivado.', 'info')} label="Sonido de nueva solicitud" description="Solo dentro de la demo; no reproduce audio real." />
              </div>
              <InfoBanner tone="slate">
                Las preferencias se guardan localmente y no afectan a ningún servicio real.
              </InfoBanner>
            </div>
          )}

          {tab === 'account' && (
            <div className="space-y-4 p-5">
              <div className="flex items-center gap-3 rounded-xl border border-ink-200 p-3.5">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600"><UserRound className="h-4 w-4" /></span>
                <div className="flex-1">
                  <p className="text-[12px] font-semibold text-ink-800">ID de conductor</p>
                  <p className="text-[10.5px] text-ink-400">{driver?.id} · alta {formatDate(driver?.joined)}</p>
                </div>
                <Badge tone="slate">Demo</Badge>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-ink-200 p-3.5">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-amber-50 text-amber-600"><Star className="h-4 w-4" /></span>
                <div className="flex-1">
                  <p className="text-[12px] font-semibold text-ink-800">Valoraciones recibidas</p>
                  <p className="text-[10.5px] text-ink-400">{driver?.ratingCount || 0} valoraciones · media {driver?.rating || '—'}</p>
                </div>
              </div>
              <div className="flex flex-col gap-3 rounded-xl border border-ink-200 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-800"><LogOut className="h-3.5 w-3.5" /> Cerrar sesión</p>
                  <p className="text-[10.5px] text-ink-400">Vuelve a la pantalla de acceso sin borrar los datos.</p>
                </div>
                <Button variant="secondary" onClick={() => { logout(); toast('Sesión de conductor cerrada.', 'info'); navigate('/') }}>Cerrar sesión</Button>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/50 p-3.5">
                <p className="flex items-center gap-1.5 text-[12px] font-semibold text-red-800"><Trash2 className="h-3.5 w-3.5" /> Desactivar cuenta de conductor</p>
                <p className="mt-0.5 text-[10.5px] text-red-600/80">El conductor dejará de estar disponible en la demo. Un administrador puede reactivarlo.</p>
                <Button variant="danger" size="sm" className="mt-2" onClick={() => setDeactivateOpen(true)}>Desactivar</Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={deactivateOpen}
        onClose={() => setDeactivateOpen(false)}
        onConfirm={() => {
          updateDriver(driver.id, { status: 'offline', verification: 'suspended', notes: `${driver.notes} Cuenta desactivada por el conductor en la demo.` })
          setDeactivateOpen(false)
          toast('Cuenta desactivada. La verificación queda suspendida en la demo.', 'warning')
        }}
        title="¿Desactivar tu cuenta de conductor?"
        description="Dejarás de recibir viajes y tu verificación pasará a suspendida."
        confirmLabel="Sí, desactivar"
      >
        <p className="text-[11.5px] leading-relaxed text-ink-500">
          Podrás reactivarla desde administración → Conductores. Los viajes y ganancias históricas se conservan.
        </p>
      </ConfirmModal>
    </div>
  )
}
