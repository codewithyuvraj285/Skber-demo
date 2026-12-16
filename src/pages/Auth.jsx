import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Car,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  MapPinned,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  Phone,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Brand, LogoMark } from '../components/Brand'
import { Button, Field, Input, Select } from '../components/ui'
import { DemoBadge, LanguageSwitch } from '../components/Navigation'
import { DEMO_ACCOUNTS } from '../lib/seed'
import { cn } from '../lib/utils'

const ROLES = [
  { id: 'customer', label: 'Cliente', icon: UserRound, path: '/cliente', desc: 'Reservar viajes y gestionar pagos' },
  { id: 'driver', label: 'Conductor', icon: Car, path: '/conductor', desc: 'Aceptar viajes y consultar ganancias' },
  { id: 'admin', label: 'Administrador', icon: ShieldCheck, path: '/admin', desc: 'Operación, finanzas y cumplimiento' },
]

function AuthVisual() {
  return (
    <div className="relative hidden overflow-hidden bg-navy-950 p-10 text-white lg:flex lg:flex-col xl:p-12">
      <div className="absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-brand-600/25 blur-3xl" />
      <div className="absolute -bottom-16 right-0 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl" />
      <div className="absolute inset-0 opacity-[0.045] [background-image:linear-gradient(rgba(255,255,255,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.5)_1px,transparent_1px)] [background-size:40px_40px]" />
      <div className="relative flex items-center justify-between">
        <Brand light size={34} />
        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-emerald-300">Demo interactiva</span>
      </div>
      <div className="relative my-auto max-w-md py-12">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-semibold text-white/60">
          <Sparkles className="h-3 w-3 text-brand-300" /> Un producto, tres experiencias
        </div>
        <h1 className="mt-5 text-[36px] font-extrabold leading-[1.08] tracking-[-0.04em] xl:text-[42px]">
          La operación completa de tu flota,{' '}
          <span className="text-brand-300">sin fricción.</span>
        </h1>
        <p className="mt-4 text-[13px] leading-relaxed text-white/50">
          Explora la reserva de un viaje, el seguimiento GPS simulado, la verificación de conductores y el control financiero desde un mismo prototipo.
        </p>
        <div className="mt-8 space-y-3">
          {[
            { icon: MapPinned, title: 'Seguimiento en vivo', text: 'Rutas simuladas, progreso y estado de la flota.' },
            { icon: ShieldCheck, title: 'Confianza operativa', text: 'Documentación, grabaciones y aprobación manual.' },
            { icon: Users, title: 'Datos compartidos', text: 'Cliente, conductor y admin sobre la misma base local.' },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/15 text-brand-300"><item.icon className="h-4 w-4" /></span>
              <div>
                <p className="text-[12px] font-semibold text-white/85">{item.title}</p>
                <p className="text-[10.5px] text-white/35">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-8 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
          <span className="h-8 w-1 rounded-full bg-emerald-400" />
          <p className="text-[10.5px] leading-relaxed text-white/45">
            Todas las acciones se guardan en tu navegador. No se envía información a ningún servidor.
          </p>
        </div>
      </div>
      <div className="relative flex items-center justify-between text-[9.5px] text-white/25">
        <span>© 2026 MOVEGO · Prototipo comercial</span>
        <span>OpenStreetMap · LocalStorage</span>
      </div>
    </div>
  )
}

export default function Auth({ mode = 'login' }) {
  const { setRole: setActiveRole, login, registerCustomer, registerDriver, toast, customers, drivers } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const initialRole = ROLES.some((r) => r.id === params.get('role')) ? params.get('role') : 'customer'
  const [role, setRole] = useState(initialRole)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    company: '',
    license: '',
    city: 'Madrid',
    terms: false,
  })
  const isLogin = mode === 'login'
  const roleInfo = ROLES.find((r) => r.id === role) || ROLES[0]
  const demo = DEMO_ACCOUNTS[role]

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setError('')
  }

  const useDemo = () => {
    setActiveRole(role)
    login(role, demo.email)
    toast(`Sesión demo iniciada como ${demo.label}.`, 'success', 'Bienvenido a MOVEGO')
    navigate(roleInfo.path)
  }

  const submit = (e) => {
    e.preventDefault()
    if (isLogin) {
      if (!form.email.trim() || !form.password.trim()) {
        setError('Introduce el correo y la contraseña. En la demo puedes usar cualquier valor.')
        return
      }
      if (!/^\S+@\S+\.\S+$/.test(form.email)) {
        setError('Introduce un correo electrónico válido.')
        return
      }
      if (form.password.length < 4) {
        setError('La contraseña demo debe tener al menos 4 caracteres.')
        return
      }
      login(role, form.email)
      toast(`Sesión iniciada como ${roleInfo.label.toLowerCase()} (demo).`, 'success')
      navigate(roleInfo.path)
      return
    }
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.password) {
      setError('Completa todos los campos obligatorios.')
      return
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setError('Introduce un correo electrónico válido.')
      return
    }
    if (form.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (role === 'admin') {
      setError('El alta de administradores está deshabilitada en la demo. Usa el acceso demo.')
      return
    }
    if (!form.terms) {
      setError('Acepta los términos de la demo para continuar.')
      return
    }
    if (role === 'customer') {
      registerCustomer({ name: form.name, email: form.email, phone: form.phone, city: form.city })
      toast('Cuenta de cliente creada. ¡Bienvenido a MOVEGO!', 'success', 'Registro completado')
      navigate('/cliente')
    } else {
      registerDriver({
        name: form.name,
        email: form.email,
        phone: form.phone,
        city: form.city,
        licenseNumber: form.license,
      })
      toast('Cuenta de conductor creada. La verificación queda pendiente.', 'success', 'Registro completado')
      navigate('/conductor')
    }
  }

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[44%_56%] xl:grid-cols-[46%_54%]">
      <AuthVisual />
      <div className="relative flex min-h-screen flex-col bg-white">
        <div className="flex items-center justify-between gap-3 px-5 py-5 sm:px-8">
          <Link to="/" className="inline-flex items-center gap-2 text-[11.5px] font-semibold text-ink-500 transition hover:text-ink-900">
            <ArrowLeft className="h-3.5 w-3.5" /> Volver al inicio
          </Link>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block"><DemoBadge /></div>
            <LanguageSwitch />
          </div>
        </div>

        <div className="flex flex-1 items-start justify-center px-5 pb-12 pt-2 sm:px-8 sm:pt-6">
          <div className="w-full max-w-[460px]">
            <div className="mb-7 lg:hidden">
              <Brand size={32} />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-600">
              {isLogin ? 'Acceso a la plataforma' : 'Cuenta de demostración'}
            </p>
            <h1 className="mt-1.5 text-[28px] font-extrabold tracking-[-0.04em] text-navy-950">
              {isLogin ? 'Bienvenido de nuevo' : 'Crea tu cuenta'}
            </h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">
              {isLogin
                ? 'Elige una interfaz y entra. No necesitas credenciales reales.'
                : 'Regístrate en la demo para probar el flujo completo con tu propio perfil.'}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-1.5 rounded-xl bg-ink-100 p-1">
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setRole(r.id)
                    setError('')
                  }}
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11.5px] font-bold transition',
                    role === r.id ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-800',
                  )}
                >
                  <r.icon className="h-3.5 w-3.5" /> {r.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={useDemo}
              className="group mt-4 flex w-full items-center gap-3 rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-50 to-sky-50/40 p-3.5 text-left transition hover:border-brand-300 hover:shadow-sm"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white shadow-sm">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] font-bold text-brand-900">Entrar en modo demo</span>
                <span className="block truncate text-[10.5px] text-brand-700/70">
                  {demo.name} · {demo.label} · sin contraseña
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-brand-500 transition group-hover:translate-x-0.5" />
            </button>

            <div className="my-6 flex items-center gap-3">
              <span className="h-px flex-1 bg-ink-100" />
              <span className="text-[9.5px] font-bold uppercase tracking-widest text-ink-400">o con un formulario</span>
              <span className="h-px flex-1 bg-ink-100" />
            </div>

            <form onSubmit={submit} noValidate className="space-y-3.5">
              {!isLogin && (
                <Field label="Nombre completo" required>
                  <Input
                    value={form.name}
                    onChange={(e) => set('name', e.target.value)}
                    placeholder="Ej. Ana Martín"
                    autoComplete="name"
                  />
                </Field>
              )}
              <Field label="Correo electrónico" required>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <Input
                    type="email"
                    className="!pl-10"
                    value={form.email}
                    onChange={(e) => set('email', e.target.value)}
                    placeholder={demo.email}
                    autoComplete="email"
                  />
                </div>
              </Field>
              {!isLogin && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Teléfono" required>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                        <Input
                          className="!pl-10"
                          value={form.phone}
                          onChange={(e) => set('phone', e.target.value)}
                          placeholder="+34 600 000 000"
                        />
                      </div>
                    </Field>
                    <Field label="Ciudad">
                      <Select value={form.city} onChange={(e) => set('city', e.target.value)}>
                        {['Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Bilbao'].map((c) => <option key={c}>{c}</option>)}
                      </Select>
                    </Field>
                  </div>
                  {role === 'driver' && (
                    <Field label="Número de permiso de conducir" hint="Se solicitará la documentación completa en tu perfil.">
                      <Input
                        value={form.license}
                        onChange={(e) => set('license', e.target.value)}
                        placeholder="L-0000000"
                      />
                    </Field>
                  )}
                </>
              )}
              <Field label="Contraseña" required>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    className="!pl-10 !pr-10"
                    value={form.password}
                    onChange={(e) => set('password', e.target.value)}
                    placeholder={isLogin ? 'Cualquier valor en la demo' : 'Mínimo 6 caracteres'}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 transition hover:text-ink-700"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              {isLogin ? (
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-[11.5px] text-ink-500">
                    <input type="checkbox" defaultChecked className="h-3.5 w-3.5 rounded border-ink-300 text-brand-600" />
                    Recordar esta demo
                  </label>
                  <button type="button" onClick={() => toast('En la demo no hay recuperación de contraseña: usa el acceso directo.', 'info')} className="text-[11.5px] font-semibold text-brand-600 hover:text-brand-800">
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
              ) : (
                <label className="flex items-start gap-2.5 text-[11.5px] leading-relaxed text-ink-500">
                  <input
                    type="checkbox"
                    checked={form.terms}
                    onChange={(e) => set('terms', e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 rounded border-ink-300 text-brand-600"
                  />
                  Acepto los términos de la demostración. Mis datos se guardan solo en este navegador.
                </label>
              )}

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[11.5px] font-medium text-red-700">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" size="lg" iconRight={ArrowRight}>
                {isLogin ? 'Entrar en MOVEGO' : 'Crear cuenta demo'}
              </Button>
            </form>

            <p className="mt-5 text-center text-[12px] text-ink-500">
              {isLogin ? '¿Aún no tienes cuenta?' : '¿Ya tienes una cuenta?'}{' '}
              <Link to={isLogin ? '/registro' : '/acceder'} className="font-bold text-brand-600 hover:text-brand-800">
                {isLogin ? 'Regístrate en la demo' : 'Inicia sesión'}
              </Link>
            </p>

            <div className="mt-7 rounded-2xl border border-ink-200 bg-ink-50/70 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-400">Cuentas demo incluidas</p>
              <div className="mt-2.5 grid gap-1.5">
                {ROLES.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setRole(r.id)
                      login(r.id, DEMO_ACCOUNTS[r.id].email)
                      toast(`Acceso directo como ${r.label.toLowerCase()}.`, 'success')
                      navigate(r.path)
                    }}
                    className="flex items-center justify-between rounded-lg bg-white/80 px-3 py-2 text-left transition hover:bg-white hover:shadow-sm"
                  >
                    <span className="flex items-center gap-2">
                      <r.icon className="h-3.5 w-3.5 text-ink-400" />
                      <span className="text-[11px] font-semibold text-ink-700">{DEMO_ACCOUNTS[r.id].name}</span>
                      <span className="text-[10px] text-ink-400">· {r.label}</span>
                    </span>
                    <span className="text-[9.5px] font-semibold text-brand-600">Abrir <span aria-hidden>→</span></span>
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-[9.5px] leading-relaxed text-ink-400">
                Contraseña común de la demo: <span className="font-mono font-semibold text-ink-600">movego2026</span>. Nunca se envía fuera del navegador.
              </p>
            </div>
          </div>
        </div>
        <div className="px-5 pb-5 text-center text-[9.5px] text-ink-400 sm:px-8">
          © 2026 MOVEGO · Prototipo comercial con datos ficticios. No es un servicio real.
        </div>
      </div>
    </div>
  )
}
