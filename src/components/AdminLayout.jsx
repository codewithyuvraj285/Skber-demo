import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Car,
  CarFront,
  CalendarCheck,
  Route,
  MapPinned,
  Wallet,
  HandCoins,
  Video,
  BadgeCheck,
  ShieldCheck,
  FileBadge,
  Handshake,
  LifeBuoy,
  Wrench,
  ChartNoAxesCombined,
  Bell,
  KeyRound,
  Settings,
  BriefcaseBusiness,
  ChevronsLeft,
  ChevronsRight,
  Menu,
  X,
  Search,
  ArrowUpRight,
  Sparkles,
  ChevronRight,
  Command,
  CornerDownLeft,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { cn } from '../lib/utils'
import { translate } from '../lib/i18n'
import { Brand } from './Brand'
import {
  DemoBadge,
  HelpButton,
  LanguageSwitch,
  NotificationMenu,
  RoleSwitcher,
  SidebarUser,
} from './Navigation'
import { Avatar, Badge, Kbd, Modal } from './ui'

const NAV = [
  {
    section: 'Resumen',
    key: 'nav.overview',
    items: [{ to: '/admin', label: 'Panel general', key: 'nav.dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    section: 'Operaciones',
    key: 'nav.operations',
    items: [
      { to: '/admin/clientes', label: 'Clientes', key: 'nav.customers', icon: Users },
      { to: '/admin/conductores', label: 'Conductores', key: 'nav.drivers', icon: Car },
      { to: '/admin/vehiculos', label: 'Vehículos', key: 'nav.vehicles', icon: CarFront },
      { to: '/admin/reservas', label: 'Reservas', key: 'nav.bookings', icon: CalendarCheck },
      { to: '/admin/viajes', label: 'Viajes', key: 'nav.trips', icon: Route },
      { to: '/admin/gps', label: 'Seguimiento GPS', key: 'nav.gps', icon: MapPinned, badge: 'Live' },
    ],
  },
  {
    section: 'Finanzas',
    key: 'nav.finance',
    items: [
      { to: '/admin/pagos', label: 'Pagos', key: 'nav.payments', icon: Wallet },
      { to: '/admin/cobros', label: 'Cobros', key: 'nav.collections', icon: HandCoins },
      { to: '/admin/patrocinadores', label: 'Patrocinadores', key: 'nav.sponsors', icon: Handshake },
    ],
  },
  {
    section: 'Confianza y seguridad',
    key: 'nav.quality',
    items: [
      { to: '/admin/grabaciones', label: 'Grabaciones', key: 'nav.recordings', icon: Video },
      { to: '/admin/verificacion', label: 'Verificación', key: 'nav.verification', icon: BadgeCheck },
      { to: '/admin/seguros', label: 'Seguros', key: 'nav.insurance', icon: ShieldCheck },
      { to: '/admin/permisos-legales', label: 'Permisos legales', key: 'nav.permits', icon: FileBadge },
    ],
  },
  {
    section: 'Crecimiento',
    key: 'nav.growth',
    items: [
      { to: '/admin/reportes', label: 'Informes', key: 'nav.reports', icon: ChartNoAxesCombined },
      { to: '/admin/profesionales', label: 'Directorio profesional', key: 'nav.professionals', icon: BriefcaseBusiness },
    ],
  },
  {
    section: 'Soporte',
    key: 'nav.supportGroup',
    items: [
      { to: '/admin/soporte', label: 'Atención al cliente', key: 'nav.support', icon: LifeBuoy },
      { to: '/admin/soporte-tecnico', label: 'Soporte técnico', key: 'nav.tech', icon: Wrench },
    ],
  },
  {
    section: 'Sistema',
    key: 'nav.system',
    items: [
      { to: '/admin/notificaciones', label: 'Notificaciones', key: 'nav.notifications', icon: Bell },
      { to: '/admin/roles', label: 'Roles y permisos', key: 'nav.roles', icon: KeyRound },
      { to: '/admin/ajustes', label: 'Ajustes', key: 'nav.settings', icon: Settings },
    ],
  },
]

const FLAT_NAV = NAV.flatMap((s) => s.items)

function GlobalSearch({ mobile = false, onClose }) {
  const { customers, drivers, vehicles, bookings } = useApp()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const q = query.trim().toLowerCase()
  const results = useMemo(() => {
    if (!q) return []
    const out = []
    customers
      .filter((c) => `${c.name} ${c.email} ${c.id}`.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((c) => out.push({ id: c.id, label: c.name, sub: `Cliente · ${c.id}`, icon: Users, path: `/admin/clientes?q=${encodeURIComponent(c.name)}` }))
    drivers
      .filter((d) => `${d.name} ${d.email} ${d.id}`.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((d) => out.push({ id: d.id, label: d.name, sub: `Conductor · ${d.id}`, icon: Car, path: `/admin/conductores?q=${encodeURIComponent(d.name)}` }))
    bookings
      .filter((b) => `${b.id} ${b.from?.name} ${b.to?.name}`.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((b) => out.push({ id: b.id, label: b.id, sub: `${b.from?.name} → ${b.to?.name}`, icon: Route, path: `/admin/reservas?q=${encodeURIComponent(b.id)}` }))
    vehicles
      .filter((v) => `${v.plate} ${v.make} ${v.model}`.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((v) => out.push({ id: v.id, label: v.plate, sub: `${v.make} ${v.model}`, icon: CarFront, path: `/admin/vehiculos?q=${encodeURIComponent(v.plate)}` }))
    return out.slice(0, 8)
  }, [q, customers, drivers, vehicles, bookings])

  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          autoFocus={mobile}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar en toda la plataforma…"
          className="input !h-10 !rounded-xl !border-ink-200 !bg-ink-50/70 !pl-9 !pr-12 text-[12.5px] focus:!bg-white"
        />
        <span className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center gap-1 sm:flex">
          <Kbd><Command className="inline h-2.5 w-2.5" /> K</Kbd>
        </span>
      </div>
      {query.trim() && (
        <div className="absolute left-0 right-0 top-11 z-[60] max-h-80 animate-rise-in overflow-y-auto rounded-2xl border border-ink-200 bg-white p-1.5 shadow-lift">
          {results.length === 0 ? (
            <p className="px-3 py-6 text-center text-[12px] text-ink-400">Sin resultados para “{query}”</p>
          ) : (
            results.map((r) => (
              <button
                key={`${r.id}-${r.path}`}
                onClick={() => {
                  navigate(r.path)
                  setQuery('')
                  onClose?.()
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-ink-50"
              >
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-100 text-ink-500">
                  <r.icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-semibold text-ink-800">{r.label}</span>
                  <span className="block truncate text-[10.5px] text-ink-400">{r.sub}</span>
                </span>
                <CornerDownLeft className="h-3.5 w-3.5 text-ink-300" />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export default function AdminLayout() {
  const { session, onboarding, setTourOpen, settings } = useApp()
  const t = (key) => translate(settings.locale || 'es', key)
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('movego.sidebar') === 'collapsed')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileSearch, setMobileSearch] = useState(false)
  const searchRef = useRef(null)

  const toggleCollapsed = () => {
    setCollapsed((v) => {
      localStorage.setItem('movego.sidebar', v ? 'expanded' : 'collapsed')
      return !v
    })
  }

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  // Guided tour on the very first visit to the admin area.
  useEffect(() => {
    if (onboarding?.seenTour) return undefined
    const t = window.setTimeout(() => setTourOpen(true), 900)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        document.querySelector('#global-search-input')?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const currentItem = FLAT_NAV.find(
    (item) => item.to === location.pathname || (item.to !== '/admin' && location.pathname.startsWith(item.to)),
  )
  const pageTitle = currentItem?.key ? t(currentItem.key) : 'Administración'
  const pageSubtitle = t(
    NAV.find((s) => s.items.some((i) => i.to === currentItem?.to))?.key || 'nav.overview',
  )

  return (
    <div className="min-h-screen bg-ink-50">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden flex-col bg-navy-950 text-white transition-[width] duration-300 lg:flex',
          collapsed ? 'w-[84px]' : 'w-[264px]',
        )}
      >
        <div className={cn('flex h-[68px] shrink-0 items-center border-b border-white/[0.07]', collapsed ? 'justify-center px-3' : 'justify-between px-5')}>
          <button onClick={() => navigate('/admin')} className="flex items-center">
            <Brand light size={32} compact={collapsed} />
          </button>
          {!collapsed && <Badge tone="blue" className="!border-brand-400/20 !bg-brand-400/10 !text-brand-200">DEMO</Badge>}
        </div>

        {!collapsed && (
          <div className="mx-3 mt-3 rounded-xl border border-white/[0.07] bg-gradient-to-br from-brand-600/20 to-transparent p-3">
            <div className="flex items-center gap-2 text-brand-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span className="text-[10px] font-bold uppercase tracking-[0.13em]">Prototipo interactivo</span>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-white/45">
              Datos simulados guardados en este navegador. Explora todo sin configurar nada.
            </p>
          </div>
        )}

        <nav className="mt-3 flex-1 overflow-y-auto overflow-x-hidden px-2.5 pb-4">
          {NAV.map((section) => (
            <div key={section.section} className="mb-3">
              {!collapsed && (
                <p className="mb-1 px-3 pt-2 text-[9.5px] font-bold uppercase tracking-[0.16em] text-white/30">
                  {t(section.key)}
                </p>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    title={collapsed ? t(item.key) : undefined}
                    className={({ isActive }) =>
                      cn('nav-link group relative', isActive && 'nav-link-active', collapsed && 'justify-center px-0')
                    }
                  >
                    <item.icon className="h-[18px] w-[18px] shrink-0 opacity-80" />
                    {!collapsed && (
                      <>
                        <span className="flex-1 truncate">{t(item.key)}</span>
                        {item.badge && (
                          <span className="rounded bg-emerald-400/15 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide text-emerald-300">
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                    {collapsed && item.badge && (
                      <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <SidebarUser />
        <button
          onClick={toggleCollapsed}
          className="absolute -right-3 top-[84px] hidden h-6 w-6 place-items-center rounded-full border border-ink-200 bg-white text-ink-500 shadow-md transition hover:text-ink-900 lg:grid"
          aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
        >
          {collapsed ? <ChevronsRight className="h-3 w-3" /> : <ChevronsLeft className="h-3 w-3" />}
        </button>
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[286px] animate-slide-in-right flex-col bg-navy-950 text-white [animation-name:none]">
            <div className="flex h-[68px] items-center justify-between border-b border-white/[0.07] px-4">
              <Brand light size={30} />
              <button onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-2.5 py-3">
              {NAV.map((section) => (
                <div key={section.section} className="mb-3">
                  <p className="mb-1 px-3 pt-2 text-[9.5px] font-bold uppercase tracking-[0.16em] text-white/30">
                    {t(section.key)}
                  </p>
                  {section.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) => cn('nav-link', isActive && 'nav-link-active')}
                    >
                      <item.icon className="h-[18px] w-[18px] opacity-80" />
                      <span className="flex-1">{t(item.key)}</span>
                      {item.badge && (
                        <span className="rounded bg-emerald-400/15 px-1.5 py-0.5 text-[8.5px] font-bold uppercase text-emerald-300">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  ))}
                </div>
              ))}
            </nav>
            <SidebarUser />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className={cn('transition-[padding] duration-300', collapsed ? 'lg:pl-[84px]' : 'lg:pl-[264px]')}>
        <header className="sticky top-0 z-30 flex h-[68px] items-center gap-3 border-b border-ink-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6">
          <button
            className="icon-btn -ml-1 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menú"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="hidden min-w-0 items-center gap-2 text-[12px] sm:flex">
            <span className="font-medium text-ink-400">Administración</span>
            <ChevronRight className="h-3 w-3 text-ink-300" />
            <span className="truncate font-semibold text-ink-800">{pageTitle}</span>
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:hidden">
            <span className="truncate text-[13px] font-bold text-ink-900">{pageTitle}</span>
          </div>

          <div id="global-search-input" className="ml-auto hidden w-full max-w-[340px] xl:block">
            <GlobalSearch />
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1.5 xl:ml-2">
            <button
              className="icon-btn xl:hidden"
              onClick={() => setMobileSearch(true)}
              aria-label="Buscar"
            >
              <Search className="h-[19px] w-[19px]" />
            </button>
            <div className="hidden md:block">
              <DemoBadge />
            </div>
            <div className="hidden sm:block">
              <LanguageSwitch />
            </div>
            <HelpButton />
            <NotificationMenu scope="admin" />
            <div className="mx-1 hidden h-6 w-px bg-ink-200 sm:block" />
            <RoleSwitcher />
          </div>
        </header>

        {settings.locale === 'en' && (
          <div className="border-b border-brand-100 bg-brand-50/80 px-4 py-1.5 text-center text-[10px] font-medium text-brand-800">
            {t('shell.englishNotice')}
          </div>
        )}

        <main className="mx-auto max-w-[1560px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
          <Outlet />
        </main>

        <footer className="mx-auto flex max-w-[1560px] flex-col items-center justify-between gap-2 px-6 pb-6 pt-2 text-[10.5px] text-ink-400 sm:flex-row">
          <p>© 2026 {settings.brandName} · Prototipo de demostración. Todos los datos son ficticios.</p>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> LocalStorage activo</span>
            <span>v1.0.0 · demo</span>
          </div>
        </footer>
      </div>

      <Modal open={mobileSearch} onClose={() => setMobileSearch(false)} title="Búsqueda global" size="sm">
        <GlobalSearch mobile onClose={() => setMobileSearch(false)} />
        <div className="mt-4 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Accesos rápidos</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Reservas', path: '/admin/reservas' },
              { label: 'GPS en vivo', path: '/admin/gps' },
              { label: 'Verificación', path: '/admin/verificacion' },
              { label: 'Pagos', path: '/admin/pagos' },
            ].map((s) => (
              <button
                key={s.path}
                onClick={() => {
                  navigate(s.path)
                  setMobileSearch(false)
                }}
                className="flex items-center justify-between rounded-xl border border-ink-200 px-3 py-2 text-[12px] font-semibold text-ink-700 hover:bg-ink-50"
              >
                {s.label} <ArrowUpRight className="h-3.5 w-3.5 text-ink-400" />
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  )
}
