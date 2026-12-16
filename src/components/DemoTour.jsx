import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Car,
  CheckCircle2,
  MapPinned,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { cn } from '../lib/utils'
import { Button } from './ui'

const STEPS = [
  {
    title: 'Tres experiencias, un solo producto',
    text: 'MOVEGO conecta clientes, conductores y operaciones. Desde cualquier pantalla puedes cambiar de interfaz con el selector “Ver como”.',
    icon: Sparkles,
    color: 'from-brand-600 to-blue-400',
    route: '/admin',
    action: 'Descubrir el panel',
  },
  {
    title: 'El cliente pide un viaje en segundos',
    text: 'Selecciona origen y destino, compara categorías con tarifas estimadas, reserva y sigue al conductor en el mapa.',
    icon: UserRound,
    color: 'from-teal-600 to-emerald-400',
    route: '/cliente',
    action: 'Probar la reserva',
  },
  {
    title: 'El conductor recibe y gestiona el viaje',
    text: 'Conéctate, acepta la solicitud, llega al punto de recogida, inicia la ruta simulada y completa el viaje para actualizar sus ganancias.',
    icon: Car,
    color: 'from-amber-500 to-orange-400',
    route: '/conductor',
    action: 'Abrir app conductor',
  },
  {
    title: 'Operaciones en tiempo real',
    text: 'El panel administrativo centraliza reservas, vehículos, pagos, verificaciones, incidencias y el mapa de seguimiento.',
    icon: ShieldCheck,
    color: 'from-violet-600 to-fuchsia-400',
    route: '/admin',
    action: 'Ver administración',
  },
  {
    title: 'GPS, grabación y confianza',
    text: 'Simula el movimiento de los vehículos, revisa grabaciones de viaje etiquetadas como demo y aprueba documentación de conductores.',
    icon: MapPinned,
    color: 'from-rose-500 to-pink-400',
    route: '/admin/gps',
    action: 'Ver GPS simulado',
  },
]

export default function DemoTour() {
  const { tourOpen, setTourOpen, markTourSeen } = useApp()
  const [step, setStep] = useState(0)
  const navigate = useNavigate()
  if (!tourOpen) return null
  const current = STEPS[step]
  const Icon = current.icon
  const finish = () => {
    markTourSeen()
    setTourOpen(false)
  }
  const go = () => {
    if (step === STEPS.length - 1) {
      finish()
      return
    }
    setStep((s) => s + 1)
  }
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-navy-950/55 backdrop-blur-[3px]" onClick={finish} />
      <div className="relative w-full max-w-lg animate-rise-in overflow-hidden rounded-3xl bg-white shadow-lift">
        <div className={cn('relative overflow-hidden bg-gradient-to-br p-6 text-white', current.color)}>
          <div className="absolute -right-8 -top-10 h-40 w-40 rounded-full border border-white/20" />
          <div className="absolute -bottom-14 right-12 h-32 w-32 rounded-full bg-white/10" />
          <button onClick={finish} className="absolute right-4 top-4 rounded-lg p-1.5 text-white/70 transition hover:bg-white/15 hover:text-white" aria-label="Cerrar tour">
            <X className="h-4 w-4" />
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] backdrop-blur">
            Tour guiado · {step + 1}/{STEPS.length}
          </span>
          <Icon className="mt-5 h-8 w-8" />
          <h2 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight">{current.title}</h2>
        </div>
        <div className="p-6">
          <p className="text-[13px] leading-relaxed text-ink-600">{current.text}</p>
          <div className="mt-4 flex gap-1.5">
            {STEPS.map((s, i) => (
              <button
                key={s.title}
                onClick={() => setStep(i)}
                aria-label={`Paso ${i + 1}`}
                className={cn('h-1.5 rounded-full transition-all', i === step ? 'w-7 bg-brand-600' : 'w-3 bg-ink-200 hover:bg-ink-300')}
              />
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {step > 0 && (
                <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => setStep((s) => s - 1)}>
                  Atrás
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={finish}>
                Saltar tour
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  navigate(current.route)
                  finish()
                }}
              >
                {current.action}
              </Button>
              <Button size="sm" iconRight={step === STEPS.length - 1 ? CheckCircle2 : ArrowRight} onClick={go}>
                {step === STEPS.length - 1 ? 'Terminar' : 'Siguiente'}
              </Button>
            </div>
          </div>
          <p className="mt-3 text-center text-[10px] text-ink-400">
            Prototipo con datos simulados. Nada se envía a un servidor.
          </p>
        </div>
      </div>
    </div>
  )
}
