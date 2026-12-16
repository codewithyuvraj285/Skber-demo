import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  CalendarCheck,
  Car,
  CheckCheck,
  CircleDollarSign,
  ClipboardCheck,
  LifeBuoy,
  Route as RouteIcon,
  Settings,
  BadgeCheck,
  Trash2,
  ChevronRight,
  Inbox,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { cn, relativeTime } from '../lib/utils'
import { Badge, Button, ConfirmModal, EmptyState, PageHeader, Tabs } from '../components/ui'

const ICONS = {
  booking: CalendarCheck,
  driver: Car,
  trip: RouteIcon,
  payment: CircleDollarSign,
  verification: BadgeCheck,
  insurance: ClipboardCheck,
  support: LifeBuoy,
  system: Settings,
}
const TONES = {
  booking: 'bg-blue-50 text-blue-600',
  driver: 'bg-emerald-50 text-emerald-600',
  trip: 'bg-indigo-50 text-indigo-600',
  payment: 'bg-teal-50 text-teal-600',
  verification: 'bg-violet-50 text-violet-600',
  insurance: 'bg-amber-50 text-amber-600',
  support: 'bg-rose-50 text-rose-600',
  system: 'bg-ink-100 text-ink-600',
}

export default function Notifications({ role = 'customer' }) {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    toast,
  } = useApp()
  const navigate = useNavigate()
  const [tab, setTab] = useState('all')
  const [confirmClear, setConfirmClear] = useState(false)

  const scopePath = role === 'admin' ? '/admin' : role === 'driver' ? '/conductor' : '/cliente'

  const filtered = useMemo(() => {
    const sorted = [...notifications].sort((a, b) => new Date(b.at) - new Date(a.at))
    if (tab === 'unread') return sorted.filter((n) => !n.read)
    return sorted
  }, [notifications, tab])

  const unread = notifications.filter((n) => !n.read).length

  const open = (n) => {
    markNotificationRead(n.id)
    const target =
      role === 'admin' && n.href
        ? n.href
        : role === 'driver'
          ? n.type === 'support'
            ? '/conductor/soporte'
            : n.type === 'verification'
              ? '/conductor/verificacion'
              : '/conductor/viajes'
          : n.type === 'support'
            ? '/cliente/soporte'
            : n.type === 'verification'
              ? '/cliente/verificacion'
              : n.type === 'payment'
                ? '/cliente/pagos'
                : '/cliente/viajes'
    navigate(target)
  }

  return (
    <div>
      <PageHeader
        title="Notificaciones"
        subtitle="Actividad de la demo: reservas, pagos, verificaciones y avisos del sistema."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" icon={CheckCheck} onClick={() => { markAllNotificationsRead(); toast('Todas las notificaciones marcadas como leídas.', 'success') }}>
              Marcar todas
            </Button>
            <Button variant="ghost" size="sm" className="!text-red-600 hover:!bg-red-50" icon={Trash2} onClick={() => setConfirmClear(true)}>
              Vaciar
            </Button>
          </div>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Sin leer', value: unread, icon: Bell, tone: 'bg-red-50 text-red-600' },
          { label: 'Total', value: notifications.length, icon: Inbox, tone: 'bg-brand-50 text-brand-600' },
          { label: 'Última actividad', value: notifications[0] ? relativeTime(notifications[0].at) : '—', icon: CalendarCheck, tone: 'bg-emerald-50 text-emerald-600' },
        ].map((s) => (
          <div key={s.label} className="card flex items-center gap-3 p-4">
            <span className={cn('grid h-9 w-9 place-items-center rounded-xl', s.tone)}><s.icon className="h-4 w-4" /></span>
            <div>
              <p className="text-[10.5px] font-semibold text-ink-500">{s.label}</p>
              <p className="text-[17px] font-extrabold leading-tight text-ink-950">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-ink-100 p-3">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'all', label: 'Todas', count: notifications.length },
              { id: 'unread', label: 'Sin leer', count: unread },
            ]}
          />
        </div>
        {filtered.length === 0 ? (
          <EmptyState icon={Bell} title="Sin notificaciones" description="La actividad de la demo aparecerá aquí." />
        ) : (
          <div className="divide-y divide-ink-50">
            {filtered.map((n) => {
              const Icon = ICONS[n.type] || Bell
              return (
                <button
                  key={n.id}
                  onClick={() => open(n)}
                  className={cn('flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-ink-50/70', !n.read && 'bg-brand-50/25')}
                >
                  <span className={cn('mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl', TONES[n.type] || TONES.system)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[12.5px] font-semibold text-ink-800">{n.title}</span>
                      {!n.read && <Badge tone="blue">Nueva</Badge>}
                    </span>
                    <span className="mt-0.5 block text-[11.5px] leading-relaxed text-ink-500">{n.body}</span>
                    <span className="mt-1 block text-[10px] text-ink-400">{relativeTime(n.at)} · {n.type}</span>
                  </span>
                  <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-ink-300" />
                </button>
              )
            })}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-100 bg-ink-50/40 px-4 py-2.5">
          <p className="text-[10px] text-ink-400">Las notificaciones son simuladas y se guardan en este navegador.</p>
          <Button variant="ghost" size="sm" onClick={() => navigate(scopePath)}>Volver al inicio</Button>
        </div>
      </div>

      <ConfirmModal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => { clearNotifications(); setConfirmClear(false); toast('Notificaciones eliminadas de la demo.', 'warning') }}
        title="¿Vaciar todas las notificaciones?"
        description="Se eliminarán de la demo. Esta acción no se puede deshacer."
        confirmLabel="Sí, vaciar todo"
      >
        <p className="text-[11.5px] leading-relaxed text-ink-500">Se borrarán las {notifications.length} notificaciones guardadas en este navegador.</p>
      </ConfirmModal>
    </div>
  )
}
