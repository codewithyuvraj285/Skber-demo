import { useState } from 'react'
import {
  Building2,
  Check,
  CircleAlert,
  Download,
  Mail,
  Palette,
  Percent,
  Radio,
  RotateCcw,
  Save,
  Server,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { STORAGE_KEY, useApp } from '../../context/AppContext'
import { BRAND } from '../../config/brand'
import { formatDateTime, money } from '../../lib/utils'
import {
  Badge,
  Button,
  ConfirmModal,
  Field,
  Input,
  PageHeader,
  Select,
  Toggle,
} from '../../components/ui'

const DEFAULTS = {
  brandName: BRAND.name,
  tagline: BRAND.tagline,
  supportEmail: BRAND.supportEmail,
  supportPhone: BRAND.phone,
  city: BRAND.city,
  currency: 'EUR',
  commissionRate: BRAND.commissionRate,
  bookingFee: 0.9,
  cancellationFee: 2.5,
}

export default function AdminSettings() {
  const {
    settings,
    customers,
    drivers,
    vehicles,
    bookings,
    updateSettings,
    resetDemo,
    toast,
  } = useApp()
  const [draft, setDraft] = useState({
    brandName: settings.brandName,
    tagline: settings.tagline,
    city: settings.city,
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
    commissionRate: settings.commissionRate,
    bookingFee: settings.bookingFee,
    cancellationFee: settings.cancellationFee,
    demoSpeed: settings.demoSpeed,
    demoMode: settings.demoMode,
    autoAccept: settings.autoAccept,
    autoSimulate: settings.autoSimulate,
    notificationsEmail: settings.notificationsEmail,
    maintenanceMode: settings.maintenanceMode,
  })
  const [error, setError] = useState('')
  const [resetOpen, setResetOpen] = useState(false)

  const set = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setError('')
  }

  const save = () => {
    if (!draft.brandName.trim() || draft.brandName.trim().length < 2) {
      setError('El nombre de marca debe tener al menos 2 caracteres.')
      return
    }
    if (!/^\S+@\S+\.\S+$/.test(draft.supportEmail)) {
      setError('El correo de soporte no es válido.')
      return
    }
    const commission = Number(draft.commissionRate)
    if (Number.isNaN(commission) || commission < 0 || commission > 50) {
      setError('La comisión debe estar entre 0 y 50 %.')
      return
    }
    if (Number(draft.bookingFee) < 0 || Number(draft.cancellationFee) < 0) {
      setError('Las tarifas no pueden ser negativas.')
      return
    }
    updateSettings({
      ...draft,
      brandName: draft.brandName.trim(),
      tagline: draft.tagline.trim(),
      supportEmail: draft.supportEmail.trim(),
      commissionRate: commission,
      bookingFee: Number(draft.bookingFee),
      cancellationFee: Number(draft.cancellationFee),
      demoSpeed: Number(draft.demoSpeed),
    })
    toast('Ajustes guardados. La marca se actualiza al instante.', 'success', 'Configuración')
  }

  const restoreDefaults = () => {
    setDraft((prev) => ({ ...prev, ...DEFAULTS }))
    toast('Valores de marca restaurados en el formulario. Pulsa Guardar para aplicarlos.', 'info')
  }

  const exportBackup = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        toast('No hay datos guardados todavía.', 'warning')
        return
      }
      const blob = new Blob([raw], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `movego-backup-${new Date().toISOString().slice(0, 10)}.json`
      anchor.click()
      URL.revokeObjectURL(url)
      toast('Copia de seguridad descargada.', 'success', 'Backup')
    } catch {
      toast('No se pudo generar la copia de seguridad.', 'warning')
    }
  }

  const confirmReset = () => {
    resetDemo()
    setResetOpen(false)
  }

  return (
    <div>
      <PageHeader
        title="Ajustes"
        subtitle="Configuración de marca, operación, simulación y datos de la demo."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportBackup}>Copia de seguridad</Button>
            <Button icon={Save} onClick={save}>Guardar cambios</Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4">
          <section className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-[13px] font-bold text-ink-900"><Palette className="h-4 w-4 text-brand-600" /> Identidad de marca</h2>
                <p className="text-[10.5px] text-ink-400">El nombre y el eslogan se muestran en toda la interfaz.</p>
              </div>
              <Button variant="ghost" size="sm" icon={RotateCcw} onClick={restoreDefaults}>Restaurar marca</Button>
            </div>
            <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
              <Field label="Nombre de la marca" required>
                <Input value={draft.brandName} onChange={(e) => set('brandName', e.target.value)} placeholder="MOVEGO" maxLength={24} />
              </Field>
              <Field label="Ciudad principal">
                <Input value={draft.city} onChange={(e) => set('city', e.target.value)} placeholder="Madrid" />
              </Field>
              <Field label="Eslogan" className="sm:col-span-2">
                <Input value={draft.tagline} onChange={(e) => set('tagline', e.target.value)} placeholder="Movilidad que se mueve contigo" maxLength={80} />
              </Field>
              <Field label="Correo de soporte" required>
                <Input value={draft.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} placeholder="soporte@movego.demo" />
              </Field>
              <Field label="Teléfono de soporte">
                <Input value={draft.supportPhone} onChange={(e) => set('supportPhone', e.target.value)} placeholder="+34 910 000 000" />
              </Field>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-[13px] font-bold text-ink-900"><Percent className="h-4 w-4 text-brand-600" /> Operación y tarifas</h2>
            <p className="text-[10.5px] text-ink-400">Valores usados por la simulación de viajes y liquidaciones.</p>
            <div className="mt-4 grid gap-3.5 sm:grid-cols-3">
              <Field label="Comisión (%)" hint="Entre 0 y 50.">
                <Input type="number" min="0" max="50" value={draft.commissionRate} onChange={(e) => set('commissionRate', e.target.value)} />
              </Field>
              <Field label="Tarifa de servicio (€)">
                <Input type="number" min="0" step="0.1" value={draft.bookingFee} onChange={(e) => set('bookingFee', e.target.value)} />
              </Field>
              <Field label="Cancelación (€)">
                <Input type="number" min="0" step="0.1" value={draft.cancellationFee} onChange={(e) => set('cancellationFee', e.target.value)} />
              </Field>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3 text-[10.5px]">
              <div className="rounded-xl bg-ink-50 p-2.5"><p className="text-ink-400">Comisión por viaje</p><p className="mt-0.5 font-bold text-ink-800">{Number(draft.commissionRate) || 0} %</p></div>
              <div className="rounded-xl bg-ink-50 p-2.5"><p className="text-ink-400">Ejemplo tarifa 20 €</p><p className="mt-0.5 font-bold text-ink-800">{money(20 - (20 * (Number(draft.commissionRate) || 0)) / 100)} conductor</p></div>
              <div className="rounded-xl bg-ink-50 p-2.5"><p className="text-ink-400">Moneda</p><p className="mt-0.5 font-bold text-ink-800">{settings.currency || 'EUR'}</p></div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-[13px] font-bold text-ink-900"><Radio className="h-4 w-4 text-brand-600" /> Simulación en vivo</h2>
            <p className="text-[10.5px] text-ink-400">Controla cómo se comportan las reservas de demostración.</p>
            <div className="mt-4 space-y-3">
              <Toggle
                checked={draft.demoMode}
                onChange={(v) => set('demoMode', v)}
                label="Modo demo activo"
                description="Activa la simulación de estados de viaje y posiciones GPS."
              />
              <Toggle
                checked={draft.autoAccept}
                onChange={(v) => set('autoAccept', v)}
                label="Aceptación automática"
                description="Un conductor simulado acepta las nuevas reservas tras unos segundos."
              />
              <Toggle
                checked={draft.autoSimulate}
                onChange={(v) => set('autoSimulate', v)}
                label="Viajes autocompletados"
                description="Los viajes avanzan y se completan automáticamente para generar pagos e ingresos."
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Velocidad de simulación">
                  <Select value={draft.demoSpeed} onChange={(e) => set('demoSpeed', e.target.value)}>
                    <option value={0.5}>Lenta (0,5×)</option>
                    <option value={1}>Normal (1×)</option>
                    <option value={2}>Rápida (2×)</option>
                    <option value={4}>Muy rápida (4×)</option>
                  </Select>
                </Field>
                <Field label="Estado de la plataforma">
                  <Select value={draft.maintenanceMode ? 'maintenance' : 'live'} onChange={(e) => set('maintenanceMode', e.target.value === 'maintenance')}>
                    <option value="live">Operativa</option>
                    <option value="maintenance">Mantenimiento</option>
                  </Select>
                </Field>
              </div>
              <Toggle
                checked={draft.notificationsEmail}
                onChange={(v) => set('notificationsEmail', v)}
                label="Resumen por correo"
                description="Simula el envío de resúmenes operativos (no se envía ningún correo real)."
              />
            </div>
          </section>

          <section className="card border-red-100 p-5">
            <h2 className="flex items-center gap-2 text-[13px] font-bold text-ink-900"><CircleAlert className="h-4 w-4 text-red-500" /> Zona de riesgo</h2>
            <p className="text-[10.5px] text-ink-400">Restablece la demo a su estado inicial. Se eliminarán los cambios y las reservas creadas.</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button variant="danger" icon={RotateCcw} onClick={() => setResetOpen(true)}>Restablecer datos de la demo</Button>
              <Button variant="secondary" icon={Download} onClick={exportBackup}>Descargar copia JSON</Button>
            </div>
          </section>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-[11px] font-medium text-red-700">
              <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <section className="card overflow-hidden">
            <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-emerald-950 p-5 text-white">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">Vista previa de marca</p>
              <div className="mt-3 flex items-center gap-2.5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10"><Sparkles className="h-5 w-5 text-sky-300" /></span>
                <div>
                  <p className="text-[20px] font-extrabold tracking-[-0.04em]">{draft.brandName || 'MOVEGO'}</p>
                  <p className="text-[10px] text-white/50">{draft.tagline || 'Movilidad que se mueve contigo'}</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-[10px]">
                <div className="rounded-lg bg-white/5 p-2"><p className="text-white/40">Ciudad</p><p className="font-semibold">{draft.city || 'Madrid'}</p></div>
                <div className="rounded-lg bg-white/5 p-2"><p className="text-white/40">Comisión</p><p className="font-semibold">{Number(draft.commissionRate) || 0} %</p></div>
              </div>
              <p className="mt-3 flex items-center gap-1 text-[9.5px] text-white/40"><Mail className="h-3 w-3" /> {draft.supportEmail || 'soporte@movego.demo'}</p>
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold text-ink-700">Estado de la demo</p>
                <Badge tone={draft.demoMode ? 'green' : 'slate'} dot>{draft.demoMode ? 'Simulación activa' : 'Simulación pausada'}</Badge>
              </div>
              <div className="mt-2 space-y-1.5 text-[10px] text-ink-500">
                <p className="flex items-center justify-between"><span>Aceptación automática</span><span className="font-semibold text-ink-700">{draft.autoAccept ? 'Sí' : 'No'}</span></p>
                <p className="flex items-center justify-between"><span>Autocompletar viajes</span><span className="font-semibold text-ink-700">{draft.autoSimulate ? 'Sí' : 'No'}</span></p>
                <p className="flex items-center justify-between"><span>Velocidad</span><span className="font-semibold text-ink-700">{draft.demoSpeed}×</span></p>
                <p className="flex items-center justify-between"><span>Plataforma</span><span className="font-semibold text-ink-700">{draft.maintenanceMode ? 'Mantenimiento' : 'Operativa'}</span></p>
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-[13px] font-bold text-ink-900"><Server className="h-4 w-4 text-brand-600" /> Datos y almacenamiento</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[10.5px]">
              {[
                ['Clientes', customers.length, Building2],
                ['Conductores', drivers.length, Radio],
                ['Vehículos', vehicles.length, SettingsIcon],
                ['Reservas', bookings.length, Check],
              ].map(([label, value, Icon]) => (
                <div key={label} className="rounded-xl bg-ink-50 p-2.5">
                  <Icon className="h-3.5 w-3.5 text-ink-400" />
                  <p className="mt-1 text-[15px] font-extrabold text-ink-950">{value}</p>
                  <p className="text-[9px] text-ink-400">{label}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 space-y-1.5 rounded-xl border border-ink-100 p-3 text-[10px] text-ink-500">
              <p className="flex items-center justify-between gap-3"><span>Almacenamiento</span><span className="font-mono text-[9px] text-ink-700">LocalStorage</span></p>
              <p className="flex items-center justify-between gap-3"><span>Clave</span><span className="truncate font-mono text-[9px] text-ink-700">{STORAGE_KEY}</span></p>
              <p className="flex items-center justify-between gap-3"><span>Última carga</span><span className="font-semibold text-ink-700">{formatDateTime(new Date().toISOString())}</span></p>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-[13px] font-bold text-ink-900"><ShieldCheck className="h-4 w-4 text-brand-600" /> Alcance de la demo</h2>
            <ul className="mt-2 space-y-1.5 text-[10.5px] leading-relaxed text-ink-500">
              <li>• No hay backend, autenticación real ni pagos reales.</li>
              <li>• Los datos viven únicamente en este navegador.</li>
              <li>• La cámara y la verificación son simuladas.</li>
              <li>• Puedes borrar todo desde “Restablecer datos”.</li>
            </ul>
            <p className="mt-3 flex items-center gap-1.5 text-[9.5px] text-ink-400"><ShieldCheck className="h-3 w-3" /> Sin telemetría ni servicios externos de pago.</p>
          </section>
        </div>
      </div>

      <ConfirmModal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={confirmReset}
        title="¿Restablecer toda la demo?"
        description="Se recuperarán los datos iniciales de clientes, conductores, reservas y pagos. Perderás los cambios locales."
        confirmLabel="Sí, restablecer demo"
      >
        <div className="rounded-xl bg-red-50 p-3 text-[11px] leading-relaxed text-red-700">
          <p className="font-semibold">Esta acción no se puede deshacer.</p>
          <p className="mt-1">Se eliminarán las reservas y los registros creados durante la sesión. Recomendamos descargar una copia JSON antes de continuar.</p>
        </div>
      </ConfirmModal>
    </div>
  )
}
