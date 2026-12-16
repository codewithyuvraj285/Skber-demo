import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Clock3,
  Headphones,
  LifeBuoy,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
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
  {
    q: '¿Cómo solicito un viaje?',
    a: 'Desde el inicio de la app del cliente selecciona origen y destino, elige una categoría y confirma la reserva. La asignación y el pago son simulados.',
  },
  {
    q: '¿Cómo se calcula la tarifa?',
    a: 'La demo aplica una base por categoría, un importe por kilómetro y otro por minuto. Puedes ver el desglose antes de confirmar.',
  },
  {
    q: '¿Se procesan pagos reales?',
    a: 'No. Todas las tarjetas, monederos y cobros son datos ficticios almacenados en el navegador.',
  },
  {
    q: '¿Cómo funciona la grabación del viaje?',
    a: 'Es un módulo simulado. Puedes ver una cámara de demostración, pero no se graba ni se sube vídeo real.',
  },
  {
    q: '¿Puedo cambiar de interfaz?',
    a: 'Sí. Usa el selector «Ver como» de la cabecera para cambiar entre cliente, conductor y administrador en cualquier momento.',
  },
]

export default function CustomerSupport() {
  const { session, customers, tickets, createTicket, replyTicket, toast, settings } = useApp()
  const navigate = useNavigate()
  const customer = customers.find((c) => c.id === session.customerId) || customers[0]
  const [tab, setTab] = useState('tickets')
  const [openFaq, setOpenFaq] = useState(0)
  const [newOpen, setNewOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [reply, setReply] = useState('')
  const [form, setForm] = useState({ subject: '', category: 'Viaje', priority: 'medium', message: '' })
  const [error, setError] = useState('')

  const myTickets = useMemo(
    () =>
      tickets
        .filter((t) => t.customerId === customer?.id)
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)),
    [tickets, customer],
  )
  const activeTicket = selected ? tickets.find((t) => t.id === selected) : null
  const openTickets = myTickets.filter((t) => ['open', 'pending', 'in_progress'].includes(t.status)).length

  const submit = () => {
    if (!form.subject.trim() || !form.message.trim()) {
      setError('Añade un asunto y una descripción.')
      return
    }
    createTicket({
      customerId: customer.id,
      subject: form.subject.trim(),
      category: form.category,
      priority: form.priority,
      message: form.message.trim(),
    })
    setNewOpen(false)
    setForm({ subject: '', category: 'Viaje', priority: 'medium', message: '' })
    setError('')
    toast('Solicitud enviada. El equipo de soporte simulado la verá en el panel admin.', 'success', 'Ticket creado')
  }

  const sendReply = () => {
    if (!reply.trim()) return
    replyTicket(activeTicket.id, 'customer', reply, customer?.name || 'Cliente')
    setReply('')
    toast('Mensaje añadido al ticket de demostración.', 'success')
  }

  return (
    <div>
      <PageHeader
        title="Ayuda y soporte"
        subtitle="Resuelve dudas o abre una incidencia. Todas las conversaciones son simuladas."
        actions={<Button icon={Plus} onClick={() => setNewOpen(true)}>Nueva solicitud</Button>}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          { icon: MessageSquare, title: 'Tickets abiertos', value: openTickets, sub: 'En revisión simulada', tone: 'bg-brand-50 text-brand-600' },
          { icon: Clock3, title: 'Tiempo de respuesta', value: '< 2 h', sub: 'Objetivo de la demo', tone: 'bg-emerald-50 text-emerald-600' },
          { icon: Headphones, title: 'Soporte 24/7', value: 'Demo', sub: 'Sin agentes reales', tone: 'bg-violet-50 text-violet-600' },
        ].map((s) => (
          <div key={s.title} className="card flex items-center gap-3 p-4">
            <span className={cn('grid h-9 w-9 place-items-center rounded-xl', s.tone)}><s.icon className="h-4 w-4" /></span>
            <div>
              <p className="text-[10.5px] font-semibold text-ink-500">{s.title}</p>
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
                { id: 'tickets', label: 'Mis solicitudes', count: myTickets.length },
                { id: 'faq', label: 'Preguntas frecuentes' },
                { id: 'contact', label: 'Contacto' },
              ]}
            />
          </div>

          {tab === 'tickets' && (
            <div>
              {myTickets.length === 0 ? (
                <EmptyState
                  icon={LifeBuoy}
                  title="No tienes solicitudes"
                  description="Abre un ticket si algo no funciona como esperabas en la demo."
                  action={<Button size="sm" icon={Plus} onClick={() => setNewOpen(true)}>Crear solicitud</Button>}
                />
              ) : (
                <div className="divide-y divide-ink-100">
                  {myTickets.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setSelected(t.id)}
                      className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-ink-50/60"
                    >
                      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink-100 text-ink-500"><MessageSquare className="h-4 w-4" /></span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[12.5px] font-semibold text-ink-800">{t.subject}</p>
                          <StatusBadge map={supportStatus} value={t.status} />
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-ink-400">
                          {t.id} · {t.category} · {relativeTime(t.updatedAt)} · {t.messages.length} mensaje(s)
                        </p>
                        <p className="mt-1 line-clamp-1 text-[11px] text-ink-500">{t.messages[t.messages.length - 1]?.text}</p>
                      </div>
                      <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-ink-300" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'faq' && (
            <div className="p-5">
              <div className="space-y-2">
                {FAQS.map((faq, i) => (
                  <div key={faq.q} className="overflow-hidden rounded-xl border border-ink-200">
                    <button
                      onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:bg-ink-50"
                    >
                      <span className="text-[12px] font-semibold text-ink-800">{faq.q}</span>
                      <ChevronRight className={cn('h-4 w-4 shrink-0 text-ink-400 transition', openFaq === i && 'rotate-90')} />
                    </button>
                    {openFaq === i && (
                      <p className="border-t border-ink-100 bg-ink-50/50 px-3.5 py-3 text-[11.5px] leading-relaxed text-ink-500">{faq.a}</p>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-brand-50/60 p-3 text-[10.5px] leading-relaxed text-brand-800">
                <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                La documentación completa de la demo está en el README del repositorio.
              </div>
            </div>
          )}

          {tab === 'contact' && (
            <div className="space-y-3 p-5">
              {[
                { icon: Mail, title: 'Correo de soporte', value: settings.supportEmail, action: 'Copiar', onClick: () => { navigator.clipboard?.writeText(settings.supportEmail); toast('Correo copiado (demo).', 'info') } },
                { icon: Phone, title: 'Teléfono de atención', value: settings.supportPhone, action: 'Llamar', onClick: () => toast('Llamada simulada. No se marca ningún número real.', 'info', 'Soporte demo') },
                { icon: MessageSquare, title: 'Chat en vivo', value: 'Disponible en la demo', action: 'Abrir', onClick: () => setNewOpen(true) },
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
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-[10.5px] leading-relaxed text-amber-800">
                <ShieldAlert className="mr-1 inline h-3.5 w-3.5" />
                Ningún canal de contacto es real. Los teléfonos y correos pertenecen a la simulación.
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white shadow-sm"><Sparkles className="h-4 w-4" /></span>
            <p className="mt-2.5 text-[13px] font-bold text-ink-900">¿Necesitas ayuda inmediata?</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
              Abre una solicitud y el equipo simulado de operaciones la recibirá en el módulo de Soporte del panel admin.
            </p>
            <Button className="mt-3 w-full" icon={Plus} onClick={() => setNewOpen(true)}>Abrir solicitud</Button>
          </div>
          <div className="card p-5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-ink-800"><ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Compromiso de la demo</p>
            <ul className="mt-2 space-y-1.5 text-[10.5px] text-ink-500">
              <li>· Respuesta simulada en menos de 2 horas.</li>
              <li>· Historial de mensajes guardado localmente.</li>
              <li>· Sin atención real ni datos personales.</li>
            </ul>
            <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => navigate('/cliente/viajes')}>
              Ver mis viajes <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Ticket detail drawer-like modal */}
      <Modal
        open={!!activeTicket}
        onClose={() => setSelected(null)}
        title={activeTicket ? activeTicket.subject : ''}
        description={activeTicket ? `${activeTicket.id} · ${activeTicket.category} · ${formatDateTime(activeTicket.createdAt)}` : ''}
        size="lg"
        footer={
          activeTicket && (
            <div className="flex w-full items-end gap-2">
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={1}
                placeholder="Escribe una respuesta…"
                className="input min-h-[40px] flex-1 resize-none py-2.5 text-[12px]"
              />
              <Button icon={Send} onClick={sendReply} disabled={!reply.trim()}>Enviar</Button>
            </div>
          )
        }
      >
        {activeTicket && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge map={supportStatus} value={activeTicket.status} />
              <StatusBadge map={priority} value={activeTicket.priority} />
              <span className="text-[10.5px] text-ink-400">Agente: {activeTicket.agent}</span>
            </div>
            <div className="max-h-[340px] space-y-3 overflow-y-auto rounded-xl bg-ink-50/60 p-3">
              {activeTicket.messages.map((m) => {
                const mine = m.from === 'customer'
                return (
                  <div key={m.id} className={cn('flex gap-2', mine ? 'justify-end' : 'justify-start')}>
                    {!mine && <Avatar name={m.author} size={24} />}
                    <div
                      className={cn(
                        'max-w-[80%] rounded-2xl px-3 py-2 text-[11.5px] leading-relaxed shadow-sm',
                        mine ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md border border-ink-100 bg-white text-ink-700',
                      )}
                    >
                      <p className="mb-0.5 text-[9px] font-bold uppercase tracking-wider opacity-60">{m.author}</p>
                      <p>{m.text}</p>
                      <p className={cn('mt-1 text-right text-[8.5px]', mine ? 'text-white/50' : 'text-ink-400')}>{formatDateTime(m.at)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
            <p className="text-[9.5px] text-ink-400">Conversación de demostración. Ningún agente real recibirá este mensaje.</p>
          </div>
        )}
      </Modal>

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Nueva solicitud de soporte"
        description="Cuéntanos qué ha pasado. La incidencia se registrará en la demo."
        footer={<><Button variant="secondary" onClick={() => setNewOpen(false)}>Cancelar</Button><Button icon={Check} onClick={submit}>Enviar solicitud</Button></>}
      >
        <div className="space-y-3.5">
          <Field label="Asunto" required>
            <Input value={form.subject} onChange={(e) => { setForm({ ...form, subject: e.target.value }); setError('') }} placeholder="Ej. Cargo duplicado en mi último viaje" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Categoría">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {['Viaje', 'Pagos', 'Cuenta', 'Objetos perdidos', 'Seguridad', 'Otro'].map((c) => <option key={c}>{c}</option>)}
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
            <textarea
              value={form.message}
              onChange={(e) => { setForm({ ...form, message: e.target.value }); setError('') }}
              rows={5}
              className="input text-[12px]"
              placeholder="Describe la situación con el mayor detalle posible…"
            />
          </Field>
          {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
          <p className="text-[10px] leading-relaxed text-ink-400">
            No incluyas datos personales reales. Esta demo se ejecuta íntegramente en tu navegador.
          </p>
        </div>
      </Modal>
    </div>
  )
}
