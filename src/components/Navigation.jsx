import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  CircleDollarSign,
  ClipboardCheck,
  Globe2,
  HelpCircle,
  LifeBuoy,
  LogOut,
  Menu,
  Route,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
  Car,
  Users,
  X,
  Wrench,
  CalendarCheck,
  BadgeCheck,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { cn, relativeTime, initials, avatarGradient } from '../lib/utils'
import { Avatar, Badge, IconButton } from './ui'

export function useOutsideClick(onOutside) {
  const ref = useRef(null)
  useEffect(() => {
    const handler = (event) => {
      if (ref.current && !ref.current.contains(event.target)) onOutside()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onOutside])
  return ref
}

export function Dropdown({ trigger, children, align = 'right', width = 'w-72', className = '' }) {
  const [open, setOpen] = useState(false)
  const ref = useOutsideClick(() => setOpen(false))
  return (
    <div className={cn('relative', className)} ref={ref}>
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      {open && (
        <div
          className={cn(
            'absolute z-[70] mt-2 animate-rise-in overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-lift',
            width,
            align === 'right' ? 'right-0' : 'left-0',
          )}
          onClick={(e) => {
            if (e.target.closest('[data-dropdown-close]')) setOpen(false)
          }}
        >
          {children({ close: () => setOpen(false) })}
        </div>
      )}
    </div>
  )
}

const NOTIF_ICONS = {
  booking: CalendarCheck,
  driver: Car,
  trip: Route,
  payment: CircleDollarSign,
  verification: BadgeCheck,
  insurance: ClipboardCheck,
  support: LifeBuoy,
  system: Settings,
}

const NOTIF_TONES = {
  booking: 'bg-blue-50 text-blue-600',
  driver: 'bg-emerald-50 text-emerald-600',
  trip: 'bg-indigo-50 text-indigo-600',
  payment: 'bg-teal-50 text-teal-600',
  verification: 'bg-violet-50 text-violet-600',
  insurance: 'bg-amber-50 text-amber-600',
  support: 'bg-rose-50 text-rose-600',
  system: 'bg-ink-100 text-ink-600',
}

export function NotificationMenu({ scope = 'admin', align = 'right' }) {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useApp()
  const navigate = useNavigate()
  const unread = notifications.filter((n) => !n.read).length
  const visible = notifications.slice(0, 7)
  const rolePath = scope === 'admin' ? '/admin' : scope === 'driver' ? '/conductor' : '/cliente'

  const go = (n) => {
    markNotificationRead(n.id)
    if (scope === 'admin' && n.href) navigate(n.href)
    else if (scope === 'driver') navigate(`${rolePath}/viajes`)
    else navigate(`${rolePath}/viajes`)
  }

  return (
    <Dropdown
      width="w-[360px] max-w-[calc(100vw-2rem)]"
      align={align}
      trigger={({ toggle }) => (
        <button className="icon-btn relative" onClick={toggle} aria-label="Notificaciones">
          <Bell className="h-[19px] w-[19px]" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      )}
    >
      {({ close }) => (
        <>
          <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-[13px] font-bold text-ink-900">Notificaciones</h3>
              {unread > 0 && <Badge tone="red">{unread} nuevas</Badge>}
            </div>
            <button
              onClick={() => markAllNotificationsRead()}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 hover:text-brand-800"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Marcar leídas
            </button>
          </div>
          <div className="max-h-[380px] overflow-y-auto">
            {visible.length === 0 && (
              <div className="px-4 py-8 text-center text-[12px] text-ink-400">No hay notificaciones</div>
            )}
            {visible.map((n) => {
              const Icon = NOTIF_ICONS[n.type] || Bell
              return (
                <button
                  key={n.id}
                  data-dropdown-close
                  onClick={() => {
                    go(n)
                    close()
                  }}
                  className={cn(
                    'flex w-full items-start gap-3 border-b border-ink-50 px-4 py-3 text-left transition hover:bg-ink-50',
                    !n.read && 'bg-blue-50/30',
                  )}
                >
                  <span className={cn('mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg', NOTIF_TONES[n.type] || NOTIF_TONES.system)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[12.5px] font-semibold text-ink-800">{n.title}</span>
                      {!n.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-[11.5px] leading-relaxed text-ink-500">{n.body}</span>
                    <span className="mt-1 block text-[10.5px] text-ink-400">{relativeTime(n.at)}</span>
                  </span>
                </button>
              )
            })}
          </div>
          <button
            data-dropdown-close
            onClick={() => {
              navigate(scope === 'admin' ? '/admin/notificaciones' : `${rolePath}/notificaciones`)
              close()
            }}
            className="w-full border-t border-ink-100 py-2.5 text-center text-[11.5px] font-semibold text-ink-600 transition hover:bg-ink-50 hover:text-ink-900"
          >
            Ver todas las notificaciones
          </button>
        </>
      )}
    </Dropdown>
  )
}

export function LanguageSwitch({ light = false }) {
  const { settings, updateSettings, toast } = useApp()
  const locale = settings.locale || 'es'
  return (
    <div className={cn('flex items-center rounded-lg border p-0.5 text-[10.5px] font-bold', light ? 'border-white/15 bg-white/10' : 'border-ink-200 bg-ink-50')}>
      {['es', 'en'].map((lang) => (
        <button
          key={lang}
          onClick={() => {
            updateSettings({ locale: lang })
            toast(lang === 'es' ? 'Interfaz en español' : 'Interface switched to English', 'info')
          }}
          className={cn(
            'rounded-md px-1.5 py-1 uppercase transition',
            locale === lang
              ? light ? 'bg-white text-navy-950' : 'bg-white text-ink-900 shadow-sm'
              : light ? 'text-white/60 hover:text-white' : 'text-ink-400 hover:text-ink-700',
          )}
        >
          {lang}
        </button>
      ))}
    </div>
  )
}

export function DemoBadge({ compact = false, light = false }) {
  if (compact) {
    return (
      <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold', light ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-emerald-200 bg-emerald-50 text-emerald-700')}>
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
        </span>
        DEMO
      </span>
    )
  }
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10.5px] font-bold', light ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-emerald-200 bg-emerald-50 text-emerald-700')}>
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
      </span>
      Modo demo · datos locales
    </span>
  )
}

export function RoleSwitcher({ compact = false }) {
  const { session, setRole, customers, drivers } = useApp()
  const navigate = useNavigate()
  const current = session.role || 'admin'
  const roles = [
    { id: 'customer', label: 'Cliente', desc: 'Reservar y seguir viajes', icon: UserRound, path: '/cliente', color: 'bg-blue-50 text-blue-600' },
    { id: 'driver', label: 'Conductor', desc: 'Gestionar viajes y ganancias', icon: Car, path: '/conductor', color: 'bg-emerald-50 text-emerald-600' },
    { id: 'admin', label: 'Administrador', desc: 'Operaciones y negocio', icon: ShieldCheck, path: '/admin', color: 'bg-violet-50 text-violet-600' },
  ]
  const active = roles.find((r) => r.id === current) || roles[2]
  const displayName =
    current === 'customer'
      ? customers.find((c) => c.id === session.customerId)?.name || 'Lucía Fernández'
      : current === 'driver'
        ? drivers.find((d) => d.id === session.driverId)?.name || 'Carlos Mendoza'
        : 'Admin Demo'

  const switchRole = (role) => {
    setRole(role.id)
    navigate(role.path)
  }

  return (
    <Dropdown
      width="w-[300px]"
      trigger={({ toggle, open }) => (
        <button
          onClick={toggle}
          className={cn(
            'flex items-center gap-2 rounded-xl border border-ink-200 bg-white py-1 pl-1 pr-2 transition hover:border-ink-300 hover:bg-ink-50',
            compact && 'border-transparent bg-transparent pl-0 pr-0 hover:bg-transparent',
          )}
          aria-label="Cambiar de interfaz"
        >
          <Avatar name={displayName} size={compact ? 32 : 30} />
          <span className={cn('hidden text-left sm:block', compact && 'hidden')}>
            <span className="block text-[11.5px] font-bold leading-tight text-ink-800">{displayName}</span>
            <span className="flex items-center gap-1 text-[9.5px] font-semibold uppercase tracking-wider text-ink-400">
              {active.label}
            </span>
          </span>
          <ChevronDown className={cn('h-3.5 w-3.5 text-ink-400 transition', open && 'rotate-180')} />
        </button>
      )}
    >
      {({ close }) => (
        <>
          <div className="border-b border-ink-100 px-3.5 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Ver como</p>
          </div>
          <div className="p-1.5">
            {roles.map((role) => {
              const Icon = role.icon
              const isActive = role.id === current
              return (
                <button
                  key={role.id}
                  data-dropdown-close
                  onClick={() => {
                    switchRole(role)
                    close()
                  }}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-ink-50',
                    isActive && 'bg-ink-50',
                  )}
                >
                  <span className={cn('grid h-8 w-8 place-items-center rounded-lg', role.color)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-semibold text-ink-800">{role.label}</span>
                    <span className="block truncate text-[10.5px] text-ink-400">{role.desc}</span>
                  </span>
                  {isActive && <Check className="h-4 w-4 text-brand-600" />}
                </button>
              )
            })}
          </div>
          <div className="border-t border-ink-100 p-1.5">
            <button
              data-dropdown-close
              onClick={() => {
                navigate('/')
                close()
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[11.5px] font-medium text-ink-500 hover:bg-ink-50 hover:text-ink-800"
            >
              <Globe2 className="h-3.5 w-3.5" /> Volver a la web pública
            </button>
          </div>
        </>
      )}
    </Dropdown>
  )
}

export function HelpButton() {
  const { setTourOpen, toast } = useApp()
  return (
    <div className="flex items-center">
      <IconButton icon={HelpCircle} label="Tour guiado" onClick={() => setTourOpen(true)} />
    </div>
  )
}

export function SidebarUser({ onNavigate }) {
  const { session, logout, toast } = useApp()
  const navigate = useNavigate()
  return (
    <div className="border-t border-white/10 p-3">
      <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] p-2.5">
        <Avatar name="Admin Demo" size={34} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-semibold text-white">Admin Demo</p>
          <p className="truncate text-[10px] text-white/40">Super Admin · {session.role}</p>
        </div>
        <button
          onClick={() => {
            logout()
            toast('Sesión demo cerrada. Puedes volver a entrar cuando quieras.', 'info')
            navigate('/')
          }}
          className="rounded-lg p-1.5 text-white/40 transition hover:bg-white/10 hover:text-white"
          aria-label="Cerrar sesión"
          title="Salir"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

export function UserMenu({ role = 'customer' }) {
  const { session, customers, drivers, logout, toast } = useApp()
  const navigate = useNavigate()
  const name =
    role === 'driver'
      ? drivers.find((d) => d.id === session.driverId)?.name
      : customers.find((c) => c.id === session.customerId)?.name
  const base = role === 'driver' ? '/conductor' : '/cliente'
  return (
    <Dropdown
      width="w-56"
      trigger={({ toggle }) => (
        <button onClick={toggle} className="flex items-center gap-2 rounded-full transition hover:opacity-90" aria-label="Menú de usuario">
          <Avatar name={name || 'Lucía Fernández'} size={34} />
          <ChevronDown className="hidden h-3.5 w-3.5 text-ink-400 sm:block" />
        </button>
      )}
    >
      {({ close }) => (
        <>
          <div className="border-b border-ink-100 px-3.5 py-3">
            <p className="text-[12.5px] font-bold text-ink-900">{name || 'Usuario demo'}</p>
            <p className="text-[10.5px] text-ink-400">Cuenta demo · {role === 'driver' ? 'Conductor' : 'Cliente'}</p>
          </div>
          <div className="p-1.5">
            {[
              { label: 'Mi perfil', icon: UserRound, path: `${base}/perfil` },
              { label: role === 'driver' ? 'Documentación' : 'Verificación', icon: ShieldCheck, path: `${base}/verificacion` },
              { label: 'Notificaciones', icon: Bell, path: `${base}/notificaciones` },
              { label: 'Ayuda', icon: LifeBuoy, path: `${base}/soporte` },
            ].map((item) => (
              <button
                key={item.path}
                data-dropdown-close
                onClick={() => {
                  navigate(item.path)
                  close()
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-medium text-ink-600 transition hover:bg-ink-50 hover:text-ink-900"
              >
                <item.icon className="h-4 w-4 text-ink-400" /> {item.label}
              </button>
            ))}
            <div className="my-1 h-px bg-ink-100" />
            <button
              data-dropdown-close
              onClick={() => {
                logout()
                toast('Has salido de la sesión demo.', 'info')
                navigate('/')
                close()
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] font-medium text-red-600 transition hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" /> Salir de la demo
            </button>
          </div>
        </>
      )}
    </Dropdown>
  )
}

export function MobileHeaderButton({ onClick }) {
  return <IconButton icon={Menu} label="Abrir menú" onClick={onClick} />
}
