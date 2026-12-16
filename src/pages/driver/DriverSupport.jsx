import { useMemo, useState } from 'react'
import {
  Check,
  ChevronRight,
  Clock3,
  FileText,
  Headphones,
  LifeBuoy,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { cn, formatDateTime, priority, relativeTime, supportStatus } from '../../lib/utils'
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Tabs,
} from '../../components/ui'

const FAQS = [
  { q: '¿Cómo recibo viajes?', a: 'Conéctate desde el panel principal. La simulación asignará solicitudes automáticamente o podrás aceptarlas manualmente.' },
  { q: '¿Cómo se calculan mis ganancias?', a: 'La tarifa del viaje menos la comisión de plataforma del 20 %. Puedes ver el desglose en la sección Ganancias.' },
  { q: '¿Cuándo recibo la liquidación?', a: 'Las solicitudes se revisan desde administración. Las liquidaciones de la demo son simuladas y no generan transferencias.' },
  { q: '¿Qué ocurre si rechazo un viaje?', a: 'La solicitud se ofrece a otro conductor de la demo. El rechazo no penaliza tu aceptación en esta simulación.' },
  { q: '¿La cámara graba de verdad?', a: 'No. La grabación de viaje es una demostración visual. No se captura ni se sube vídeo real.' },
]

export default function DriverSupport() {
  const { session, drivers, tickets, createTicket, replyTicket, toast, settings } = useApp()
  const driver = drivers.find((d) => d.id === session.driverId) || drivers[0]
  const [tab, setTab] = useState('tickets')
  const [faqOpen, setFaqOpen] = useState(0)
  const [newOpen, setNewOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [reply, setReply] = useState('')
  const [form, setForm] = useState({ subject: '', category: 'Viaje', priority: 'medium', message: '' })
  const [error, setError] = useState('')

  const myTickets = useMemo(
    () =>
      tickets
        .filter((t) => t.subject.startsWith('[Conductor]') && t.messages.some((m) => m.text.includes(driver?.name || '')))
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)),
    [tickets, driver],
  )
  const active = selected ? tickets.find((t) => t.id === selected) : null

  const submit = () => {
    if (!form.subject.trim() || !form.message.trim()) {
      setError('Añade un asunto y una descripción.')
      return
    }
    createTicket({
      customerId: session.customerId,
      subject: `[Conductor] ${form.subject.trim()}`,
      category: form.category,
      priority: form.priority,
      message: `Conductor ${driver.name} (${driver.id}): ${form.message.trim()}`,
    })
    setNewOpen(false)
    setForm({ subject: '', category: 'Viaje', priority: 'medium', message: '' })
    setError('')
    toast('Solicitud de conductor registrada en la demo.', 'success', 'Soporte')
  }

  const sendReply = () => {
    if (!reply.trim()) return
    replyTicket(active.id, 'customer', reply, driver?.name || 'Conductor')
    setReply('')
    toast('Mensaje añadido al ticket.', 'success')
  }

  return (
    <div>
      <PageHeader
        title="Soporte del conductor"
        subtitle="Ayuda operativa, incidencias técnicas y contacto con el equipo de la demo."
        actions={<Button icon={Plus} onClick={() => setNewOpen(true)}>Nueva incidencia</Button>}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          { icon: MessageSquare, label: 'Mis incidencias', value: myTickets.length, sub: 'Registradas en la demo', tone: 'bg-brand-50 text-brand-600' },
          { icon: Clock3, label: 'Tiempo de respuesta', value: '< 3 h', sub: 'Objetivo simulado', tone: 'bg-emerald-50 text-emerald-600' },
          { icon: Wrench, label: 'Soporte técnico', value: '24/7', sub: 'Sin agentes reales', tone: 'bg-violet-50 text-violet-600' },
        ].map((s) => (
          <div key={s.label} className="card flex items-center gap-3 p-4">
            <span className={cn('grid h-9 w-9 place-items-center rounded-xl', s.tone)}><s.icon className="h-4 w-4" /></span>
            <div>
              <p className="text-[10.5px] font-semibold text-ink-500">{s.label}</p>
              <p className="text-[16px] font-extrabold leading-tight text-ink-950">{s.value}</p>
              <p className="text-[9.5px] text-ink-400">{s.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_330px]">
        <div className="card overflow-hidden">
          <div className="border-b border-ink-100 p-3">
            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'tickets', label: 'Mis incidencias', count: myTickets.length },
                { id: 'faq', label: 'Preguntas frecuentes' },
                { id: 'contact', label: 'Contacto' },
              ]}
            />
          </div>

          {tab === 'tickets' && (
            myTickets.length === 0 ? (
              <EmptyState
                icon={LifeBuoy}
                title="Sin incidencias registradas"
                description="Si tienes un problema con un viaje, un pago o la app, abre una incidencia."
                action={<Button size="sm" icon={Plus} onClick={() => setNewOpen(true)}>Abrir incidencia</Button>}
              />
            ) : (
              <div className="divide-y divide-ink-100">
                {myTickets.map((t) => (
                  <button key={t.id} onClick={() => setSelected(t.id)} className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-ink-50/60">
                    <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink-100 text-ink-500"><FileText className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[12.5px] font-semibold text-ink-800">{t.subject.replace('[Conductor] ', '')}</p>
                        <StatusBadge map={supportStatus} value={t.status} />
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-ink-400">{t.id} · {t.category} · {relativeTime(t.updatedAt)}</p>
                      <p className="mt-1 line-clamp-1 text-[11px] text-ink-500">{t.messages[t.messages.length - 1]?.text}</p>
                    </div>
                    <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-ink-300" />
                  </button>
                ))}
              </div>
            )
          )}

          {tab === 'faq' && (
            <div className="p-5">
              <div className="space-y-2">
                {FAQS.map((faq, i) => (
                  <div key={faq.q} className="overflow-hidden rounded-xl border border-ink-200">
                    <button onClick={() => setFaqOpen(faqOpen === i ? -1 : i)} className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:bg-ink-50">
                      <span className="text-[12px] font-semibold text-ink-800">{faq.q}</span>
                      <ChevronRight className={cn('h-4 w-4 shrink-0 text-ink-400 transition', faqOpen === i && 'rotate-90')} />
                    </button>
                    {faqOpen === i && <p className="border-t border-ink-100 bg-ink-50/50 px-3.5 py-3 text-[11.5px] leading-relaxed text-ink-500">{faq.a}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'contact' && (
            <div className="space-y-3 p-5">
              {[
                { icon: Headphones, title: 'Soporte operativo', value: settings.supportPhone, action: 'Llamar', onClick: () => toast('Llamada simulada al equipo de operaciones.', 'info') },
                { icon: MessageSquare, title: 'Correo de conductores', value: 'conductores@movego.demo', action: 'Copiar', onClick: () => { navigator.clipboard?.writeText('conductores@movego.demo'); toast('Correo copiado (demo).', 'info') } },
                { icon: ShieldCheck, title: 'Seguridad y emergencias', value: 'Protocolo simulado', action: 'Ver', onClick: () => toast('Protocolo de seguridad de demostración. No contacta con emergencias reales.', 'info') },
              ].map((c) => (
                <div key={c.title} className="flex items-center gap-3 rounded-xl border border-ink-200 p-3.5">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink-100 text-ink-500"><c.icon className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-ink-800">{c.title}</p>
                    <p className="truncate text-[10.5px] text-ink-400">{c.value}</p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={c.onClick}>{c.action}</Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-600 text-white"><Sparkles className="h-4 w-4" /></span>
            <p className="mt-2.5 text-[13px] font-bold text-ink-900">Incidencia durante un viaje</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
              Usa el botón de seguridad del viaje activo o abre una incidencia. En la demo no se contacta con servicios reales.
            </p>
            <Button className="mt-3 w-full" icon={Plus} onClick={() => setNewOpen(true)}>Abrir incidencia</Button>
          </div>
          <div className="card p-5">
            <p className="text-[11px] font-bold text-ink-800">Estado de la plataforma</p>
            <div className="mt-2 space-y-2 text-[10.5px]">
              {[
                ['App del conductor', 'Operativa'],
                ['GPS simulado', 'Operativo'],
                ['Pagos demo', 'Operativos'],
                ['Soporte', 'Simulado'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-ink-500">{k}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {v}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 text-[10.5px] leading-relaxed text-amber-800">
            Los canales de contacto y los estados del sistema son ficticios. No representan un servicio real.
          </div>
        </div>
      </div>

      <Modal
        open={!!active}
        onClose={() => setSelected(null)}
        title={active ? active.subject.replace('[Conductor] ', '') : ''}
        description={active ? `${active.id} · ${active.category} · ${formatDateTime(active.createdAt)}` : ''}
        size="lg"
        footer={
          active && (
            <div className="flex w-full items-end gap-2">
              <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={1} placeholder="Escribe una respuesta…" className="input min-h-[40px] flex-1 resize-none py-2.5 text-[12px]" />
              <Button icon={Send} onClick={sendReply} disabled={!reply.trim()}>Enviar</Button>
            </div>
          )
        }
      >
        {active && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge map={supportStatus} value={active.status} />
              <StatusBadge map={priority} value={active.priority} />
              <span className="text-[10.5px] text-ink-400">Agente: {active.agent}</span>
            </div>
            <div className="max-h-[340px] space-y-3 overflow-y-auto rounded-xl bg-ink-50/60 p-3">
              {active.messages.map((m) => {
                const mine = m.from === 'customer'
                return (
                  <div key={m.id} className={cn('flex gap-2', mine ? 'justify-end' : 'justify-start')}>
                    {!mine && <Avatar name={m.author} size={24} />}
                    <div className={cn('max-w-[80%] rounded-2xl px-3 py-2 text-[11.5px] leading-relaxed shadow-sm', mine ? 'rounded-br-md bg-emerald-600 text-white' : 'rounded-bl-md border border-ink-100 bg-white text-ink-700')}>
                      <p className="mb-0.5 text-[9px] font-bold uppercase tracking-wider opacity-60">{m.author}</p>
                      <p>{m.text}</p>
                      <p className={cn('mt-1 text-right text-[8.5px]', mine ? 'text-white/50' : 'text-ink-400')}>{formatDateTime(m.at)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Nueva incidencia del conductor"
        description="La incidencia aparecerá en el módulo de soporte del panel administrativo."
        footer={<><Button variant="secondary" onClick={() => setNewOpen(false)}>Cancelar</Button><Button icon={Check} onClick={submit}>Enviar</Button></>}
      >
        <div className="space-y-3.5">
          <Field label="Asunto" required>
            <Input value={form.subject} onChange={(e) => { setForm({ ...form, subject: e.target.value }); setError('') }} placeholder="Ej. La app no muestra la ruta en el mapa" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Categoría">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {['Viaje', 'Pagos', 'App móvil', 'GPS / Mapas', 'Documentación', 'Otro'].map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Prioridad">
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Baja</option>
                <option value="medium">Media</option>
                <option value="high">Alta</option>
                <option value="urgent">Urgente</option>
              </Select>
            </Field>
          </div>
          <Field label="Descripción" required>
            <textarea value={form.message} onChange={(e) => { setForm({ ...form, message: e.target.value }); setError('') }} rows={5} className="input text-[12px]" placeholder="Describe la incidencia…" />
          </Field>
          {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
        </div>
      </Modal>
    </div>
  )
}
