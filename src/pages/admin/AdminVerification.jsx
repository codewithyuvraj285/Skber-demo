import { useMemo, useState } from 'react'
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  FileCheck2,
  FileText,
  Fingerprint,
  Image as ImageIcon,
  ShieldCheck,
  Upload,
  UserRound,
  X,
  XCircle,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  cn,
  documentTypeLabels,
  downloadCSV,
  formatDateTime,
  verificationStatus,
} from '../../lib/utils'
import {
  Avatar,
  Badge,
  Button,
  DataTable,
  Drawer,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  SearchInput,
  StatCard,
  StatusBadge,
  Tabs,
} from '../../components/ui'

export default function AdminVerification() {
  const { verificationRequests, customers, drivers, vehicles, reviewVerification, toast } = useApp()
  const [tab, setTab] = useState('pending')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [reason, setReason] = useState('')

  const subjectOf = (r) =>
    r.subjectType === 'driver'
      ? drivers.find((d) => d.id === r.subjectId)
      : customers.find((c) => c.id === r.subjectId)

  const sorted = useMemo(
    () => [...verificationRequests].sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)),
    [verificationRequests],
  )

  const filtered = useMemo(
    () =>
      sorted.filter((r) => {
        if (tab !== 'all' && r.status !== tab) return false
        if (query) {
          const subject = subjectOf(r)
          const q = query.toLowerCase()
          return `${r.id} ${r.subjectId} ${subject?.name || ''} ${r.fileName} ${r.type}`.toLowerCase().includes(q)
        }
        return true
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sorted, tab, query, customers, drivers],
  )

  const current = selected ? verificationRequests.find((r) => r.id === selected) : null
  const currentSubject = current ? subjectOf(current) : null
  const currentVehicle = current?.subjectType === 'driver' ? vehicles.find((v) => v.id === currentSubject?.vehicleId) : null

  const pending = verificationRequests.filter((r) => r.status === 'pending')
  const approved = verificationRequests.filter((r) => r.status === 'approved')
  const rejected = verificationRequests.filter((r) => r.status === 'rejected')

  const approve = (r) => {
    reviewVerification(r.id, 'approved')
    setSelected(null)
  }

  const exportCsv = () => {
    downloadCSV('movego-verificaciones.csv', [
      ['MOVEGO · Verificaciones (DEMO)'],
      [],
      ['ID', 'Tipo de sujeto', 'Sujeto', 'Nombre', 'Documento', 'Estado', 'Enviado', 'Revisado', 'Revisor'],
      ...filtered.map((r) => [
        r.id,
        r.subjectType,
        r.subjectId,
        subjectOf(r)?.name || '—',
        documentTypeLabels[r.type] || r.type,
        r.status,
        formatDateTime(r.submittedAt),
        r.reviewedAt ? formatDateTime(r.reviewedAt) : '',
        r.reviewer || '',
      ]),
      [],
      ['Datos ficticios de demostración.'],
    ])
    toast('Expedientes exportados.', 'success')
  }

  const columns = [
    { key: 'id', label: 'Solicitud', sortable: true, render: (r) => <div><p className="font-bold text-ink-900">{r.id}</p><p className="text-[10px] text-ink-400">{formatDateTime(r.submittedAt)}</p></div> },
    {
      key: 'subjectId',
      label: 'Sujeto',
      sortable: true,
      render: (r) => {
        const subject = subjectOf(r)
        return (
          <div className="flex items-center gap-2">
            <Avatar name={subject?.name || r.subjectId} size={28} src={subject?.faceSnapshot || undefined} />
            <div>
              <p className="text-[11.5px] font-semibold text-ink-700">{subject?.name || r.subjectId}</p>
              <p className="text-[9.5px] text-ink-400">{r.subjectType === 'driver' ? 'Conductor' : 'Cliente'} · {r.subjectId}</p>
            </div>
          </div>
        )
      },
    },
    { key: 'type', label: 'Documento', sortable: true, render: (r) => <Badge tone="slate">{documentTypeLabels[r.type] || r.type}</Badge> },
    { key: 'fileName', label: 'Archivo', render: (r) => <span className="text-[10.5px] text-ink-500">{r.fileName}</span> },
    { key: 'status', label: 'Estado', sortable: true, render: (r) => <StatusBadge map={verificationStatus} value={r.status} /> },
    { key: 'reviewer', label: 'Revisor', render: (r) => <span className="text-[10.5px] text-ink-400">{r.reviewer || '—'}</span> },
    { key: 'actions', label: '', render: () => <ChevronRight className="h-4 w-4 text-ink-300" /> },
  ]

  return (
    <div>
      <PageHeader
        title="Verificación"
        subtitle="Revisión de identidad, permisos y documentación de clientes y conductores."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>Exportar</Button>
            <Badge tone={pending.length ? 'amber' : 'green'} dot>{pending.length} pendientes</Badge>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Pendientes" value={pending.length} icon={Clock3} tone="amber" sub="Requieren decisión" />
        <StatCard label="Aprobadas" value={approved.length} icon={CheckCircle2} tone="green" sub="Histórico simulado" />
        <StatCard label="Rechazadas" value={rejected.length} icon={XCircle} tone="red" sub="Con motivo" />
        <StatCard label="Total expedientes" value={verificationRequests.length} icon={ShieldCheck} tone="brand" sub="Clientes y conductores" />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'pending', label: 'Pendientes', count: pending.length },
              { id: 'approved', label: 'Aprobadas', count: approved.length },
              { id: 'rejected', label: 'Rechazadas', count: rejected.length },
              { id: 'all', label: 'Todas', count: verificationRequests.length },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Nombre, ID, archivo…" className="sm:w-64" />
        </div>
        <DataTable
          columns={columns}
          data={filtered}
          pageSize={8}
          initialSort={{ key: 'submittedAt', dir: 'desc', sortValue: (r) => new Date(r.submittedAt).getTime() }}
          onRowClick={(r) => setSelected(r.id)}
          empty={<EmptyState icon={BadgeCheck} title="Sin solicitudes" description="No hay verificaciones que coincidan con el filtro." />}
        />
      </div>

      <Drawer
        open={!!current}
        onClose={() => setSelected(null)}
        title={current ? documentTypeLabels[current.type] || current.type : ''}
        subtitle={current ? `${current.id} · ${currentSubject?.name || current.subjectId} · ${formatDateTime(current.submittedAt)}` : ''}
        width="max-w-2xl"
        footer={
          current && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setSelected(null)}>Cerrar</Button>
              {current.status === 'pending' ? (
                <>
                  <Button variant="danger" size="sm" icon={X} onClick={() => { setRejectTarget(current); setReason(''); setSelected(null) }}>Rechazar</Button>
                  <Button variant="success" size="sm" icon={Check} onClick={() => approve(current)}>Aprobar documento</Button>
                </>
              ) : (
                <Badge tone={current.status === 'approved' ? 'green' : 'red'}>{current.status === 'approved' ? 'Documento aprobado' : 'Documento rechazado'}</Badge>
              )}
            </div>
          )
        }
      >
        {current && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge map={verificationStatus} value={current.status} />
              <Badge tone="slate">{current.subjectType === 'driver' ? 'Conductor' : 'Cliente'}</Badge>
              <Badge tone="slate">{current.fileName}</Badge>
            </div>

            <div className="overflow-hidden rounded-2xl border border-ink-200 bg-ink-50">
              {current.faceImage ? (
                <div className="relative">
                  <img src={current.faceImage} alt="Captura de verificación simulada" className="h-56 w-full object-cover" />
                  <span className="absolute left-2 top-2 rounded bg-navy-950/80 px-1.5 py-0.5 text-[9px] font-bold text-white">CAPTURA DEMO</span>
                </div>
              ) : (
                <div className="flex h-56 flex-col items-center justify-center bg-[radial-gradient(circle_at_30%_20%,rgba(37,99,235,0.10),transparent_55%),radial-gradient(circle_at_75%_75%,rgba(15,118,110,0.12),transparent_55%)] text-center">
                  {current.type === 'face' ? <Fingerprint className="h-10 w-10 text-brand-300" /> : <FileText className="h-10 w-10 text-brand-300" />}
                  <p className="mt-2 text-[12px] font-bold text-ink-600">{current.fileName}</p>
                  <p className="mt-0.5 text-[10px] text-ink-400">Vista previa simulada · el archivo real no existe</p>
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[9.5px] font-semibold text-ink-500 shadow-sm"><ImageIcon className="h-3 w-3" /> Documento de demostración</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-ink-200 p-3">
              <Avatar name={currentSubject?.name || current.subjectId} size={38} src={currentSubject?.faceSnapshot || undefined} />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-bold text-ink-900">{currentSubject?.name || current.subjectId}</p>
                <p className="text-[10px] text-ink-400">{currentSubject?.email || '—'} · {currentSubject?.phone || '—'}</p>
              </div>
              <Badge tone={currentSubject?.verification === 'approved' || (currentSubject?.verification?.face === 'approved' && currentSubject?.verification?.identity === 'approved') ? 'green' : 'amber'}>
                {current.subjectType === 'driver'
                  ? currentSubject?.verification === 'approved' ? 'Verificado' : 'En revisión'
                  : currentSubject?.verification?.identity === 'approved' && currentSubject?.verification?.face === 'approved' ? 'Verificado' : 'En revisión'}
              </Badge>
            </div>

            {currentVehicle && (
              <div className="rounded-xl border border-ink-100 p-3 text-[10.5px] text-ink-500">
                <p className="font-semibold text-ink-700">{currentVehicle.make} {currentVehicle.model} · {currentVehicle.plate}</p>
                <p>Seguro {currentVehicle.insuranceProvider} · Póliza {currentVehicle.insurancePolicy}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {[
                ['Enviado', formatDateTime(current.submittedAt)],
                ['Revisado', current.reviewedAt ? formatDateTime(current.reviewedAt) : 'Pendiente'],
                ['Revisor', current.reviewer || 'Sin asignar'],
                ['Tipo', current.subjectType === 'driver' ? 'Conductor' : 'Cliente'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-ink-50 p-2.5">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">{k}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-ink-800">{v}</p>
                </div>
              ))}
            </div>

            {current.note && (
              <div className={cn('rounded-xl p-3 text-[10.5px] leading-relaxed', current.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800')}>
                <b>Nota de revisión:</b> {current.note}
              </div>
            )}

            <div className="flex items-start gap-2 rounded-xl border border-ink-200 p-3 text-[10px] leading-relaxed text-ink-400">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              La aprobación actualiza el estado del sujeto en toda la demo (cliente o conductor). No se valida ningún documento real.
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        title="Rechazar verificación"
        description={rejectTarget ? `${rejectTarget.id} · ${documentTypeLabels[rejectTarget.type]}` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>Cancelar</Button>
            <Button
              variant="danger"
              icon={XCircle}
              onClick={() => {
                reviewVerification(rejectTarget.id, 'rejected', reason || 'Documentación no válida en la simulación.')
                setRejectTarget(null)
                setReason('')
              }}
            >
              Rechazar documento
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="rounded-xl bg-red-50 p-3 text-[11.5px] leading-relaxed text-red-700">
            El documento quedará rechazado y el usuario deberá volver a enviarlo. El motivo se mostrará en su expediente.
          </div>
          <Field label="Motivo del rechazo" hint="Opcional; se usará un motivo genérico si se deja vacío.">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="input min-h-[90px] text-[12px]"
              placeholder="Ej. La imagen está borrosa o el documento no coincide con los datos."
            />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
