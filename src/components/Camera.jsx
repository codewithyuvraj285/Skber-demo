import { useEffect, useRef, useState } from 'react'
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Upload,
  Video,
} from 'lucide-react'
import { cn } from '../lib/utils'
import { Button, InfoBanner } from './ui'

export function CameraPreview({ onCapture, onClose, mode = 'photo' }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [status, setStatus] = useState('idle') // idle | requesting | live | denied | unsupported
  const [error, setError] = useState('')
  const [snapshot, setSnapshot] = useState(null)
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const recorderRef = useRef(null)

  const stop = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }

  useEffect(() => () => stop(), [])

  useEffect(() => {
    if (!recording) return undefined
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(t)
  }, [recording])

  const request = async () => {
    setStatus('requesting')
    setError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }
      setStatus('live')
      if (mode === 'record') {
        setRecording(true)
        setSeconds(0)
      }
    } catch (e) {
      setStatus('denied')
      setError(
        e?.name === 'NotAllowedError'
          ? 'Permiso de cámara denegado. Puedes continuar con la simulación.'
          : 'No se ha podido acceder a la cámara. Puedes continuar con la simulación.',
      )
    }
  }

  const capture = () => {
    if (!videoRef.current || status !== 'live') return
    const video = videoRef.current
    const canvas = document.createElement('canvas')
    canvas.width = 480
    canvas.height = 360
    const ctx = canvas.getContext('2d')
    const vw = video.videoWidth || 640
    const vh = video.videoHeight || 480
    const scale = Math.max(canvas.width / vw, canvas.height / vh)
    const sw = canvas.width / scale
    const sh = canvas.height / scale
    ctx.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height)
    setSnapshot(canvas.toDataURL('image/jpeg', 0.72))
  }

  const toggleRecording = () => {
    if (recording) {
      setRecording(false)
      onCapture?.({ type: 'recording', duration: seconds })
    } else {
      setRecording(true)
      setSeconds(0)
    }
  }

  const useSnapshot = () => {
    onCapture?.({ type: 'photo', image: snapshot })
    stop()
  }

  const simulated = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 480
    canvas.height = 360
    const ctx = canvas.getContext('2d')
    const grad = ctx.createLinearGradient(0, 0, 480, 360)
    grad.addColorStop(0, '#1e3a8a')
    grad.addColorStop(1, '#0b1424')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 480, 360)
    ctx.fillStyle = 'rgba(255,255,255,0.10)'
    ctx.beginPath()
    ctx.arc(240, 150, 62, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.beginPath()
    ctx.ellipse(240, 320, 120, 90, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#93c5fd'
    ctx.font = '600 18px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('CAPTURA SIMULADA · DEMO', 240, 330)
    const data = canvas.toDataURL('image/jpeg', 0.8)
    setSnapshot(data)
    setStatus('live')
    if (mode === 'record') {
      setRecording(true)
      setSeconds(0)
    }
  }

  return (
    <div>
      <InfoBanner tone="amber" icon={ShieldAlert}>
        Vista de cámara <strong>de demostración</strong>. No se realiza biometría, grabación continua ni subida de vídeo. El acceso a la cámara requiere tu permiso explícito.
      </InfoBanner>

      <div className="relative mt-4 aspect-[4/3] overflow-hidden rounded-2xl border border-navy-800 bg-navy-950">
        {snapshot ? (
          <img src={snapshot} alt="Captura de demostración" className="h-full w-full object-cover" />
        ) : status === 'live' ? (
          <video ref={videoRef} muted playsInline className="h-full w-full scale-x-[-1] object-cover" />
        ) : (
          <div className="absolute inset-0 grid place-items-center">
            <div className="text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-white/10 bg-white/5 text-white/50">
                {mode === 'record' ? <Video className="h-6 w-6" /> : <Camera className="h-6 w-6" />}
              </span>
              <p className="mt-3 text-[12px] font-semibold text-white/70">
                {status === 'denied' ? 'Cámara no disponible' : status === 'unsupported' ? 'Cámara no compatible' : 'Vista previa de demostración'}
              </p>
              <p className="mt-1 max-w-[240px] text-[10.5px] leading-relaxed text-white/35">
                {status === 'requesting' ? 'Solicitando permiso…' : 'Puedes conceder acceso a la cámara o usar la simulación.'}
              </p>
            </div>
          </div>
        )}
        {status === 'live' && (
          <div className="absolute inset-x-3 top-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 rounded-full bg-black/50 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur">
              <span className={cn('h-1.5 w-1.5 rounded-full', recording ? 'animate-pulse bg-red-500' : 'bg-emerald-400')} />
              {recording ? 'REC · DEMO' : 'EN VIVO · DEMO'}
            </span>
            {recording && <span className="rounded bg-black/50 px-2 py-1 font-mono text-[10px] text-white backdrop-blur">{formatSec(seconds)}</span>}
          </div>
        )}
        {status === 'requesting' && (
          <div className="absolute inset-0 grid place-items-center bg-navy-950/60">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </div>
        )}
      </div>

      {error && <p className="mt-2 text-[11px] font-medium text-amber-700">{error}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {status !== 'live' ? (
          <>
            <Button icon={Camera} onClick={request} disabled={status === 'requesting'}>
              Activar cámara
            </Button>
            <Button variant="secondary" icon={ImageIcon} onClick={simulated}>
              Usar captura simulada
            </Button>
          </>
        ) : (
          <>
            {mode === 'record' ? (
              <Button
                variant={recording ? 'danger' : 'success'}
                icon={recording ? CameraOff : Video}
                onClick={toggleRecording}
              >
                {recording ? 'Detener grabación demo' : 'Iniciar grabación demo'}
              </Button>
            ) : (
              <>
                <Button icon={Camera} onClick={capture}>Capturar foto</Button>
                <Button variant="secondary" icon={RefreshCw} onClick={() => { setSnapshot(null); setStatus('idle') }}>
                  Repetir
                </Button>
              </>
            )}
            {snapshot && <Button variant="success" icon={CheckCircle2} onClick={useSnapshot}>Usar esta captura</Button>}
          </>
        )}
        {onClose && <Button variant="ghost" onClick={() => { stop(); onClose() }}>Cerrar</Button>}
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[10px] text-ink-400">
        <Camera className="h-3 w-3" /> La transmisión se detiene al cerrar. No se guarda ningún vídeo.
      </p>
    </div>
  )
}

export function formatSec(total = 0) {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function DocumentUpload({ label = 'Subir documento', accept = 'image/*,.pdf', onFile, hint }) {
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef(null)
  const handleFile = (file) => {
    if (!file) return
    setError('')
    if (file.size > 4 * 1024 * 1024) {
      setError('El archivo supera los 4 MB de la demo. Elige uno más pequeño.')
      return
    }
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => onFile?.({ name: file.name, preview: reader.result, type: file.type })
    reader.readAsDataURL(file)
  }
  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-ink-200 bg-ink-50/50 px-4 py-6 text-center transition hover:border-brand-300 hover:bg-brand-50/40"
      >
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-ink-500 shadow-sm"><Upload className="h-4 w-4" /></span>
        <span className="mt-2 text-[12px] font-semibold text-ink-700">{label}</span>
        <span className="mt-0.5 text-[10px] text-ink-400">{hint || 'JPG, PNG o PDF · máx. 4 MB (demo)'}</span>
        {fileName && <span className="mt-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">{fileName}</span>}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      {error && <p className="mt-1.5 text-[10.5px] font-medium text-red-600">{error}</p>}
    </div>
  )
}
