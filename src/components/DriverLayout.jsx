import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BadgeCheck,
  Car,
  Home,
  LifeBuoy,
  Route,
  UserRound,
  Wallet,
  Circle,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { cn } from '../lib/utils'
import { translate } from '../lib/i18n'
import { Brand } from './Brand'
import { DemoBadge, HelpButton, LanguageSwitch, NotificationMenu, RoleSwitcher } from './Navigation'
import { Badge } from './ui'

const NAV = [
  { to: '/conductor', label: 'Panel', key: 'shell.driverPanel', icon: Home, end: true },
  { to: '/conductor/viajes', label: 'Viajes', key: 'nav.trips', icon: Route },
  { to: '/conductor/ganancias', label: 'Ganancias', key: 'shell.earnings', icon: Wallet },
  { to: '/conductor/verificacion', label: 'Documentos', key: 'shell.documents', icon: BadgeCheck },
  { to: '/conductor/perfil', label: 'Perfil', key: 'shell.profile', icon: UserRound },
]

export default function DriverLayout() {
  const { session, drivers, settings } = useApp()
  const navigate = useNavigate()
  const driver = drivers.find((d) => d.id === session.driverId) || drivers[0]
  const t = (key) => translate(settings.locale || 'es', key)

  return (
    <div className="min-h-screen bg-[#f5f7fa]">
      <header className="sticky top-0 z-40 border-b border-ink-200/70 bg-white/92 backdrop-blur-lg">
        <div className="mx-auto flex h-[64px] max-w-[1200px] items-center gap-4 px-4 sm:h-[68px] sm:px-6">
          <button onClick={() => navigate('/conductor')} className="flex items-center gap-2" aria-label="Panel del conductor">
            <Brand size={32} />
            <span className="hidden rounded-md bg-emerald-50 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-emerald-700 sm:inline">
              Driver
            </span>
          </button>

          <nav className="ml-2 hidden items-center gap-0.5 lg:flex">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-xl px-3 py-2 text-[12px] font-semibold transition',
                    isActive ? 'bg-ink-100 text-ink-900' : 'text-ink-500 hover:bg-ink-50 hover:text-ink-800',
                  )
                }
              >
                {t(item.key)}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
            <span
              className={cn(
                'mr-1 hidden items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-bold sm:inline-flex',
                driver?.status === 'offline'
                  ? 'border-ink-200 bg-ink-50 text-ink-500'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700',
              )}
            >
              <span className={cn('h-1.5 w-1.5 rounded-full', driver?.status === 'offline' ? 'bg-ink-400' : 'bg-emerald-500')} />
              {driver?.status === 'offline' ? 'Desconectado' : driver?.status === 'on_trip' ? 'En viaje' : 'Disponible'}
            </span>
            <div className="hidden md:block"><LanguageSwitch /></div>
            <div className="hidden md:block"><HelpButton /></div>
            <NotificationMenu scope="driver" />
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

      <main className="mx-auto max-w-[1200px] px-4 pb-28 pt-5 sm:px-6 sm:pt-7 lg:pb-12">
        <Outlet />
      </main>

      <footer className="mx-auto hidden max-w-[1200px] items-center justify-between gap-4 px-6 pb-8 text-[10.5px] text-ink-400 lg:flex">
        <p>© 2026 MOVEGO · App del conductor (demo). GPS, cámara y pagos simulados.</p>
        <span className="inline-flex items-center gap-1"><Circle className="h-2 w-2 fill-emerald-500 text-emerald-500" /> Datos guardados en este navegador</span>
      </footer>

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
                  isActive ? 'text-emerald-700' : 'text-ink-400',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className={cn('grid h-7 w-9 place-items-center rounded-lg', isActive && 'bg-emerald-50')}>
                    <item.icon className="h-[18px] w-[18px]" />
                  </span>
                  {t(item.key)}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
