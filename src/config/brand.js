// Central branding configuration. Change these values (or the name in
// Administración → Ajustes) to re-brand the demo.
export const BRAND = {
  name: 'MOVEGO',
  tagline: 'Movilidad que se mueve contigo',
  city: 'Madrid',
  country: 'España',
  supportEmail: 'soporte@movego.demo',
  phone: '+34 910 000 000',
  website: 'movego.demo',
  defaultCurrency: 'EUR',
  commissionRate: 20,
}

export const VEHICLE_CATEGORIES = [
  { id: 'lite', name: 'MOVEGO Lite', description: 'La opción más económica para el día a día', seats: 4, base: 2.4, perKm: 0.82, perMin: 0.18, minimum: 4.5, eta: 4, color: '#64748b', accent: 'bg-slate-100 text-slate-700' },
  { id: 'comfort', name: 'MOVEGO Comfort', description: 'Más espacio y confort, sin pagar de más', seats: 4, base: 3.4, perKm: 1.08, perMin: 0.24, minimum: 6.5, eta: 5, color: '#2563eb', accent: 'bg-brand-50 text-brand-700' },
  { id: 'xl', name: 'MOVEGO XL', description: 'Hasta 6 pasajeros y equipaje adicional', seats: 6, base: 4.6, perKm: 1.48, perMin: 0.3, minimum: 8.5, eta: 7, color: '#7c3aed', accent: 'bg-violet-50 text-violet-700' },
  { id: 'premium', name: 'MOVEGO Premium', description: 'Vehículos de gama alta y conductores élite', seats: 4, base: 7, perKm: 2.05, perMin: 0.45, minimum: 13, eta: 6, color: '#0f766e', accent: 'bg-teal-50 text-teal-700' },
  { id: 'moto', name: 'MOVEGO Moto', description: 'Llega antes esquivando el tráfico', seats: 1, base: 1.9, perKm: 0.68, perMin: 0.14, minimum: 3.5, eta: 3, color: '#ea580c', accent: 'bg-orange-50 text-orange-700' },
]

export const VIEW_AS = [
  { id: 'customer', label: 'Cliente', route: '/cliente', icon: 'user' },
  { id: 'driver', label: 'Conductor', route: '/conductor', icon: 'car' },
  { id: 'admin', label: 'Administrador', route: '/admin', icon: 'shield' },
]
