import { BRAND, VEHICLE_CATEGORIES } from '../config/brand'

export const cn = (...classes) => classes.filter(Boolean).join(' ')

export const money = (value, currency = 'EUR', locale = 'es-ES') =>
  new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0)

export const compactNumber = (value, locale = 'es-ES') =>
  new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(
    Number(value) || 0,
  )

export const number = (value, locale = 'es-ES') =>
  new Intl.NumberFormat(locale).format(Number(value) || 0)

export const formatDate = (iso, locale = 'es-ES', opts = {}) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...opts,
  })
}

export const formatDateTime = (iso, locale = 'es-ES') => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return `${d.toLocaleDateString(locale, {
    day: '2-digit',
    month: 'short',
  })} · ${d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}`
}

export const formatTime = (iso, locale = 'es-ES') => {
  if (!iso) return '—'
  return new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
}

export const relativeTime = (iso, locale = 'es-ES') => {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.round(diff / 60000)
  if (mins < 1) return locale === 'es' ? 'ahora' : 'now'
  if (mins < 60) return locale === 'es' ? `hace ${mins} min` : `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return locale === 'es' ? `hace ${hours} h` : `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return locale === 'es' ? `hace ${days} d` : `${days} d ago`
  return formatDate(iso, locale)
}

export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')

const AVATAR_GRADIENTS = [
  ['#1d4ed8', '#38bdf8'],
  ['#0f766e', '#34d399'],
  ['#7c3aed', '#c084fc'],
  ['#b45309', '#fbbf24'],
  ['#be123c', '#fb7185'],
  ['#334155', '#94a3b8'],
  ['#0369a1', '#7dd3fc'],
]

export const avatarGradient = (seed = '') => {
  const sum = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0)
  return AVATAR_GRADIENTS[sum % AVATAR_GRADIENTS.length]
}

export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

export const shortId = (prefix) =>
  `${prefix}-${Math.floor(10000 + Math.random() * 89999)}`

export const haversineKm = (a, b) => {
  if (!a || !b) return 0
  const R = 6371
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const lat1 = (a.lat * Math.PI) / 180
  const lat2 = (b.lat * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

// A gentle synthetic "street route" between two points. This is a demo:
// no routing provider is called, and the resulting polyline is clearly
// labelled as a simulated route in the product.
export const buildRoute = (from, to, points = 28) => {
  if (!from || !to) return []
  const route = []
  const midLat = (from.lat + to.lat) / 2
  const midLng = (from.lng + to.lng) / 2
  const dx = to.lng - from.lng
  const dy = to.lat - from.lat
  const curve = 0.13 + (Math.abs(dx + dy) * 37) % 0.08
  for (let i = 0; i <= points; i += 1) {
    const t = i / points
    const wobble = Math.sin(t * Math.PI) * curve
    const lat = from.lat + (to.lat - from.lat) * t + wobble * dx
    const lng = from.lng + (to.lng - from.lng) * t - wobble * dy
    // small orthogonal jitter creates a more "street-like" line
    const jitter = Math.sin(t * Math.PI * 3.2) * 0.0011
    route.push([lat + jitter, lng - jitter / 2])
  }
  route[0] = [from.lat, from.lng]
  route[route.length - 1] = [to.lat, to.lng]
  route.midLat = midLat
  route.midLng = midLng
  return route
}

export const pointAlongRoute = (route, progress = 0) => {
  if (!route || route.length === 0) return null
  const p = Math.max(0, Math.min(1, progress))
  const total = route.length - 1
  const idx = Math.min(total - 1, Math.floor(p * total))
  const segmentT = p * total - idx
  const a = route[idx]
  const b = route[idx + 1] || route[idx]
  return [a[0] + (b[0] - a[0]) * segmentT, a[1] + (b[1] - a[1]) * segmentT]
}

export const categoryById = (id) => VEHICLE_CATEGORIES.find((c) => c.id === id) || VEHICLE_CATEGORIES[1]

export const estimateFare = (categoryId, distanceKm, durationMin, surge = 1) => {
  const cat = categoryById(categoryId)
  const raw = (cat.base + cat.perKm * distanceKm + cat.perMin * durationMin) * surge
  return Math.max(cat.minimum, Math.round(raw * 100) / 100)
}

export const estimateTrip = (from, to, categoryId) => {
  const straight = haversineKm(from, to)
  const distanceKm = Math.max(0.7, Math.round(straight * 1.28 * 10) / 10)
  const durationMin = Math.max(5, Math.round((distanceKm / 23) * 60 + 3))
  return {
    distanceKm,
    durationMin,
    fare: estimateFare(categoryId, distanceKm, durationMin),
  }
}

export const tripStatus = {
  searching: { es: 'Buscando conductor', en: 'Finding driver', tone: 'blue', dot: 'bg-blue-500' },
  accepted: { es: 'Conductor asignado', en: 'Driver assigned', tone: 'indigo', dot: 'bg-indigo-500' },
  arriving: { es: 'En camino', en: 'On the way', tone: 'amber', dot: 'bg-amber-500' },
  arrived: { es: 'En el punto de recogida', en: 'At pickup', tone: 'amber', dot: 'bg-amber-500' },
  in_progress: { es: 'Viaje en curso', en: 'Trip in progress', tone: 'green', dot: 'bg-emerald-500' },
  completed: { es: 'Completado', en: 'Completed', tone: 'green', dot: 'bg-emerald-500' },
  cancelled: { es: 'Cancelado', en: 'Cancelled', tone: 'red', dot: 'bg-red-500' },
}

export const paymentStatus = {
  completed: { es: 'Pagado', en: 'Paid', tone: 'green' },
  pending: { es: 'Pendiente', en: 'Pending', tone: 'amber' },
  refunded: { es: 'Reembolsado', en: 'Refunded', tone: 'slate' },
  failed: { es: 'Fallido', en: 'Failed', tone: 'red' },
}

export const verificationStatus = {
  approved: { es: 'Aprobado', en: 'Approved', tone: 'green' },
  pending: { es: 'Pendiente', en: 'Pending', tone: 'amber' },
  rejected: { es: 'Rechazado', en: 'Rejected', tone: 'red' },
  unverified: { es: 'Sin verificar', en: 'Unverified', tone: 'slate' },
}

export const documentTypeLabels = {
  face: 'Verificación facial',
  identity: 'Documento de identidad',
  license: 'Permiso de conducir',
  insurance: 'Seguro del vehículo',
  permit: 'Permiso VTC',
  vehicle: 'Ficha técnica del vehículo',
}

export const TONE_CLASSES = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
  violet: 'bg-violet-50 text-violet-700 border-violet-200',
  teal: 'bg-teal-50 text-teal-700 border-teal-200',
}

export const statusLabel = (map, key, locale = 'es') => map[key]?.[locale] || map[key]?.es || key || '—'

export const docStatus = (dateIso) => {
  if (!dateIso) return { key: 'missing', label: 'Sin fecha' }
  const days = Math.ceil((new Date(dateIso).getTime() - Date.now()) / 86400000)
  if (days < 0) return { key: 'expired', label: 'Caducado', days }
  if (days <= 45) return { key: 'expiring', label: `Caduca en ${days} d`, days }
  return { key: 'valid', label: 'Vigente', days }
}

export const toISODateInput = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '')

export const downloadCSV = (filename, rows) => {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = rows.map((row) => row.map(escape).join(',')).join('\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export const clamp = (n, min, max) => Math.max(min, Math.min(max, n))

export const priceBreakdown = (categoryId, distanceKm, durationMin) => {
  const cat = categoryById(categoryId)
  return {
    base: cat.base,
    distance: Math.round(cat.perKm * distanceKm * 100) / 100,
    time: Math.round(cat.perMin * durationMin * 100) / 100,
  }
}

export const paymentMethodLabel = (method, locale = 'es') => {
  const map = {
    card: { es: 'Tarjeta •••• 4242', en: 'Card •••• 4242' },
    wallet: { es: 'Monedero MOVEGO', en: 'MOVEGO Wallet' },
    cash: { es: 'Efectivo', en: 'Cash' },
    bizum: { es: 'Bizum', en: 'Bizum' },
  }
  return map[method]?.[locale] || method
}

export const supportStatus = {
  open: { es: 'Abierto', en: 'Open', tone: 'blue' },
  pending: { es: 'En espera', en: 'Pending', tone: 'amber' },
  in_progress: { es: 'En proceso', en: 'In progress', tone: 'violet' },
  resolved: { es: 'Resuelto', en: 'Resolved', tone: 'green' },
  closed: { es: 'Cerrado', en: 'Closed', tone: 'slate' },
}

export const priority = {
  low: { es: 'Baja', en: 'Low', tone: 'slate' },
  medium: { es: 'Media', en: 'Medium', tone: 'blue' },
  high: { es: 'Alta', en: 'High', tone: 'amber' },
  urgent: { es: 'Urgente', en: 'Urgent', tone: 'red' },
}

export const getDefaultCurrency = () => BRAND.defaultCurrency
