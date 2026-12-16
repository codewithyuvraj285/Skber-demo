import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Car,
  Home,
  LifeBuoy,
  Route,
  ShieldCheck,
  UserRound,
  Wallet,
  ChevronDown,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { cn } from '../lib/utils'
import { translate } from '../lib/i18n'
import { Brand } from './Brand'
import { DemoBadge, LanguageSwitch, NotificationMenu, RoleSwitcher, HelpButton } from './Navigation'
import { Avatar } from './ui'

const NAV = [
  { to: '/cliente', label: 'Inicio', key: 'shell.home', shortKey: 'shell.home', icon: Home, end: true },
  { to: '/cliente/viajes', label: 'Mis viajes', key: 'customer.trips', shortKey: 'nav.trips', icon: Route },
  { to: '/cliente/pagos', label: 'Pagos', key: 'customer.payments', shortKey: 'customer.payments', icon: Wallet },
  { to: '/cliente/soporte', label: 'Ayuda', key: 'customer.support', shortKey: 'customer.support', icon: LifeBuoy },
  { to: '/cliente/perfil', label: 'Mi perfil', key: 'customer.profile', shortKey: 'shell.profile', icon: UserRound },
]

export default function CustomerLayout() {
  const { session, customers, settings } = useApp()
  const navigate = useNavigate()
  const customer = customers.find((c) => c.id === session.customerId) || customers[0]
  const t = (key) => translate(settings.locale || 'es', key)

  return (
    <div className="min-h-screen bg-[#f6f8fb]">
      <header className="sticky top-0 z-40 border-b border-ink-200/70 bg-white/92 backdrop-blur-lg">
        <div className="mx-auto flex h-[64px] max-w-[1320px] items-center gap-4 px-4 sm:h-[68px] sm:px-6 lg:px-8">
          <button onClick={() => navigate('/cliente')} aria-label="Inicio MOVEGO">
            <Brand size={32} />
          </button>

          <nav className="ml-4 hidden items-center gap-1 rounded-full border border-ink-100 bg-ink-50/70 p-1 lg:flex">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-semibold transition',
                    isActive ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-800',
                  )
                }
              >
                <item.icon className="h-3.5 w-3.5" />
                {t(item.key)}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
            <div className="hidden lg:block"><DemoBadge /></div>
            <div className="hidden sm:block"><LanguageSwitch /></div>
            <div className="hidden sm:block"><HelpButton /></div>
            <NotificationMenu scope="customer" />
            <div className="mx-1 hidden h-6 w-px bg-ink-200 sm:block" />
            <RoleSwitcher compact />
          </div>
        </div>
      </header>

      {settings.locale === 'en' && (
        <div className="border-b border-brand-100 bg-brand-50/80 px-4 py-1.5 text-center text-[10px] font-medium text-brand-800">
          {t('shell.englishNotice')}
        </div>
      )}

      <main className="mx-auto max-w-[1320px] px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pb-12">
        <Outlet />
      </main>

      <footer className="mx-auto hidden max-w-[1320px] items-center justify-between gap-4 px-8 pb-8 text-[10.5px] text-ink-400 lg:flex">
        <p>© 2026 MOVEGO · Experiencia de cliente de demostración. Datos ficticios.</p>
        <div className="flex items-center gap-4">
          <span>Grabación de viaje simulada</span>
          <span className="h-1 w-1 rounded-full bg-ink-300" />
          <span>Pagos simulados</span>
        </div>
      </footer>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200/80 bg-white/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-lg lg:hidden">
        <div className="grid grid-cols-5">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 py-2.5 text-[9.5px] font-semibold transition',
                  isActive ? 'text-brand-700' : 'text-ink-400',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className={cn('grid h-7 w-9 place-items-center rounded-lg', isActive && 'bg-brand-50')}>
                    <item.icon className="h-[18px] w-[18px]" />
                  </span>
                  {t(item.shortKey || item.key)}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
