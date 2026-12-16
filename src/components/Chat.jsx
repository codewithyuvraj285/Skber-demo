import { useEffect, useRef, useState } from 'react'
import { MessageSquare, Send, ShieldCheck, Sparkles, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { cn, formatTime } from '../lib/utils'
import { Avatar, Drawer, IconButton } from './ui'

export function ChatThread({ bookingId, role = 'customer', partnerName, partnerStatus, compact = false, onClose }) {
  const { chats, sendMessage } = useApp()
  const [text, setText] = useState('')
  const bottomRef = useRef(null)
  const messages = chats[bookingId] || []

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages.length])

  const send = () => {
    if (!text.trim()) return
    sendMessage(bookingId, role, text)
    setText('')
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2.5 border-b border-ink-100 bg-white px-4 py-3">
        <div className="relative">
          <Avatar name={partnerName || 'Conductor Skber'} size={36} />
          {partnerStatus && (
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-bold text-ink-900">{partnerName || 'Chat del viaje'}</p>
          <p className="flex items-center gap-1 text-[10px] text-ink-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Chat simulado · {bookingId}
          </p>
        </div>
        {onClose && <IconButton icon={X} label="Cerrar chat" onClick={onClose} />}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto bg-ink-50/60 px-4 py-4">
        <div className="mx-auto max-w-[240px] rounded-xl bg-white px-3 py-2 text-center text-[10px] leading-relaxed text-ink-400 shadow-sm">
          <ShieldCheck className="mx-auto mb-1 h-3.5 w-3.5 text-brand-500" />
          Conversación de demostración. Los mensajes se guardan solo en tu navegador.
        </div>
        {messages.length === 0 && (
          <div className="py-8 text-center">
            <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-white text-ink-300 shadow-sm"><MessageSquare className="h-4 w-4" /></span>
            <p className="mt-2 text-[11.5px] font-semibold text-ink-500">Inicia la conversación</p>
            <p className="text-[10.5px] text-ink-400">El conductor recibirá tu mensaje al instante (simulado).</p>
          </div>
        )}
        {messages.map((m, i) => {
          const mine = m.from === role
          const showAvatar = i === 0 || messages[i - 1]?.from !== m.from
          return (
            <div key={m.id} className={cn('flex items-end gap-1.5', mine ? 'justify-end' : 'justify-start')}>
              {!mine && showAvatar ? <Avatar name={partnerName || 'Conductor'} size={22} /> : !mine ? <span className="w-[22px]" /> : null}
              <div
                className={cn(
                  'max-w-[85%] break-words sm:max-w-[78%] rounded-2xl px-3 py-2 text-[12px] leading-relaxed shadow-sm',
                  mine
                    ? 'rounded-br-md bg-brand-600 text-white'
                    : 'rounded-bl-md border border-ink-100 bg-white text-ink-700',
                )}
              >
                <p>{m.text}</p>
                <p className={cn('mt-1 text-right text-[8.5px]', mine ? 'text-white/55' : 'text-ink-400')}>
                  {formatTime(m.at)} {m.auto && '· auto'}
                </p>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-ink-100 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mb-2 flex gap-1.5 overflow-x-auto">
          {(role === 'customer'
            ? ['Ya estoy en el punto', '¿Dónde estás?', 'Gracias, muy amable']
            : ['Voy llegando', 'Te espero en la puerta', 'Perfecto, gracias']
          ).map((q) => (
            <button
              key={q}
              onClick={() => sendMessage(bookingId, role, q)}
              className="shrink-0 rounded-full border border-ink-200 px-2.5 py-1 text-[10px] font-medium text-ink-500 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
            >
              {q}
            </button>
          ))}
        </div>
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
            rows={compact ? 1 : 2}
            placeholder="Escribe un mensaje…"
            className="input max-h-28 min-h-[40px] flex-1 resize-none !py-2.5 !text-[16px] sm:!text-[12px]"
          />
          <button
            onClick={send}
            disabled={!text.trim()}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white transition hover:bg-brand-700 disabled:opacity-40"
            aria-label="Enviar mensaje"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

export function ChatDrawer({ open, onClose, bookingId, role, partnerName }) {
  return (
    <Drawer open={open} onClose={onClose} title="Chat del viaje" subtitle="Mensajes simulados entre cliente y conductor" width="max-w-md" flush>
      <ChatThread bookingId={bookingId} role={role} partnerName={partnerName} />
    </Drawer>
  )
}
