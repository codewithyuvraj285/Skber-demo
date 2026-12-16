import { useMemo, useState } from 'react'
import {
  BadgeCheck,
  Camera,
  Check,
  CheckCircle2,
  Clock3,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  UserRound,
  XCircle,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { cn, documentTypeLabels, formatDateTime, verificationStatus } from '../../lib/utils'
import {
  Badge,
  Button,
  EmptyState,
  InfoBanner,
  Modal,
  PageHeader,
  StatusBadge,
} from '../../components/ui'
import { CameraPreview, DocumentUpload } from '../../components/Camera'

const DOCS = [
  { key: 'face', title: 'Verificación facial', description: 'Selfie de demostración para la validación biométrica simulada.', icon: UserRound },
  { key: 'identity', title: 'Documento de identidad', description: 'DNI, NIE o pasaporte ficticio en imagen o PDF.', icon: FileText },
  { key: 'license', title: 'Permiso de conducir', description: 'Permiso de conducir vigente (documento de demo).', icon: FileText },
  { key: 'insurance', title: 'Seguro del vehículo', description: 'Póliza del vehículo asignado. No se valida con la aseguradora.', icon: ShieldCheck },
  { key: 'permit', title: 'Permiso VTC', description: 'Autorización de transporte con conductor de la demo.', icon: BadgeCheck },
]

export default function DriverVerification() {
  const { session, drivers, vehicles, verificationRequests, uploadVerification, toast } = useApp()
  const driver = drivers.find((d) => d.id === session.driverId) || drivers[0]
  const vehicle = vehicles.find((v) => v.id === driver?.vehicleId)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [docOpen, setDocOpen] = useState(null)
  const [captured, setCaptured] = useState(null)

  const myRequests = useMemo(
    () =>
      verificationRequests
        .filter((v) => v.subjectType === 'driver' && v.subjectId === driver?.id)
        .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)),
    [verificationRequests, driver],
  )
  const docs = driver?.docs || {}
  const approved = DOCS.filter((d) => docs[d.key] === 'approved').length
  const pending = DOCS.filter((d) => docs[d.key] === 'pending').length
  const progress = Math.round((approved / DOCS.length) * 100)

  const latestFor = (key) => myRequests.find((r) => r.type === key)

  const submitFace = (image) => {
    uploadVerification({
      subjectType: 'driver',
      subjectId: driver.id,
      type: 'face',
      fileName: 'selfie_conductor_demo.jpg',
      faceImage: image || null,
    })
    setCameraOpen(false)
    setCaptured(null)
    toast('Selfie enviada para revisión simulada.', 'success', 'Verificación facial')
  }

  return (
    <div>
      <PageHeader
        title="Documentación y verificación"
        subtitle="Requisitos de la cuenta de conductor. La aprobación se realiza manualmente desde administración."
        actions={
          <Badge tone={approved === DOCS.length ? 'green' : pending ? 'amber' : 'slate'} dot>
            {approved === DOCS.length ? 'Verificado' : pending ? `${pending} pendiente(s)` : 'Incompleto'}
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_330px]">
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-ink-100 bg-gradient-to-r from-emerald-50/70 to-teal-50/40 p-5 sm:flex-row sm:items-center">
              <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                <ShieldCheck className="h-6 w-6" />
                <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full border-2 border-white bg-navy-950 text-[9px] font-bold">{approved}/{DOCS.length}</span>
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[16px] font-extrabold tracking-tight text-ink-950">
                  {approved === DOCS.length ? 'Documentación completa' : 'Completa tu expediente'}
                </h2>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-500">
                  {approved === DOCS.length
                    ? 'Todos los documentos están aprobados en la simulación.'
                    : 'Sube cada documento y espera la revisión simulada del equipo de operaciones.'}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/80">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700">{progress}%</span>
                </div>
              </div>
            </div>

            <div className="divide-y divide-ink-100">
              {DOCS.map((doc) => {
                const status = docs[doc.key] || 'unverified'
                const latest = latestFor(doc.key)
                return (
                  <div key={doc.key} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
                    <span
                      className={cn(
                        'grid h-11 w-11 shrink-0 place-items-center rounded-xl',
                        status === 'approved' ? 'bg-emerald-50 text-emerald-600' : status === 'pending' ? 'bg-amber-50 text-amber-600' : status === 'rejected' ? 'bg-red-50 text-red-600' : 'bg-ink-100 text-ink-500',
                      )}
                    >
                      {status === 'approved' ? <CheckCircle2 className="h-5 w-5" /> : status === 'pending' ? <Clock3 className="h-5 w-5" /> : status === 'rejected' ? <XCircle className="h-5 w-5" /> : <doc.icon className="h-5 w-5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[13px] font-bold text-ink-900">{doc.title}</h3>
                        <StatusBadge map={verificationStatus} value={status} />
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-ink-500">{doc.description}</p>
                      {latest && (
                        <p className="mt-1 text-[10px] text-ink-400">
                          {latest.fileName} · {formatDateTime(latest.submittedAt)}
                          {latest.note ? ` · ${latest.note}` : ''}
                        </p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant={status === 'approved' ? 'secondary' : 'primary'}
                      icon={doc.key === 'face' ? Camera : Upload}
                      onClick={() => (doc.key === 'face' ? setCameraOpen(true) : setDocOpen(doc.key))}
                    >
                      {status === 'approved' ? 'Renovar' : status === 'pending' ? 'Reenviar' : 'Subir'}
                    </Button>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
              <div>
                <h3 className="text-[13px] font-bold text-ink-900">Historial de envíos</h3>
                <p className="text-[10.5px] text-ink-400">Solicitudes de verificación del conductor</p>
              </div>
              <Badge tone="slate">{myRequests.length}</Badge>
            </div>
            {myRequests.length === 0 ? (
              <EmptyState icon={ShieldCheck} title="Sin envíos" description="Sube tu primer documento para iniciar la verificación simulada." />
            ) : (
              <div className="divide-y divide-ink-50">
                {myRequests.map((r) => (
                  <div key={r.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-100 text-ink-500"><FileText className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11.5px] font-semibold text-ink-800">{documentTypeLabels[r.type] || r.type}</p>
                      <p className="text-[10px] text-ink-400">{r.id} · {formatDateTime(r.submittedAt)}{r.reviewer ? ` · ${r.reviewer}` : ''}</p>
                    </div>
                    <StatusBadge map={verificationStatus} value={r.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <InfoBanner tone="amber" icon={ShieldAlert}>
            Todos los documentos, selfies y aprobaciones son simulados. No se realiza verificación de identidad real ni se envían archivos a servidores externos.
          </InfoBanner>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400"><Sparkles className="h-3.5 w-3.5" /> Requisitos</p>
            <ul className="mt-2.5 space-y-2 text-[10.5px] text-ink-500">
              {[
                'Ser mayor de 18 años (simulación).',
                'Permiso de conducir en vigor.',
                'Vehículo con seguro y permiso VTC.',
                'Verificación facial y documental.',
                'Aprobación manual de operaciones.',
              ].map((t) => (
                <li key={t} className="flex items-start gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" /> {t}</li>
              ))}
            </ul>
          </div>

          {vehicle && (
            <div className="card p-5">
              <p className="text-[11px] font-bold text-ink-800">Vehículo asignado</p>
              <p className="mt-1 text-[12px] font-semibold text-ink-900">{vehicle.make} {vehicle.model} · {vehicle.plate}</p>
              <div className="mt-2 space-y-1.5 text-[10px] text-ink-500">
                <p className="flex justify-between"><span>Seguro</span><span className="font-semibold text-ink-800">{vehicle.insuranceProvider}</span></p>
                <p className="flex justify-between"><span>Póliza</span><span className="font-semibold text-ink-800">{vehicle.insurancePolicy}</span></p>
                <p className="flex justify-between"><span>Permiso VTC</span><span className="font-semibold text-ink-800">{vehicle.permitNumber}</span></p>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50 to-sky-50/40 p-4">
            <BadgeCheck className="h-5 w-5 text-brand-600" />
            <p className="mt-2 text-[12px] font-bold text-brand-900">¿Cómo se aprueba?</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-brand-700/70">
              Ve al panel de administración → Verificación y aprueba o rechaza cada solicitud. Los cambios se reflejan aquí al instante.
            </p>
          </div>
        </div>
      </div>

      <Modal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        title="Verificación facial del conductor (demo)"
        description="Usa la cámara o una captura simulada. No se realiza biometría real."
        size="lg"
      >
        <CameraPreview
          mode="photo"
          onCapture={(capture) => {
            if (capture.type === 'photo') setCaptured(capture.image)
          }}
          onClose={() => setCameraOpen(false)}
        />
        {captured && (
          <div className="mt-4 flex justify-end">
            <Button icon={Check} onClick={() => submitFace(captured)}>Enviar selfie demo</Button>
          </div>
        )}
      </Modal>

      <Modal
        open={!!docOpen}
        onClose={() => setDocOpen(null)}
        title={docOpen ? `${documentTypeLabels[docOpen]} (demo)` : ''}
        description="Sube un archivo ficticio. El contenido no se analiza ni se envía."
      >
        <DocumentUpload
          label={docOpen ? `Seleccionar ${documentTypeLabels[docOpen].toLowerCase()}` : 'Seleccionar documento'}
          onFile={({ name }) => {
            uploadVerification({
              subjectType: 'driver',
              subjectId: driver.id,
              type: docOpen,
              fileName: name,
            })
            setDocOpen(null)
          }}
        />
        <InfoBanner tone="slate" className="mt-3">
          Se aceptan imágenes o PDF de hasta 4 MB. En un sistema real se validaría la autenticidad del documento.
        </InfoBanner>
      </Modal>
    </div>
  )
}
