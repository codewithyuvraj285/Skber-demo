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

const CHECKS = [
  {
    key: 'face',
    title: 'Verificación facial',
    description: 'Captura una selfie de demostración para validar que eres tú. Simulación sin biometría real.',
    icon: UserRound,
    action: 'Abrir cámara demo',
  },
  {
    key: 'identity',
    title: 'Documento de identidad',
    description: 'Sube una imagen o PDF ficticio de tu documento. No se valida ningún dato real.',
    icon: FileText,
    action: 'Subir documento demo',
  },
]

export default function CustomerVerification() {
  const {
    session,
    customers,
    verificationRequests,
    uploadVerification,
    toast,
  } = useApp()
  const customer = customers.find((c) => c.id === session.customerId) || customers[0]
  const [cameraOpen, setCameraOpen] = useState(false)
  const [docOpen, setDocOpen] = useState(false)
  const [docType, setDocType] = useState('identity')
  const [captured, setCaptured] = useState(null)

  const myRequests = useMemo(
    () =>
      verificationRequests
        .filter((v) => v.subjectType === 'customer' && v.subjectId === customer?.id)
        .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)),
    [verificationRequests, customer],
  )

  const faceStatus = customer?.verification?.face || 'unverified'
  const identityStatus = customer?.verification?.identity || 'unverified'
  const approvedCount = [faceStatus, identityStatus].filter((s) => s === 'approved').length
  const progress = Math.round((approvedCount / 2) * 100)

  const openDoc = (type) => {
    setDocType(type)
    setDocOpen(true)
  }

  const submitFace = ({ image }) => {
    uploadVerification({
      subjectType: 'customer',
      subjectId: customer.id,
      type: 'face',
      fileName: 'selfie_cliente_demo.jpg',
      faceImage: image || null,
    })
    setCameraOpen(false)
    setCaptured(null)
    toast('Selfie de demostración enviada. La revisión es simulada.', 'success', 'Verificación facial')
  }

  return (
    <div>
      <PageHeader
        title="Verificación"
        subtitle="Completa la verificación simulada de tu cuenta para desbloquear todas las funciones de la demo."
        actions={<Badge tone="amber" dot>KYC simulado</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_330px]">
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-ink-100 bg-gradient-to-r from-brand-50/70 to-sky-50/40 p-5 sm:flex-row sm:items-center">
              <div className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white shadow-glow">
                <ShieldCheck className="h-6 w-6" />
                <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full border-2 border-white bg-emerald-500 text-[9px] font-bold">{approvedCount}/2</span>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[16px] font-extrabold tracking-tight text-ink-950">
                  {approvedCount === 2 ? 'Verificación completa' : 'Verificación de la cuenta'}
                </h2>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-500">
                  {approvedCount === 2
                    ? 'Tu cuenta de demostración está totalmente verificada.'
                    : 'La aprobación es manual y se realiza desde el panel administrativo de la demo.'}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/80">
                    <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
                  </div>
                  <span className="text-[10px] font-bold text-brand-700">{progress}%</span>
                </div>
              </div>
            </div>

            <div className="divide-y divide-ink-100">
              {CHECKS.map((check) => {
                const status = check.key === 'face' ? faceStatus : identityStatus
                const request = myRequests.find((r) => r.type === check.key)
                return (
                  <div key={check.key} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
                    <span
                      className={cn(
                        'grid h-11 w-11 shrink-0 place-items-center rounded-xl',
                        status === 'approved'
                          ? 'bg-emerald-50 text-emerald-600'
                          : status === 'pending'
                            ? 'bg-amber-50 text-amber-600'
                            : status === 'rejected'
                              ? 'bg-red-50 text-red-600'
                              : 'bg-ink-100 text-ink-500',
                      )}
                    >
                      {status === 'approved' ? <CheckCircle2 className="h-5 w-5" /> : status === 'pending' ? <Clock3 className="h-5 w-5" /> : status === 'rejected' ? <XCircle className="h-5 w-5" /> : <check.icon className="h-5 w-5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[13px] font-bold text-ink-900">{check.title}</h3>
                        <StatusBadge map={verificationStatus} value={status} />
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-ink-500">{check.description}</p>
                      {request && (
                        <p className="mt-1 text-[10px] text-ink-400">
                          {request.fileName} · enviado {formatDateTime(request.submittedAt)}
                          {request.note ? ` · ${request.note}` : ''}
                        </p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant={status === 'approved' ? 'secondary' : 'primary'}
                      icon={check.key === 'face' ? Camera : Upload}
                      onClick={() => (check.key === 'face' ? setCameraOpen(true) : openDoc('identity'))}
                    >
                      {status === 'approved' ? 'Volver a verificar' : status === 'pending' ? 'Reenviar' : check.action}
                    </Button>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
              <div>
                <h3 className="text-[13px] font-bold text-ink-900">Historial de verificaciones</h3>
                <p className="text-[10.5px] text-ink-400">Envíos realizados desde esta cuenta</p>
              </div>
              <Badge tone="slate">{myRequests.length}</Badge>
            </div>
            {myRequests.length === 0 ? (
              <EmptyState icon={ShieldCheck} title="Sin verificaciones" description="Cuando envíes un documento aparecerá aquí con su estado." />
            ) : (
              <div className="divide-y divide-ink-50">
                {myRequests.map((r) => (
                  <div key={r.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-100 text-ink-500"><FileText className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11.5px] font-semibold text-ink-800">{documentTypeLabels[r.type] || r.type}</p>
                      <p className="text-[10px] text-ink-400">{r.id} · {formatDateTime(r.submittedAt)}{r.reviewer ? ` · revisado por ${r.reviewer}` : ''}</p>
                    </div>
                    <StatusBadge map={verificationStatus} value={r.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <InfoBanner tone="amber" icon={ShieldAlert}>
            Esta sección es una demostración de KYC. No se realiza reconocimiento facial, no se valida ningún documento y no se envía información a servidores externos.
          </InfoBanner>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400"><Sparkles className="h-3.5 w-3.5" /> Cómo funciona</p>
            <ol className="mt-3 space-y-3">
              {[
                { title: 'Envía tus documentos', text: 'Sube una captura o PDF de demostración. Nada se envía a un servidor.' },
                { title: 'Revisión manual simulada', text: 'El equipo de operaciones aprueba o rechaza desde el panel admin.' },
                { title: 'Resultado inmediato', text: 'El estado se actualiza al instante en tu perfil y en administración.' },
              ].map((step, i) => (
                <li key={step.title} className="flex gap-2.5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-[9px] font-bold text-white">{i + 1}</span>
                  <div>
                    <p className="text-[11.5px] font-semibold text-ink-800">{step.title}</p>
                    <p className="text-[10.5px] leading-relaxed text-ink-400">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="card p-5">
            <p className="text-[11px] font-bold text-ink-800">Privacidad de la demo</p>
            <ul className="mt-2 space-y-1.5 text-[10.5px] text-ink-500">
              {[
                'Las imágenes se guardan en LocalStorage de tu navegador.',
                'Puedes restablecer todos los datos desde el panel admin.',
                'No se utilizan servicios de biometría ni de terceros.',
              ].map((t) => (
                <li key={t} className="flex items-start gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" /> {t}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50 to-sky-50/40 p-4">
            <BadgeCheck className="h-5 w-5 text-brand-600" />
            <p className="mt-2 text-[12px] font-bold text-brand-900">Verificación aprobada en la demo</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-brand-700/70">
              En el panel administrativo → Verificación puedes aprobar las solicitudes de cualquier usuario simulado.
            </p>
          </div>
        </div>
      </div>

      <Modal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        title="Verificación facial (demostración)"
        description="Puedes usar la cámara real de tu dispositivo o una captura simulada."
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
            <Button icon={Check} onClick={() => submitFace({ image: captured })}>
              Enviar selfie de demo
            </Button>
          </div>
        )}
      </Modal>

      <Modal
        open={docOpen}
        onClose={() => setDocOpen(false)}
        title="Documento de identidad (demo)"
        description="Sube un archivo ficticio. El contenido no se analiza."
        size="md"
      >
        <DocumentUpload
          label="Seleccionar documento de identidad"
          onFile={({ name, preview }) => {
            uploadVerification({
              subjectType: 'customer',
              subjectId: customer.id,
              type: docType,
              fileName: name,
              faceImage: preview,
            })
            setDocOpen(false)
          }}
        />
        <InfoBanner tone="slate" className="mt-3">
          Se aceptan imágenes o PDF de hasta 4 MB. El archivo queda en la memoria local de esta demo.
        </InfoBanner>
      </Modal>
    </div>
  )
}
