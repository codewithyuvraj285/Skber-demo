import { estimateTrip, buildRoute, pointAlongRoute } from './utils'
import { PLACES } from './places'

const now = () => new Date()
const iso = (d) => d.toISOString()
const daysAgo = (days, hour = 10, minute = 0) => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}
const hoursAgo = (hours) => new Date(Date.now() - hours * 3600000).toISOString()
const daysAhead = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString()
}
const place = (id) => PLACES.find((p) => p.id === id)

const customers = [
  {
    id: 'c1', name: 'Lucía Fernández', email: 'lucia.fernandez@demo.movego', phone: '+34 612 480 193',
    city: 'Madrid', joined: daysAgo(214), status: 'active', rating: 4.9, trips: 42, spend: 812.4,
    birthDate: '1994-03-18', notes: 'Cliente demo principal. Prefiere MOVEGO Comfort y pago con tarjeta.',
    address: 'Calle de Fuencarral, 78, Centro', verification: { face: 'approved', identity: 'pending' },
    card: '4242', language: 'es',
  },
  {
    id: 'c2', name: 'Andrés Molina', email: 'andres.molina@demo.movego', phone: '+34 623 119 804',
    city: 'Madrid', joined: daysAgo(172), status: 'active', rating: 4.8, trips: 31, spend: 604.2,
    birthDate: '1988-11-02', notes: 'Viajero frecuente para trayectos al aeropuerto.', address: 'Calle de Alcalá, 154, Salamanca',
    verification: { face: 'approved', identity: 'approved' }, card: '1881', language: 'es',
  },
  {
    id: 'c3', name: 'Sofía Ramírez', email: 'sofia.ramirez@demo.movego', phone: '+34 634 762 015',
    city: 'Madrid', joined: daysAgo(120), status: 'active', rating: 5.0, trips: 18, spend: 338.7,
    birthDate: '1997-07-24', notes: 'Solicita conductor que hable inglés.', address: 'Calle de Atocha, 63, Centro',
    verification: { face: 'approved', identity: 'pending' }, card: '9074', language: 'es',
  },
  {
    id: 'c4', name: 'Pablo Herrera', email: 'pablo.herrera@demo.movego', phone: '+34 645 330 927',
    city: 'Madrid', joined: daysAgo(96), status: 'active', rating: 4.7, trips: 12, spend: 221.5,
    birthDate: '1991-01-09', notes: 'Cuenta corporativa — Herrera Legal SLP.', address: 'Paseo de la Castellana, 95, Chamberí',
    verification: { face: 'approved', identity: 'approved' }, card: '3320', language: 'es',
  },
  {
    id: 'c5', name: 'Elena Sanz', email: 'elena.sanz@demo.movego', phone: '+34 656 481 302',
    city: 'Madrid', joined: daysAgo(64), status: 'active', rating: 4.9, trips: 9, spend: 164.2,
    birthDate: '1995-09-13', notes: 'Viaja con mascota pequeña (transportín).', address: 'Calle de Ibiza, 32, Retiro',
    verification: { face: 'pending', identity: 'pending' }, card: '7716', language: 'es',
  },
  {
    id: 'c6', name: 'Miguel Castro', email: 'miguel.castro@demo.movego', phone: '+34 667 092 438',
    city: 'Madrid', joined: daysAgo(51), status: 'active', rating: 4.6, trips: 7, spend: 149.1,
    birthDate: '1985-05-30', notes: 'Solicita factura mensual.', address: 'Calle de Bravo Murillo, 120, Chamberí',
    verification: { face: 'approved', identity: 'approved' }, card: '5502', language: 'es',
  },
  {
    id: 'c7', name: 'Laura Iglesias', email: 'laura.iglesias@demo.movego', phone: '+34 678 254 610',
    city: 'Madrid', joined: daysAgo(33), status: 'blocked', rating: 4.2, trips: 4, spend: 86.3,
    birthDate: '1999-12-01', notes: 'Bloqueada temporalmente: impago reiterado. Revisar el 30/12.',
    address: 'Calle de Toledo, 110, Centro', verification: { face: 'rejected', identity: 'pending' }, card: '4108', language: 'es',
  },
  {
    id: 'c8', name: 'Jorge Benítez', email: 'jorge.benitez@demo.movego', phone: '+34 689 773 125',
    city: 'Madrid', joined: daysAgo(18), status: 'active', rating: 4.8, trips: 3, spend: 48.9,
    birthDate: '1993-04-22', notes: 'Nuevo usuario, alta desde campaña de patrocinio Mahou.', address: 'Calle de Embajadores, 44, Centro',
    verification: { face: 'approved', identity: 'pending' }, card: '6691', language: 'es',
  },
]

const drivers = [
  {
    id: 'd1', name: 'Carlos Mendoza', email: 'carlos.mendoza@demo.movego', phone: '+34 610 552 887',
    city: 'Madrid', joined: daysAgo(430), status: 'online', verification: 'approved', rating: 4.92, trips: 1248,
    acceptance: 96, earnings: 28450.6, licenseNumber: 'L-2840194', licenseExpiry: daysAhead(340),
    vehicleId: 'v1', birthDate: '1983-06-11', notes: 'Conductor demo principal. Turno de mañana y tarde.',
    docs: { face: 'approved', identity: 'approved', license: 'approved', insurance: 'approved', permit: 'pending' },
    faceSnapshot: null, bank: 'ES91 •••• •••• 4021', ratingCount: 1180,
  },
  {
    id: 'd2', name: 'Marta Ruiz', email: 'marta.ruiz@demo.movego', phone: '+34 620 918 347',
    city: 'Madrid', joined: daysAgo(388), status: 'online', verification: 'approved', rating: 4.98, trips: 1675,
    acceptance: 98, earnings: 34210.2, licenseNumber: 'L-2951420', licenseExpiry: daysAhead(512),
    vehicleId: 'v2', birthDate: '1987-02-27', notes: 'Conductora Premium, flota Tesla.', docs: { face: 'approved', identity: 'approved', license: 'approved', insurance: 'approved', permit: 'approved' },
    faceSnapshot: null, bank: 'ES76 •••• •••• 9187', ratingCount: 1540,
  },
  {
    id: 'd3', name: 'Javier Ortega', email: 'javier.ortega@demo.movego', phone: '+34 631 420 766',
    city: 'Madrid', joined: daysAgo(301), status: 'on_trip', verification: 'approved', rating: 4.86, trips: 902,
    acceptance: 93, earnings: 19640.8, licenseNumber: 'L-3104882', licenseExpiry: daysAhead(201),
    vehicleId: 'v3', birthDate: '1979-10-15', notes: 'Especialista en grupos y equipaje voluminoso.',
    docs: { face: 'approved', identity: 'approved', license: 'approved', insurance: 'approved', permit: 'approved' },
    faceSnapshot: null, bank: 'ES12 •••• •••• 1054', ratingCount: 860,
  },
  {
    id: 'd4', name: 'Amina El Amrani', email: 'amina.elamrani@demo.movego', phone: '+34 642 807 199',
    city: 'Madrid', joined: daysAgo(246), status: 'online', verification: 'approved', rating: 4.95, trips: 734,
    acceptance: 97, earnings: 15280.4, licenseNumber: 'L-3210551', licenseExpiry: daysAhead(430),
    vehicleId: 'v4', birthDate: '1990-08-03', notes: 'Conductora Lite con excelentes valoraciones.', docs: { face: 'approved', identity: 'approved', license: 'approved', insurance: 'approved', permit: 'approved' },
    faceSnapshot: null, bank: 'ES22 •••• •••• 7731', ratingCount: 710,
  },
  {
    id: 'd5', name: 'Diego Navarro', email: 'diego.navarro@demo.movego', phone: '+34 653 201 864',
    city: 'Madrid', joined: daysAgo(188), status: 'offline', verification: 'approved', rating: 4.71, trips: 412,
    acceptance: 85, earnings: 8240.9, licenseNumber: 'L-3301287', licenseExpiry: daysAhead(92),
    vehicleId: 'v5', birthDate: '1986-03-21', notes: 'Turno nocturno los fines de semana.', docs: { face: 'approved', identity: 'approved', license: 'approved', insurance: 'approved', permit: 'approved' },
    faceSnapshot: null, bank: 'ES34 •••• •••• 8820', ratingCount: 402,
  },
  {
    id: 'd6', name: 'Paula Gómez', email: 'paula.gomez@demo.movego', phone: '+34 664 985 233',
    city: 'Madrid', joined: daysAgo(12), status: 'offline', verification: 'pending', rating: 0, trips: 0,
    acceptance: 0, earnings: 0, licenseNumber: 'L-3420911', licenseExpiry: daysAhead(650),
    vehicleId: 'v6', birthDate: '1996-09-08', notes: 'Alta pendiente de validar documentación. No puede conectarse.',
    docs: { face: 'pending', identity: 'pending', license: 'pending', insurance: 'pending', permit: 'pending' },
    faceSnapshot: null, bank: 'ES56 •••• •••• 3312', ratingCount: 0,
  },
  {
    id: 'd7', name: 'Sergio Vidal', email: 'sergio.vidal@demo.movego', phone: '+34 675 314 902',
    city: 'Madrid', joined: daysAgo(512), status: 'offline', verification: 'approved', rating: 4.88, trips: 1420,
    acceptance: 94, earnings: 31890.1, licenseNumber: 'L-2741980', licenseExpiry: daysAhead(71),
    vehicleId: 'v7', birthDate: '1981-01-30', notes: 'Seguro del BMW próximo a caducar. Renovación solicitada.',
    docs: { face: 'approved', identity: 'approved', license: 'approved', insurance: 'pending', permit: 'approved' },
    faceSnapshot: null, bank: 'ES60 •••• •••• 5541', ratingCount: 1360,
  },
  {
    id: 'd8', name: 'Lucía Torres', email: 'lucia.torres@demo.movego', phone: '+34 686 475 118',
    city: 'Madrid', joined: daysAgo(140), status: 'online', verification: 'approved', rating: 4.94, trips: 611,
    acceptance: 99, earnings: 11460.3, licenseNumber: 'L-3350128', licenseExpiry: daysAhead(280),
    vehicleId: 'v8', birthDate: '1998-06-19', notes: 'Servicio Moto en zona centro y Salamanca.', docs: { face: 'approved', identity: 'approved', license: 'approved', insurance: 'approved', permit: 'approved' },
    faceSnapshot: null, bank: 'ES89 •••• •••• 6207', ratingCount: 590,
  },
]

const vehicles = [
  { id: 'v1', plate: '4821 KZT', make: 'Toyota', model: 'Prius', year: 2022, color: 'Blanco', category: 'comfort', driverId: 'd1', status: 'available', km: 68210, insuranceProvider: 'Mutua Madrileña', insurancePolicy: 'MM-884201', insuranceExpiry: daysAhead(210), permitNumber: 'VTC-MAD-08421', permitExpiry: daysAhead(320), lastInspection: daysAgo(62), notes: '' },
  { id: 'v2', plate: '7390 LMF', make: 'Tesla', model: 'Model 3', year: 2023, color: 'Azul', category: 'premium', driverId: 'd2', status: 'available', km: 31240, insuranceProvider: 'Mapfre', insurancePolicy: 'MP-991273', insuranceExpiry: daysAhead(160), permitNumber: 'VTC-MAD-09110', permitExpiry: daysAhead(280), lastInspection: daysAgo(41), notes: 'Vehículo 100% eléctrico.' },
  { id: 'v3', plate: '1188 JHK', make: 'Mercedes-Benz', model: 'Vito Tourer', year: 2021, color: 'Negro', category: 'xl', driverId: 'd3', status: 'on_trip', km: 112480, insuranceProvider: 'AXA', insurancePolicy: 'AX-447190', insuranceExpiry: daysAhead(98), permitNumber: 'VTC-MAD-07212', permitExpiry: daysAhead(240), lastInspection: daysAgo(120), notes: 'Configuración de 6 plazas.' },
  { id: 'v4', plate: '9062 MNP', make: 'Seat', model: 'León', year: 2022, color: 'Gris', category: 'lite', driverId: 'd4', status: 'available', km: 74410, insuranceProvider: 'Línea Directa', insurancePolicy: 'LD-220914', insuranceExpiry: daysAhead(38), permitNumber: 'VTC-MAD-08832', permitExpiry: daysAhead(190), lastInspection: daysAgo(81), notes: 'Seguro a renovar en 38 días.' },
  { id: 'v5', plate: '3345 KRT', make: 'Renault', model: 'Clio', year: 2020, color: 'Rojo', category: 'lite', driverId: 'd5', status: 'offline', km: 132600, insuranceProvider: 'Generali', insurancePolicy: 'GN-118004', insuranceExpiry: daysAhead(75), permitNumber: 'VTC-MAD-06673', permitExpiry: daysAhead(120), lastInspection: daysAgo(210), notes: '' },
  { id: 'v6', plate: '5517 LNP', make: 'Kia', model: 'Niro', year: 2023, color: 'Blanco', category: 'comfort', driverId: 'd6', status: 'offline', km: 18920, insuranceProvider: 'Zurich', insurancePolicy: 'ZU-552190', insuranceExpiry: daysAhead(340), permitNumber: 'VTC-MAD-09420', permitExpiry: daysAhead(360), lastInspection: daysAgo(20), notes: 'Alta de vehículo pendiente de aprobación.' },
  { id: 'v7', plate: '7710 JSD', make: 'BMW', model: 'Serie 3', year: 2021, color: 'Negro', category: 'premium', driverId: 'd7', status: 'maintenance', km: 98150, insuranceProvider: 'Allianz', insurancePolicy: 'AL-673008', insuranceExpiry: daysAhead(-9), permitNumber: 'VTC-MAD-07981', permitExpiry: daysAhead(51), lastInspection: daysAgo(280), notes: 'En taller. Seguro caducado: no asignar viajes.' },
  { id: 'v8', plate: '2204 MTR', make: 'Yamaha', model: 'NMAX 125', year: 2023, color: 'Azul', category: 'moto', driverId: 'd8', status: 'available', km: 14280, insuranceProvider: 'Mapfre', insurancePolicy: 'MP-881034', insuranceExpiry: daysAhead(180), permitNumber: 'VTC-MAD-09775', permitExpiry: daysAhead(300), lastInspection: daysAgo(35), notes: '' },
]

// --- Bookings -------------------------------------------------------------
const bookingSeed = [
  { code: 'BK-1058', customerId: 'c1', driverId: 'd2', vehicleId: 'v2', from: 'sol', to: 'barajas', day: 1, hour: 8, minute: 12, status: 'completed', category: 'premium', method: 'card', rating: 5, review: 'Marta fue puntual, muy amable y el coche impecable.' },
  { code: 'BK-1057', customerId: 'c4', driverId: 'd4', vehicleId: 'v4', from: 'chamberi', to: 'atocha', day: 1, hour: 9, minute: 5, status: 'completed', category: 'lite', method: 'card', rating: 4, review: 'Buen trayecto, algo de tráfico en Gran Vía.' },
  { code: 'BK-1056', customerId: 'c2', driverId: 'd3', vehicleId: 'v3', from: 'nuevos', to: 'ifema', day: 1, hour: 7, minute: 40, status: 'completed', category: 'xl', method: 'cash', rating: 5, review: 'Perfecto para llevar el material del evento.' },
  { code: 'BK-1055', customerId: 'c6', driverId: 'd1', vehicleId: 'v1', from: 'chamberi', to: 'retiro', day: 2, hour: 18, minute: 30, status: 'completed', category: 'comfort', method: 'wallet', rating: 5, review: 'Carlos siempre da un trato excelente.' },
  { code: 'BK-1054', customerId: 'c3', driverId: 'd8', vehicleId: 'v8', from: 'salamanca', to: 'sol', day: 2, hour: 13, minute: 18, status: 'completed', category: 'moto', method: 'card', rating: 4, review: '' },
  { code: 'BK-1053', customerId: 'c1', driverId: 'd1', vehicleId: 'v1', from: 'chamberi', to: 'bernabeu', day: 3, hour: 19, minute: 0, status: 'completed', category: 'comfort', method: 'card', rating: 5, review: 'Ruta perfecta para el partido. Muy recomendable.' },
  { code: 'BK-1052', customerId: 'c5', driverId: 'd5', vehicleId: 'v5', from: 'rio', to: 'latina', day: 3, hour: 11, minute: 25, status: 'completed', category: 'lite', method: 'card', rating: 2, review: 'El conductor llegó tarde y el coche no estaba limpio.' },
  { code: 'BK-1051', customerId: 'c1', driverId: 'd3', vehicleId: 'v3', from: 'granvia', to: 'ifema', day: 4, hour: 10, minute: 10, status: 'completed', category: 'xl', method: 'card', rating: 5, review: 'Mucho espacio para las maletas. Muy bien.' },
  { code: 'BK-1050', customerId: 'c8', driverId: 'd2', vehicleId: 'v2', from: 'mayor', to: 'salamanca', day: 4, hour: 20, minute: 45, status: 'completed', category: 'premium', method: 'card', rating: 5, review: '' },
  { code: 'BK-1049', customerId: 'c7', driverId: 'd4', vehicleId: 'v4', from: 'malasana', to: 'chamartin', day: 5, hour: 16, minute: 20, status: 'cancelled', category: 'lite', method: 'cash', cancelReason: 'Cancelado por el cliente. Impago en el método seleccionado.' },
  { code: 'BK-1048', customerId: 'c1', driverId: 'd8', vehicleId: 'v8', from: 'sol', to: 'lasventas', day: 6, hour: 12, minute: 35, status: 'completed', category: 'moto', method: 'wallet', rating: 4, review: '' },
  { code: 'BK-1047', customerId: 'c2', driverId: 'd5', vehicleId: 'v5', from: 'atocha', to: 'barajas', day: 7, hour: 5, minute: 50, status: 'cancelled', category: 'lite', method: 'card', cancelReason: 'No había conductores disponibles en la zona.' },
  { code: 'BK-1046', customerId: 'c4', driverId: 'd1', vehicleId: 'v1', from: 'salamanca', to: 'cibeles', day: 8, hour: 8, minute: 15, status: 'completed', category: 'comfort', method: 'card', rating: 5, review: '' },
  { code: 'BK-1045', customerId: 'c3', driverId: 'd7', vehicleId: 'v7', from: 'moncloa', to: 'salamanca', day: 9, hour: 21, minute: 5, status: 'completed', category: 'premium', method: 'card', rating: 4, review: '' },
  { code: 'BK-1044', customerId: 'c5', driverId: 'd1', vehicleId: 'v1', from: 'retiro', to: 'mayor', day: 11, hour: 17, minute: 40, status: 'completed', category: 'comfort', method: 'cash', rating: 5, review: 'Muy atento con mi perrita.' },
  { code: 'BK-1043', customerId: 'c6', driverId: 'd8', vehicleId: 'v8', from: 'chamberi', to: 'moncloa', day: 13, hour: 14, minute: 25, status: 'completed', category: 'moto', method: 'card', rating: 5, review: '' },
  { code: 'BK-1042', customerId: 'c7', driverId: 'd1', vehicleId: 'v1', from: 'latina', to: 'atocha', day: 16, hour: 9, minute: 55, status: 'completed', category: 'comfort', method: 'cash', rating: 3, review: '', disputed: true },
  { code: 'BK-1041', customerId: 'c8', driverId: 'd4', vehicleId: 'v4', from: 'chamartin', to: 'nuevos', day: 21, hour: 18, minute: 10, status: 'completed', category: 'lite', method: 'card', rating: 5, review: '' },
]

const makeBooking = (b, index) => {
  const from = place(b.from)
  const to = place(b.to)
  const est = estimateTrip(from, to, b.category)
  const fare = Math.round(est.fare * (b.status === 'completed' ? 1.03 : 1) * 100) / 100
  const createdAt = daysAgo(b.day, b.hour, b.minute)
  const isCancelled = b.status === 'cancelled'
  const isCompleted = b.status === 'completed'
  return {
    id: b.code,
    customerId: b.customerId,
    driverId: b.driverId,
    vehicleId: b.vehicleId,
    category: b.category,
    from,
    to,
    route: buildRoute(from, to),
    distanceKm: est.distanceKm,
    durationMin: est.durationMin,
    fare,
    commissionRate: 20,
    commission: Math.round(fare * 0.2 * 100) / 100,
    driverEarning: Math.round(fare * 0.8 * 100) / 100,
    status: b.status,
    paymentMethod: b.method,
    paymentStatus: isCancelled ? 'refunded' : b.method === 'cash' ? 'pending' : 'completed',
    createdAt,
    acceptedAt: new Date(new Date(createdAt).getTime() + 2 * 60000).toISOString(),
    startedAt: isCompleted ? new Date(new Date(createdAt).getTime() + 8 * 60000).toISOString() : null,
    completedAt: isCompleted ? new Date(new Date(createdAt).getTime() + (est.durationMin + 8) * 60000).toISOString() : null,
    cancelledAt: isCancelled ? new Date(new Date(createdAt).getTime() + 3 * 60000).toISOString() : null,
    cancelReason: b.cancelReason || '',
    rating: b.rating || null,
    review: b.review || '',
    progress: 1,
    driverPos: [to.lat, to.lng],
    statusSince: Date.now() - 1000 * 60 * 60 * 24 * b.day,
    auto: false,
    disputed: !!b.disputed,
    note: b.note || '',
    index,
  }
}

const bookings = bookingSeed.map(makeBooking)

// An active trip so the admin GPS map and dashboards are never empty.
const activeFrom = place('nuevos')
const activeTo = place('ifema')
const activeEst = estimateTrip(activeFrom, activeTo, 'xl')
const activeRoute = buildRoute(activeFrom, activeTo)
const activeBooking = {
  id: 'BK-1059',
  customerId: 'c2',
  driverId: 'd3',
  vehicleId: 'v3',
  category: 'xl',
  from: activeFrom,
  to: activeTo,
  route: activeRoute,
  distanceKm: activeEst.distanceKm,
  durationMin: activeEst.durationMin,
  fare: activeEst.fare,
  commissionRate: 20,
  commission: Math.round(activeEst.fare * 0.2 * 100) / 100,
  driverEarning: Math.round(activeEst.fare * 0.8 * 100) / 100,
  status: 'in_progress',
  paymentMethod: 'card',
  paymentStatus: 'pending',
  createdAt: hoursAgo(0.5),
  acceptedAt: hoursAgo(0.4),
  startedAt: hoursAgo(0.2),
  completedAt: null,
  cancelledAt: null,
  cancelReason: '',
  rating: null,
  review: '',
  progress: 0.38,
  driverPos: pointAlongRoute(activeRoute, 0.38),
  statusSince: Date.now() - 12 * 60000,
  auto: false,
  disputed: false,
  note: 'Viaje de empresa con 4 pasajeros y equipaje de exposición.',
  index: 0,
}
bookings.unshift(activeBooking)

// --- Transactions ---------------------------------------------------------
const completedBookings = bookings.filter((b) => b.status === 'completed')
const transactions = completedBookings.map((b, i) => ({
  id: `TX-${9200 - i}`,
  bookingId: b.id,
  customerId: b.customerId,
  driverId: b.driverId,
  type: 'trip',
  method: b.paymentMethod,
  amount: b.fare,
  commission: b.commission,
  driverEarning: b.driverEarning,
  status: b.paymentStatus,
  createdAt: b.completedAt,
  note: b.paymentMethod === 'cash' ? 'Cobro en efectivo pendiente de liquidación.' : 'Pago procesado (simulado).',
}))

const refunds = [
  {
    id: 'TX-9188', bookingId: 'BK-1049', customerId: 'c7', driverId: null, type: 'refund', method: 'cash',
    amount: 8.9, commission: 0, driverEarning: 0, status: 'refunded', createdAt: daysAgo(5, 16, 28),
    note: 'Reserva cancelada por el cliente. Reembolso simulado.',
  },
  {
    id: 'TX-9179', bookingId: 'BK-1052', customerId: 'c5', driverId: 'd5', type: 'refund', method: 'card',
    amount: 4.2, commission: 0, driverEarning: 0, status: 'refunded', createdAt: daysAgo(3, 15, 12),
    note: 'Compensación aprobada por retraso en la recogida.',
  },
]

const payouts = [
  { id: 'PO-3021', driverId: 'd1', amount: 420.5, status: 'pending', requestedAt: daysAgo(1, 20), method: 'Transferencia SEPA', iban: 'ES91 •••• 4021', note: 'Liquidación semanal' },
  { id: 'PO-3020', driverId: 'd2', amount: 612.8, status: 'paid', requestedAt: daysAgo(3, 19), paidAt: daysAgo(2, 10), method: 'Transferencia SEPA', iban: 'ES76 •••• 9187', note: '' },
  { id: 'PO-3019', driverId: 'd3', amount: 298.4, status: 'paid', requestedAt: daysAgo(5, 19), paidAt: daysAgo(4, 11), method: 'Transferencia SEPA', iban: 'ES12 •••• 1054', note: '' },
  { id: 'PO-3018', driverId: 'd8', amount: 174.2, status: 'pending', requestedAt: daysAgo(0, 9), method: 'Bizum', iban: '+34 686 475 118', note: 'Solicitud exprés' },
]

const collections = [
  { id: 'CO-5012', driverId: 'd3', bookingId: 'BK-1056', amount: 22.5, commission: 4.5, status: 'pending', dueAt: daysAgo(-2, 12), method: 'cash', note: 'Liquidación semanal de efectivo.' },
  { id: 'CO-5011', driverId: 'd1', bookingId: 'BK-1044', amount: 10.1, commission: 2.02, status: 'pending', dueAt: daysAgo(-1, 12), method: 'cash', note: '' },
  { id: 'CO-5009', driverId: 'd1', bookingId: 'BK-1042', amount: 8.4, commission: 1.68, status: 'overdue', dueAt: daysAgo(4, 12), method: 'cash', note: 'Reclamado por email.' },
  { id: 'CO-5008', driverId: 'd5', bookingId: 'BK-1047', amount: 0, commission: 0, status: 'cancelled', dueAt: daysAgo(7, 12), method: 'cash', note: 'Cancelado junto con la reserva.' },
  { id: 'CO-5006', driverId: 'd2', bookingId: 'BK-1050', amount: 0, commission: 0, status: 'settled', dueAt: daysAgo(10, 12), method: 'cash', note: '' },
]

const sponsorPayments = [
  { id: 'SP-7004', sponsorId: 's1', amount: 2400, date: daysAgo(12), status: 'paid', concept: 'Cuota mensual — Diciembre' },
  { id: 'SP-7003', sponsorId: 's2', amount: 1800, date: daysAgo(18), status: 'paid', concept: 'Cuota mensual — Diciembre' },
  { id: 'SP-7002', sponsorId: 's3', amount: 950, date: daysAgo(22), status: 'pending', concept: 'Campaña Navidad — pago 2/2' },
  { id: 'SP-7001', sponsorId: 's4', amount: 600, date: daysAgo(31), status: 'paid', concept: 'Acuerdo de prueba — Noviembre' },
]

const sponsors = [
  {
    id: 's1', company: 'Iberia Energía', contact: 'Marta Solís', email: 'marta.solis@iberiaenergia.demo', phone: '+34 911 442 800',
    tier: 'Oro', status: 'active', monthlyFee: 2400, totalPaid: 28800, startDate: daysAgo(420), endDate: daysAhead(310),
    impressions: 1284000, clicks: 18420, conversions: 2140, notes: 'Patrocinador principal de la categoría Comfort. Presencia en la app y flota.',
    payments: sponsorPayments.filter((p) => p.sponsorId === 's1'),
  },
  {
    id: 's2', company: 'CaixaBank Now', contact: 'Ignacio Pons', email: 'ignacio.pons@caixabanknow.demo', phone: '+34 922 110 455',
    tier: 'Plata', status: 'active', monthlyFee: 1800, totalPaid: 21600, startDate: daysAgo(380), endDate: daysAhead(210),
    impressions: 984000, clicks: 13210, conversions: 1670, notes: 'Campaña de pago digital dentro del checkout simulado.',
    payments: sponsorPayments.filter((p) => p.sponsorId === 's2'),
  },
  {
    id: 's3', company: 'Mahou', contact: 'Lucía Varela', email: 'lucia.varela@mahou.demo', phone: '+34 913 374 900',
    tier: 'Plata', status: 'active', monthlyFee: 950, totalPaid: 11400, startDate: daysAgo(260), endDate: daysAhead(100),
    impressions: 622000, clicks: 8410, conversions: 980, notes: 'Acuerdo estacional para la campaña de Navidad.',
    payments: sponsorPayments.filter((p) => p.sponsorId === 's3'),
  },
  {
    id: 's4', company: 'Repsol Energía', contact: 'Diego Luque', email: 'diego.luque@repsol.demo', phone: '+34 902 202 020',
    tier: 'Bronce', status: 'pending', monthlyFee: 600, totalPaid: 1200, startDate: daysAgo(38), endDate: daysAhead(330),
    impressions: 142000, clicks: 1890, conversions: 190, notes: 'Acuerdo pendiente de firma de adenda. Campaña piloto de 30 días.',
    payments: sponsorPayments.filter((p) => p.sponsorId === 's4'),
  },
]

const recordings = completedBookings.slice(0, 7).map((b, i) => {
  const driver = drivers.find((d) => d.id === b.driverId)
  const vehicle = vehicles.find((v) => v.id === b.vehicleId)
  const durationSec = Math.round(b.durationMin * 60 - (i % 3) * 42)
  return {
    id: `REC-${8400 - i}`,
    bookingId: b.id,
    driverId: b.driverId,
    driverName: driver?.name || '—',
    vehicleId: b.vehicleId,
    vehiclePlate: vehicle?.plate || '—',
    startedAt: b.startedAt,
    durationSec,
    status: i === 0 ? 'recording' : i === 6 ? 'processing' : 'available',
    incident: i === 6,
    secure: true,
    sizeMb: Math.round((durationSec / 60) * 18.4 * 10) / 10,
    camera: 'Cabin + frontal',
    retentionDays: 30,
    note: i === 6 ? 'Incidente reportado: pasajero solicitó parada no autorizada.' : '',
  }
})

const tickets = [
  {
    id: 'TCK-2041', customerId: 'c1', subject: 'Cargo duplicado en el viaje al Bernabéu', category: 'Pagos',
    priority: 'high', status: 'in_progress', agent: 'Nuria Castro', createdAt: daysAgo(0, 10, 24), updatedAt: hoursAgo(3),
    messages: [
      { id: 'm1', from: 'customer', author: 'Lucía Fernández', text: 'Hola, veo dos cargos del mismo importe por el viaje BK-1053. ¿Podéis revisarlo?', at: daysAgo(0, 10, 24) },
      { id: 'm2', from: 'agent', author: 'Nuria Castro', text: '¡Hola Lucía! Estamos revisando la transacción con el equipo de pagos. Te confirmamos en breve.', at: hoursAgo(4) },
    ],
  },
  {
    id: 'TCK-2040', customerId: 'c5', subject: 'Conductor llegó 15 minutos tarde', category: 'Viaje', priority: 'medium',
    status: 'pending', agent: 'Álex Romero', createdAt: daysAgo(1, 19, 2), updatedAt: daysAgo(1, 19, 2),
    messages: [{ id: 'm1', from: 'customer', author: 'Elena Sanz', text: 'El conductor llegó muy tarde y no pude coger el tren. Solicito una compensación.', at: daysAgo(1, 19, 2) }],
  },
  {
    id: 'TCK-2039', customerId: 'c3', subject: 'Objeto olvidado en el vehículo', category: 'Objetos perdidos', priority: 'urgent',
    status: 'open', agent: 'Nuria Castro', createdAt: daysAgo(2, 8, 48), updatedAt: daysAgo(2, 8, 48),
    messages: [{ id: 'm1', from: 'customer', author: 'Sofía Ramírez', text: 'Creo que dejé mis auriculares en el asiento trasero del viaje BK-1054.', at: daysAgo(2, 8, 48) }],
  },
  {
    id: 'TCK-2038', customerId: 'c7', subject: 'Cuenta bloqueada sin explicación', category: 'Cuenta', priority: 'high',
    status: 'resolved', agent: 'Álex Romero', createdAt: daysAgo(4, 12, 10), updatedAt: daysAgo(3, 9, 0),
    messages: [
      { id: 'm1', from: 'customer', author: 'Laura Iglesias', text: 'No puedo reservar y no sé por qué.', at: daysAgo(4, 12, 10) },
      { id: 'm2', from: 'agent', author: 'Álex Romero', text: 'Revisamos tu cuenta. El bloqueo se debe a un pago pendiente. Te hemos enviado los pasos para regularizarlo.', at: daysAgo(3, 9, 0) },
    ],
  },
  {
    id: 'TCK-2037', customerId: 'c4', subject: 'Factura mensual para empresa', category: 'Facturación', priority: 'low',
    status: 'resolved', agent: 'Nuria Castro', createdAt: daysAgo(6, 17, 30), updatedAt: daysAgo(5, 11, 20),
    messages: [{ id: 'm1', from: 'customer', author: 'Pablo Herrera', text: 'Necesito la factura de noviembre a nombre de Herrera Legal SLP.', at: daysAgo(6, 17, 30) }],
  },
]

const techTickets = [
  { id: 'TEC-388', title: 'La app se cierra al abrir el mapa en Android 14', category: 'App móvil', priority: 'urgent', status: 'in_progress', reporter: 'Equipo QA interno', device: 'Pixel 8 · Android 14', technician: 'Iván Serrano', createdAt: daysAgo(0, 9, 12), notes: 'Reproducido en 3 de 5 dispositivos. Revisar WebView y permisos de ubicación.' },
  { id: 'TEC-387', title: 'Retraso en la actualización de posiciones GPS', category: 'GPS / Mapas', priority: 'high', status: 'open', reporter: 'Operaciones', device: 'Panel admin · Chrome', technician: 'Elena Prats', createdAt: daysAgo(1, 14, 45), notes: 'Afecta a vehículos con más de 2 h activos.' },
  { id: 'TEC-386', title: 'Error 500 al descargar facturas PDF', category: 'Facturación', priority: 'medium', status: 'resolved', reporter: 'Pablo Herrera', device: 'Web · Safari 17', technician: 'Iván Serrano', createdAt: daysAgo(4, 11, 8), notes: 'Corregido en la build 1.4.2. Motivo: plantilla con caracteres no UTF-8.' },
  { id: 'TEC-385', title: 'Los correos de verificación llegan a spam', category: 'Notificaciones', priority: 'low', status: 'pending', reporter: 'Soporte al cliente', device: 'Email transaccional', technician: 'Elena Prats', createdAt: daysAgo(7, 16, 20), notes: 'Revisar configuración SPF/DKIM del dominio de demo.' },
]

const professionals = [
  {
    id: 'p1', name: 'Marta Ibáñez', category: 'Diseño', role: 'Diseñadora de producto UI/UX', email: 'marta.ibanez@studio.demo', phone: '+34 611 209 440',
    city: 'Madrid', experience: 8, rate: 65, availability: 'Disponible', portfolio: 'https://martaibanez.demo', skills: ['Figma', 'Design systems', 'UX research', 'Prototipado'],
    notes: 'Colaboró en el rediseño del checkout de la demo. Muy buena comunicación.', addedAt: daysAgo(120),
  },
  {
    id: 'p2', name: 'Hugo Salas', category: 'Desarrollo', role: 'Desarrollador full-stack', email: 'hugo.salas@devlabs.demo', phone: '+34 622 771 903',
    city: 'Barcelona', experience: 11, rate: 85, availability: 'Ocupado', portfolio: 'https://hugosalas.demo', skills: ['React', 'Node.js', 'PostgreSQL', 'AWS'],
    notes: 'Disponible de nuevo en enero. Tarifa de integración.',
    addedAt: daysAgo(190),
  },
  {
    id: 'p3', name: 'Nerea Soler', category: 'Marketing', role: 'Especialista en growth', email: 'nerea.soler@growth.demo', phone: '+34 633 540 182',
    city: 'Valencia', experience: 6, rate: 55, availability: 'Disponible', portfolio: 'https://ner easoler.demo'.replace(/\s/g, ''), skills: ['Paid social', 'ASO', 'Analítica', 'Email marketing'],
    notes: 'Lideró la campaña de captación con Mahou.', addedAt: daysAgo(80),
  },
  {
    id: 'p4', name: 'Tomás Vidal', category: 'Vídeo', role: 'Editor y realizador audiovisual', email: 'tomas.vidal@frame.demo', phone: '+34 644 331 995',
    city: 'Madrid', experience: 9, rate: 60, availability: 'Disponible', portfolio: 'https://tomasvidal.demo', skills: ['Premiere Pro', 'After Effects', 'Color', 'Drone'],
    notes: 'Puede cubrir grabaciones de flota y testimonios.',
    addedAt: daysAgo(45),
  },
  {
    id: 'p5', name: 'Irene Beltrán', category: 'Contenido', role: 'Copywriter y estratega de marca', email: 'irene.beltran@copy.demo', phone: '+34 655 908 227',
    city: 'Sevilla', experience: 7, rate: 48, availability: 'Parcial', portfolio: 'https://irenebeltran.demo', skills: ['Copywriting', 'Tono de marca', 'SEO', 'Newsletters'],
    notes: 'Redactó los textos de la landing y el manual de marca.',
    addedAt: daysAgo(70),
  },
  {
    id: 'p6', name: 'Karim Haddad', category: 'Desarrollo', role: 'Especialista en datos y GIS', email: 'karim.haddad@geo.demo', phone: '+34 666 720 441',
    city: 'Madrid', experience: 10, rate: 90, availability: 'Disponible', portfolio: 'https://karimhaddad.demo', skills: ['Python', 'PostGIS', 'GeoPandas', 'Tableau'],
    notes: 'Asesoría para la capa de mapas y optimización de rutas.',
    addedAt: daysAgo(150),
  },
  {
    id: 'p7', name: 'Ana Requena', category: 'Diseño', role: 'Ilustradora y diseñadora gráfica', email: 'ana.requena@ink.demo', phone: '+34 677 123 590',
    city: 'Bilbao', experience: 5, rate: 40, availability: 'Ocupado', portfolio: 'https://anarequena.demo', skills: ['Ilustración', 'Branding', 'Motion', 'Editorial'],
    notes: 'Disponible para encargos puntuales.',
    addedAt: daysAgo(220),
  },
  {
    id: 'p8', name: 'Víctor Núñez', category: 'Vídeo', role: 'Productor audiovisual', email: 'victor.nunez@set.demo', phone: '+34 688 402 773',
    city: 'Madrid', experience: 12, rate: 75, availability: 'Disponible', portfolio: 'https://victornunez.demo', skills: ['Producción', 'Locución', 'Streaming', 'Postproducción'],
    notes: 'Equipo propio para grabaciones en exteriores.',
    addedAt: daysAgo(30),
  },
]

const verificationRequests = [
  { id: 'VR-4012', subjectType: 'customer', subjectId: 'c3', type: 'identity', status: 'pending', submittedAt: daysAgo(0, 11, 5), fileName: 'dni_sofia_ramirez.jpg', note: 'Pendiente de revisión manual.', reviewedAt: null, reviewer: null },
  { id: 'VR-4011', subjectType: 'driver', subjectId: 'd6', type: 'face', status: 'pending', submittedAt: daysAgo(1, 18, 20), fileName: 'selfie_paula_gomez.jpg', note: 'Primera validación facial del conductor.', reviewedAt: null, reviewer: null },
  { id: 'VR-4010', subjectType: 'driver', subjectId: 'd6', type: 'license', status: 'pending', submittedAt: daysAgo(1, 18, 22), fileName: 'permiso_paula_gomez.pdf', note: '', reviewedAt: null, reviewer: null },
  { id: 'VR-4009', subjectType: 'driver', subjectId: 'd6', type: 'insurance', status: 'pending', submittedAt: daysAgo(1, 18, 25), fileName: 'seguro_kia_niro.pdf', note: '', reviewedAt: null, reviewer: null },
  { id: 'VR-4008', subjectType: 'driver', subjectId: 'd7', type: 'insurance', status: 'pending', submittedAt: daysAgo(2, 9, 15), fileName: 'seguro_bmw_2027.pdf', note: 'Renovación del seguro del vehículo v7.', reviewedAt: null, reviewer: null },
  { id: 'VR-4007', subjectType: 'driver', subjectId: 'd1', type: 'permit', status: 'pending', submittedAt: daysAgo(3, 12, 40), fileName: 'permiso_vtc_carlos.pdf', note: 'Renovación del permiso VTC.', reviewedAt: null, reviewer: null },
  { id: 'VR-4006', subjectType: 'customer', subjectId: 'c5', type: 'face', status: 'pending', submittedAt: daysAgo(4, 17, 5), fileName: 'selfie_elena_sanz.jpg', note: 'Iluminación insuficiente, revisar manualmente.', reviewedAt: null, reviewer: null },
  { id: 'VR-4005', subjectType: 'driver', subjectId: 'd8', type: 'face', status: 'approved', submittedAt: daysAgo(12, 10, 0), fileName: 'selfie_lucia_torres.jpg', note: 'Verificación simulada aprobada.', reviewedAt: daysAgo(11, 9, 30), reviewer: 'Admin Demo' },
  { id: 'VR-4004', subjectType: 'customer', subjectId: 'c7', type: 'face', status: 'rejected', submittedAt: daysAgo(14, 16, 40), fileName: 'selfie_laura_iglesias.jpg', note: 'La imagen no coincide con el documento de identidad (simulación).', reviewedAt: daysAgo(13, 12, 0), reviewer: 'Admin Demo' },
  { id: 'VR-4003', subjectType: 'driver', subjectId: 'd2', type: 'license', status: 'approved', submittedAt: daysAgo(40, 11, 25), fileName: 'permiso_marta_ruiz.pdf', note: '', reviewedAt: daysAgo(39, 10, 10), reviewer: 'Admin Demo' },
]

const insurances = vehicles.map((v, i) => ({
  id: `INS-${7600 - i}`,
  vehicleId: v.id,
  provider: v.insuranceProvider,
  policyNumber: v.insurancePolicy,
  validFrom: daysAgo(300 - i * 12),
  validTo: v.insuranceExpiry,
  coverage: i % 3 === 0 ? 'Todo riesgo con franquicia' : 'Responsabilidad civil ampliada',
  premium: 640 + i * 85,
  status: new Date(v.insuranceExpiry) < now() ? 'expired' : new Date(v.insuranceExpiry) < new Date(Date.now() + 45 * 86400000) ? 'expiring' : 'active',
  fileName: `poliza_${v.plate.replace(/\s/g, '').toLowerCase()}.pdf`,
  notes: i === 6 ? 'Póliza caducada. Vehículo inmovilizado hasta renovación.' : '',
}))

const permits = vehicles.map((v, i) => ({
  id: `PMT-${6600 - i}`,
  vehicleId: v.id,
  type: i === 7 ? 'Licencia de moto VTC' : 'Autorización VTC',
  number: v.permitNumber,
  authority: 'Comunidad de Madrid',
  validFrom: daysAgo(320 - i * 8),
  validTo: v.permitExpiry,
  status: new Date(v.permitExpiry) < now() ? 'expired' : new Date(v.permitExpiry) < new Date(Date.now() + 60 * 86400000) ? 'expiring' : 'active',
  fileName: `permiso_${v.plate.replace(/\s/g, '').toLowerCase()}.pdf`,
  notes: i === 0 ? 'Solicitud de renovación en revisión.' : '',
}))

const roles = [
  {
    id: 'super_admin', name: 'Super Admin', description: 'Acceso total a la plataforma y a la configuración avanzada.', color: 'blue', members: 2,
    permissions: { dashboard: true, customers: true, drivers: true, vehicles: true, bookings: true, payments: true, support: true, verification: true, reports: true, settings: true, roles: true, sponsors: true },
  },
  {
    id: 'admin', name: 'Administrador', description: 'Gestión operativa diaria sin acceso a roles ni ajustes críticos.', color: 'indigo', members: 3,
    permissions: { dashboard: true, customers: true, drivers: true, vehicles: true, bookings: true, payments: true, support: true, verification: true, reports: true, settings: false, roles: false, sponsors: true },
  },
  {
    id: 'finance', name: 'Finance Manager', description: 'Pagos, cobros, facturación y reporting financiero.', color: 'green', members: 2,
    permissions: { dashboard: true, customers: false, drivers: false, vehicles: false, bookings: true, payments: true, support: false, verification: false, reports: true, settings: false, roles: false, sponsors: true },
  },
  {
    id: 'ops', name: 'Operations Manager', description: 'Flota, conductores, reservas y seguimiento en tiempo real.', color: 'violet', members: 4,
    permissions: { dashboard: true, customers: true, drivers: true, vehicles: true, bookings: true, payments: false, support: false, verification: true, reports: true, settings: false, roles: false, sponsors: false },
  },
  {
    id: 'support', name: 'Customer Support', description: 'Atención al cliente, incidencias y verificación básica.', color: 'amber', members: 6,
    permissions: { dashboard: true, customers: true, drivers: false, vehicles: false, bookings: true, payments: false, support: true, verification: false, reports: false, settings: false, roles: false, sponsors: false },
  },
  {
    id: 'tech', name: 'Technical Support', description: 'Soporte técnico, diagnóstico y resolución de incidencias.', color: 'teal', members: 3,
    permissions: { dashboard: true, customers: false, drivers: false, vehicles: true, bookings: false, payments: false, support: true, verification: false, reports: true, settings: false, roles: false, sponsors: false },
  },
  {
    id: 'driver', name: 'Conductor', description: 'Acceso limitado a la app de conductor y sus propios viajes.', color: 'slate', members: 8,
    permissions: { dashboard: false, customers: false, drivers: false, vehicles: false, bookings: false, payments: false, support: true, verification: false, reports: false, settings: false, roles: false, sponsors: false },
  },
]

const notifications = [
  { id: 'n1', type: 'booking', title: 'Nueva reserva recibida', body: 'Andrés Molina ha reservado un MOVEGO XL hacia IFEMA.', at: minutesAgo(6), read: false, href: '/admin/reservas' },
  { id: 'n2', type: 'payment', title: 'Pago recibido', body: 'Se ha procesado un pago de 24,80 € para el viaje BK-1058.', at: minutesAgo(28), read: false, href: '/admin/pagos' },
  { id: 'n3', type: 'verification', title: 'Documentación pendiente', body: 'Paula Gómez ha subido 3 documentos para su verificación.', at: hoursAgo(2), read: false, href: '/admin/verificacion' },
  { id: 'n4', type: 'insurance', title: 'Seguro próximo a caducar', body: 'El seguro del vehículo 9062 MNP caduca en 38 días.', at: hoursAgo(5), read: false, href: '/admin/seguros' },
  { id: 'n5', type: 'support', title: 'Nueva incidencia de cliente', body: 'Sofía Ramírez ha reportado un objeto olvidado en el vehículo.', at: hoursAgo(8), read: true, href: '/admin/soporte' },
  { id: 'n6', type: 'trip', title: 'Viaje completado', body: 'Javier Ortega ha completado el viaje BK-1056. Comisión generada: 4,50 €.', at: hoursAgo(11), read: true, href: '/admin/viajes' },
  { id: 'n7', type: 'driver', title: 'Conductor conectado', body: 'Amina El Amrani ha iniciado sesión y está disponible.', at: daysAgo(1, 8, 42), read: true, href: '/admin/conductores' },
  { id: 'n8', type: 'verification', title: 'Verificación rechazada', body: 'La verificación facial de Laura Iglesias no ha sido validada.', at: daysAgo(2, 13, 10), read: true, href: '/admin/verificacion' },
]

function minutesAgo(n) {
  return new Date(Date.now() - n * 60000).toISOString()
}

const chats = {
  'BK-1059': [
    { id: 'm1', from: 'driver', text: 'Hola Andrés, estoy llegando a Nuevos Ministerios. ¿Dónde estás exactamente?', at: hoursAgo(0.3) },
    { id: 'm2', from: 'customer', text: 'En la salida principal, junto al kiosco. Llevo una maleta grande.', at: hoursAgo(0.28) },
    { id: 'm3', from: 'driver', text: 'Perfecto, ya te veo. Llego en un minuto.', at: hoursAgo(0.25) },
  ],
  'BK-1058': [
    { id: 'm1', from: 'customer', text: 'Buenos días Marta, ¿podrías esperarme 2 minutos? Estoy saliendo.', at: daysAgo(1, 8, 0) },
    { id: 'm2', from: 'driver', text: 'Sin problema, te espero en la puerta de Gran Vía.', at: daysAgo(1, 8, 2) },
  ],
}

export function createSeedData() {
  return {
    version: 3,
    customers,
    drivers,
    vehicles,
    bookings,
    transactions: [...transactions, ...refunds],
    payouts,
    collections,
    recordings,
    tickets,
    techTickets,
    sponsors,
    professionals,
    verificationRequests,
    insurances,
    permits,
    roles,
    notifications,
    chats,
    settings: {
      brandName: 'MOVEGO',
      tagline: 'Movilidad que se mueve contigo',
      locale: 'es',
      currency: 'EUR',
      commissionRate: 20,
      demoMode: true,
      autoAccept: true,
      autoSimulate: true,
      demoSpeed: 1,
      supportEmail: 'soporte@movego.demo',
      supportPhone: '+34 910 000 000',
      city: 'Madrid',
      bookingFee: 0.9,
      cancellationFee: 2.5,
      notificationsEmail: true,
      maintenanceMode: false,
    },
    session: {
      role: 'admin',
      customerId: 'c1',
      driverId: 'd1',
      authenticated: false,
      startedAt: null,
    },
    onboarding: { completed: false, seenTour: false },
  }
}

export const DEMO_ACCOUNTS = {
  customer: { email: 'lucia.fernandez@demo.movego', password: 'movego2026', label: 'Cliente', name: 'Lucía Fernández' },
  driver: { email: 'carlos.mendoza@demo.movego', password: 'movego2026', label: 'Conductor', name: 'Carlos Mendoza' },
  admin: { email: 'admin@movego.demo', password: 'movego2026', label: 'Administrador', name: 'Admin Demo' },
}
