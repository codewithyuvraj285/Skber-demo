import { useMemo, useState } from 'react'
import {
  BadgeCheck,
  CalendarCheck,
  Car,
  CarFront,
  Check,
  ChevronRight,
  Download,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  ShieldCheck,
  Users,
  Wallet,
  Handshake,
  ChartNoAxesCombined,
  Settings,
  ToggleLeft,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { cn, downloadCSV } from '../../lib/utils'
import {
  Badge,
  Button,
  Drawer,
  PageHeader,
  SearchInput,
  StatCard,
  Toggle,
} from '../../components/ui'

const PERMISSIONS = [
  { key: 'dashboard', label: 'Panel general', icon: LayoutDashboard },
  { key: 'customers', label: 'Clientes', icon: Users },
  { key: 'drivers', label: 'Conductores', icon: Car },
  { key: 'vehicles', label: 'Vehículos', icon: CarFront },
  { key: 'bookings', label: 'Reservas y viajes', icon: CalendarCheck },
  { key: 'payments', label: 'Pagos y cobros', icon: Wallet },
  { key: 'support', label: 'Soporte', icon: LifeBuoy },
  { key: 'verification', label: 'Verificación', icon: BadgeCheck },
  { key: 'sponsors', label: 'Patrocinadores', icon: Handshake },
  { key: 'reports', label: 'Informes', icon: ChartNoAxesCombined },
  { key: 'roles', label: 'Roles y permisos', icon: KeyRound },
  { key: 'settings', label: 'Ajustes', icon: Settings },
]

const ROLE_TONE = {
  blue: 'from-blue-600 to-indigo-800',
  indigo: 'from-indigo-600 to-violet-800',
  green: 'from-emerald-600 to-teal-800',
  violet: 'from-violet-600 to-purple-800',
  amber: 'from-amber-500 to-orange-700',
  teal: 'from-teal-600 to-cyan-800',
  slate: 'from-slate-600 to-slate-800',
}

export default function AdminRoles() {
  const { roles, togglePermission, toast } = useApp()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)

  const filtered = useMemo(
    () =>
      roles.filter((r) =>
        `${r.name} ${r.description}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [roles, query],
  )

  const current = selected ? roles.find((r) => r.id === selected) : null

  const totalPermissions = roles.reduce(
    (s, r) => s + Object.values(r.permissions).filter(Boolean).length,
    0,
  )
  const totalMembers = roles.reduce((s, r) => s + (r.members || 0), 0)
  const fullAccess = roles.filter((r) => Object.values(r.permissions).every(Boolean)).length

  const exportCsv = () => {
    downloadCSV('movego-roles-permisos.csv', [
      ['MOVEGO · Roles y permisos (DEMO)'],
      [],
      ['Rol', 'Descripción', 'Miembros', ...PERMISSIONS.map((p) => p.label)],
      ...roles.map((r) => [
        r.name,
        r.description,
        r.members,
        ...PERMISSIONS.map((p) => (r.permissions[p.key] ? 'Sí' : 'No')),
      ]),
      [],
      ['Configuración de demostración sin efecto en un backend real.'],
    ])
    toast('Matriz de permisos exportada.', 'success')
  }

  const setAll = (role, value) => {
    PERMISSIONS.forEach((p) => {
      if (!!role.permissions[p.key] !== value) togglePermission(role.id, p.key)
    })
    toast(value ? 'Todos los permisos concedidos.' : 'Todos los permisos revocados.', 'info', role.name)
  }

  return (
    <div>
      <PageHeader
        title="Roles y permisos"
        subtitle="Control de acceso por perfil de equipo. Los cambios se aplican solo a esta demo local."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar matriz</Button>
            <Badge tone="slate" dot>{roles.length} roles configurados</Badge>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Roles" value={roles.length} icon={KeyRound} tone="brand" sub={`${fullAccess} con acceso total`} />
        <StatCard label="Miembros del equipo" value={totalMembers} icon={Users} tone="violet" sub="Cuentas simuladas" />
        <StatCard label="Permisos activos" value={totalPermissions} icon={ShieldCheck} tone="green" sub="Suma de todos los roles" />
        <StatCard label="Permisos definidos" value={PERMISSIONS.length} icon={Lock} tone="amber" sub="Módulos protegidos" />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-ink-500">Selecciona un rol para revisar o ajustar sus permisos.</p>
        <SearchInput value={query} onChange={setQuery} placeholder="Buscar rol…" className="sm:w-64" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((role) => {
          const allowed = Object.values(role.permissions).filter(Boolean).length
          const percent = Math.round((allowed / PERMISSIONS.length) * 100)
          return (
            <button
              key={role.id}
              onClick={() => setSelected(role.id)}
              className="card group overflow-hidden text-left transition hover:-translate-y-0.5 hover:border-ink-300 hover:shadow-lift"
            >
              <div className={cn('bg-gradient-to-br p-4 text-white', ROLE_TONE[role.color] || ROLE_TONE.slate)}>
                <div className="flex items-start justify-between">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15"><KeyRound className="h-4 w-4" /></span>
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9.5px] font-bold">{role.members} {role.members === 1 ? 'miembro' : 'miembros'}</span>
                </div>
                <p className="mt-3 text-[15px] font-extrabold">{role.name}</p>
                <p className="text-[10px] text-white/60">{role.id}</p>
              </div>
              <div className="p-4">
                <p className="line-clamp-2 min-h-[32px] text-[10.5px] leading-relaxed text-ink-500">{role.description}</p>
                <div className="mt-3 flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-ink-600">{allowed} / {PERMISSIONS.length} permisos</span>
                  <span className="font-bold text-ink-800">{percent} %</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <div
                    className={cn('h-full rounded-full', percent >= 80 ? 'bg-emerald-500' : percent >= 50 ? 'bg-brand-500' : 'bg-amber-500')}
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {PERMISSIONS.filter((p) => role.permissions[p.key]).slice(0, 4).map((p) => (
                    <span key={p.key} className="rounded bg-ink-100 px-1.5 py-0.5 text-[8.5px] font-medium text-ink-600">{p.label}</span>
                  ))}
                  {allowed > 4 && <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[8.5px] text-ink-400">+{allowed - 4}</span>}
                </div>
                <span className="mt-3 flex items-center justify-end text-[10px] font-semibold text-brand-600">
                  Gestionar permisos <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          )
        })}
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current?.name}
        subtitle={current ? `${current.description}` : ''}
        width="max-w-xl"
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" icon={ToggleLeft} onClick={() => setAll(current, false)}>Revocar todo</Button>
              <Button variant="success" size="sm" icon={Check} onClick={() => setAll(current, true)}>Conceder todo</Button>
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className={cn('rounded-2xl bg-gradient-to-br p-5 text-white', ROLE_TONE[current.color] || ROLE_TONE.slate)}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">Rol de plataforma</p>
                  <p className="mt-1 text-[22px] font-extrabold">{current.name}</p>
                </div>
                <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold">{current.members} miembros</span>
              </div>
              <p className="mt-2 text-[10.5px] leading-relaxed text-white/70">{current.description}</p>
            </div>

            <div className="space-y-2">
              {PERMISSIONS.map((permission) => {
                const Icon = permission.icon
                const enabled = !!current.permissions[permission.key]
                return (
                  <div key={permission.key} className="flex items-center gap-3 rounded-xl border border-ink-100 p-3">
                    <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-lg', enabled ? 'bg-brand-50 text-brand-600' : 'bg-ink-100 text-ink-400')}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-[11.5px] font-semibold', enabled ? 'text-ink-800' : 'text-ink-400')}>{permission.label}</p>
                      <p className="text-[9.5px] text-ink-400">{enabled ? 'Acceso permitido' : 'Acceso restringido'}</p>
                    </div>
                    <Toggle
                      checked={enabled}
                      onChange={() => {
                        togglePermission(current.id, permission.key)
                      }}
                    />
                  </div>
                )
              })}
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-ink-50 p-3 text-[10px] leading-relaxed text-ink-500">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              En esta demo los permisos solo personalizan la vista de administración. No hay autenticación real por rol ni backend que los aplique.
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
