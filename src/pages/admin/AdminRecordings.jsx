import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Camera,
  Check,
  ChevronRight,
  Download,
  Film,
  HardDrive,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Route as RouteIcon,
  ShieldCheck,
  Trash2,
  Video,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  downloadCSV,
  formatDateTime,
} from '../../lib/utils'
import { formatSec } from '../../components/Camera'
import {
  Avatar,
  Badge,
  Button,
  ConfirmModal,
  DataTable,
  Drawer,
  EmptyState,
  Field,
  Input,
  PageHeader,
  SearchInput,
  StatCard,
  Tabs,
  Toggle,
} from '../../components/ui'

const STATUS = {
  available: { label: 'Disponible', tone: 'green' },
  processing: { label: 'Procesando', tone: 'amber' },
  recording: { label: 'Grabando', tone: 'blue' },
  deleted: { label: 'Eliminada', tone: 'slate' },
}

export default function AdminRecordings() {
  const { recordings, drivers, bookings, saveRecordingNote, deleteRecording, toast } = useApp()
  const navigate = useNavigate()
  const [tab, setTab] = useState('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [note, setNote] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const filtered = useMemo(
    () =>
      recordings.filter((r) => {
        if (tab === 'incidents' && !r.incident) return false
        if (tab === 'available' && r.status !== 'available') return false
        if (tab === 'processing' && r.status !== 'processing' && r.status !== 'recording') return false
        if (query) {
          const q = query.toLowerCase()
          return `${r.id} ${r.bookingId} ${r.driverName} ${r.vehiclePlate}`.toLowerCase().includes(q)
        }
        return true
      }),
    [recordings, tab, query],
  )

  const current = selected ? recordings.find((r) => r.id === selected) : null
  const currentBooking = current ? bookings.find((b) => b.id === current.bookingId) : null

  useEffect(() => {
    setProgress(0)
    setPlaying(false)
    setNote(current?.note || '')
  }, [selected, current?.note])

  useEffect(() => {
    if (!playing) return undefined
    const timer = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 1) {
          setPlaying(false)
          return 1
        }
        return Math.min(1, p + 0.012)
      })
    }, 220)
    return () => window.clearInterval(timer)
  }, [playing])

  const totalSize = recordings.reduce((s, r) => s + (r.sizeMb || 0), 0)
  const incidents = recordings.filter((r) => r.incident).length
  const totalDuration = recordings.reduce((s, r) => s + (r.durationSec || 0), 0)

  const exportCsv = () => {
    downloadCSV('movego-grabaciones.csv', [
      ['MOVEGO · Grabaciones simuladas (DEMO)'],
      ['No contienen vídeo real.'],
      [],
      ['ID', 'Reserva', 'Conductor', 'Matrícula', 'Inicio', 'Duración', 'Tamaño (MB)', 'Estado', 'Incidente', 'Retención', 'Nota'],
      ...filtered.map((r) => [
        r.id,
        r.bookingId,
        r.driverName,
        r.vehiclePlate,
        formatDateTime(r.startedAt),
        formatSec(r.durationSec),
        r.sizeMb,
        r.status,
        r.incident ? 'Sí' : 'No',
        `${r.retentionDays} días`,
        r.note || '',
      ]),
      [],
      ['Documento de demostración.'],
    ])
    toast('Inventario de grabaciones exportado.', 'success')
  }

  const columns = [
    { key: 'id', label: 'Grabación', sortable: true, render: (r) => <div><p className="font-bold text-ink-900">{r.id}</p><p className="text-[10px] text-ink-400">{r.bookingId}</p></div> },
    {
      key: 'driverName',
      label: 'Conductor',
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-2">
          <Avatar name={r.driverName} size={26} />
          <div>
            <p className="text-[11.5px] font-semibold text-ink-700">{r.driverName}</p>
            <p className="font-mono text-[9.5px] text-ink-400">{r.vehiclePlate}</p>
          </div>
        </div>
      ),
    },
    { key: 'startedAt', label: 'Inicio', sortable: true, render: (r) => <span className="text-[11px] text-ink-500">{formatDateTime(r.startedAt)}</span> },
    { key: 'durationSec', label: 'Duración', sortable: true, render: (r) => <span className="text-[11px] text-ink-500">{formatSec(r.durationSec)}</span> },
    { key: 'sizeMb', label: 'Tamaño', sortable: true, render: (r) => <span className="text-[11px] text-ink-500">{r.sizeMb} MB</span> },
    { key: 'camera', label: 'Cámara', render: (r) => <span className="text-[10.5px] text-ink-500">{r.camera}</span> },
    { key: 'status', label: 'Estado', sortable: true, render: (r) => <Badge tone={STATUS[r.status]?.tone} dot>{STATUS[r.status]?.label || r.status}</Badge> },
    { key: 'incident', label: 'Incidencia', sortable: true, render: (r) => r.incident ? <Badge tone="red" dot>Marcada</Badge> : <span className="text-[10.5px] text-ink-300">—</span> },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Grabaciones"
        subtitle="Registro simulado de grabaciones de cabina y cámara frontal. No se captura vídeo real."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Button icon={Video} onClick={() => toast('La grabación se activa desde el panel del conductor durante un viaje (demo).', 'info', 'Grabación simulada')}>Cómo funciona</Button>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Grabaciones" value={recordings.length} icon={Film} tone="brand" sub={`${formatSec(totalDuration)} totales`} />
        <StatCard label="Almacenamiento" value={`${totalSize.toFixed(0)} MB`} icon={HardDrive} tone="violet" sub="Metadatos simulados" />
        <StatCard label="Con incidencia" value={incidents} icon={AlertTriangle} tone="red" sub="Requieren revisión" />
        <StatCard label="Retención" value="30 días" icon={Lock} tone="green" sub="Política de demo" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'all', label: 'Todas', count: recordings.length },
              { id: 'available', label: 'Disponibles', count: recordings.filter((r) => r.status === 'available').length },
              { id: 'processing', label: 'En proceso', count: recordings.filter((r) => ['processing', 'recording'].includes(r.status)).length },
              { id: 'incidents', label: 'Incidencias', count: incidents },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="ID, conductor, matrícula…" className="sm:w-64" />
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={8}
          initialSort={{ key: 'id', dir: 'desc' }}
          onRowClick={(r) => setSelected(r.id)}
          empty={<EmptyState icon={Film} title="Sin grabaciones" description="Las grabaciones se generan al completar viajes en la demo." action={<Button size="sm" variant="secondary" onClick={() => navigate('/admin/viajes')}>Ver viajes</Button>} />}
        />
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-[10.5px] leading-relaxed text-amber-800">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Módulo de demostración: el reproductor muestra una animación, no un vídeo real. No se accede a cámaras ni se almacenan archivos.
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current ? `Grabación ${current.id}` : ''}
        subtitle={current ? `${current.bookingId} · ${current.driverName} · ${formatDateTime(current.startedAt)}` : ''}
        width="max-w-2xl"
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setSelected(null)}>Cerrar</Button>
              <Button variant="secondary" size="sm" icon={RouteIcon} onClick={() => navigate(`/admin/viajes?q=${current.bookingId}`)}>Ver viaje</Button>
              <Button variant="danger" size="sm" icon={Trash2} onClick={() => { setDeleteTarget(current); setSelected(null) }}>Eliminar</Button>
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl bg-navy-950">
              <div className="relative flex h-52 items-center justify-center overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(37,99,235,0.35),transparent_55%),radial-gradient(circle_at_75%_70%,rgba(15,118,110,0.35),transparent_55%)]" />
                <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 4px)' }} />
                <div className="relative text-center text-white">
                  <Camera className="mx-auto h-10 w-10 text-white/60" />
                  <p className="mt-2 text-[12px] font-bold tracking-wide">GRABACIÓN SIMULADA</p>
                  <p className="text-[10px] text-white/50">{current.camera} · {current.vehiclePlate}</p>
                  <p className="mt-1 font-mono text-[11px] text-white/70">{formatSec(current.durationSec * progress)} / {formatSec(current.durationSec)}</p>
                </div>
                <span className="absolute left-3 top-3 rounded bg-red-500 px-1.5 py-0.5 text-[9px] font-bold text-white">DEMO</span>
                <span className="absolute right-3 top-3 rounded bg-black/40 px-1.5 py-0.5 font-mono text-[9px] text-white/80">{current.id}</span>
              </div>
              <div className="p-3">
                <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${progress * 100}%` }} />
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    onClick={() => setPlaying((p) => !p)}
                    className="grid h-8 w-8 place-items-center rounded-full bg-white text-navy-950 transition hover:bg-white/90"
                    aria-label={playing ? 'Pausar' : 'Reproducir'}
                  >
                    {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => { setProgress(0); setPlaying(false) }}
                    className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                    aria-label="Reiniciar"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <span className="ml-auto text-[9.5px] text-white/50">Reproductor de demostración</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={STATUS[current.status]?.tone}>{STATUS[current.status]?.label}</Badge>
              <Badge tone="slate">{current.camera}</Badge>
              <Badge tone="green"><ShieldCheck className="mr-1 inline h-3 w-3" /> Cifrado simulado</Badge>
              {current.incident && <Badge tone="red">Incidencia marcada</Badge>}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                ['Reserva', current.bookingId],
                ['Duración', formatSec(current.durationSec)],
                ['Tamaño', `${current.sizeMb} MB`],
                ['Retención', `${current.retentionDays} días`],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-ink-50 p-2.5">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">{k}</p>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-ink-800">{v}</p>
                </div>
              ))}
            </div>

            {currentBooking && (
              <div className="rounded-xl border border-ink-100 p-3 text-[10.5px] text-ink-500">
                <p className="font-semibold text-ink-700">{currentBooking.from.name} → {currentBooking.to.name}</p>
                <p>{formatDateTime(currentBooking.startedAt)} · {currentBooking.durationMin} min · {currentBooking.distanceKm} km</p>
              </div>
            )}

            <div className="space-y-3 rounded-xl border border-ink-200 p-3">
              <Field label="Nota de revisión">
                <textarea value={note} onChange={(e) => setNote(e.target.value)} className="input min-h-[70px] text-[12px]" placeholder="Observaciones para el equipo de seguridad…" />
              </Field>
              <Toggle
                checked={current.incident}
                onChange={(v) => {
                  saveRecordingNote(current.id, { incident: v })
                  toast(v ? 'Incidencia marcada en la grabación.' : 'Incidencia desmarcada.', 'info')
                }}
                label="Marcar como incidencia"
                description="Se mostrará en el panel y en los pendientes de revisión."
              />
              <Button
                size="sm"
                icon={Check}
                onClick={() => {
                  saveRecordingNote(current.id, { note })
                  toast('Nota de revisión guardada.', 'success')
                }}
              >
                Guardar nota
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteRecording(deleteTarget.id)
          toast('Grabación simulada eliminada.', 'warning')
          setDeleteTarget(null)
        }}
        title="¿Eliminar grabación?"
        description="Se borrará el registro de la demo. No hay vídeo real que eliminar."
        confirmLabel="Eliminar registro"
      >
        {deleteTarget && (
          <div className="rounded-xl bg-ink-50 p-3 text-[11.5px] text-ink-600">
            <p className="font-semibold text-ink-800">{deleteTarget.id} · {deleteTarget.bookingId}</p>
            <p>{deleteTarget.driverName} · {deleteTarget.vehiclePlate}</p>
            <p className="mt-1 text-[10.5px] text-ink-400">{formatSec(deleteTarget.durationSec)} · {deleteTarget.sizeMb} MB (simulados)</p>
          </div>
        )}
      </ConfirmModal>
    </div>
  )
}
