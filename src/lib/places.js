export const PLACES = [
  { id: 'sol', name: 'Puerta del Sol', address: 'Puerta del Sol, 1, Centro', lat: 40.4169, lng: -3.7035, zone: 'Centro' },
  { id: 'granvia', name: 'Gran Vía', address: 'Gran Vía, 32, Centro', lat: 40.4203, lng: -3.7058, zone: 'Centro' },
  { id: 'atocha', name: 'Estación de Atocha', address: 'Plaza del Emperador Carlos V, Arganzuela', lat: 40.4066, lng: -3.6907, zone: 'Arganzuela' },
  { id: 'retiro', name: 'Parque del Retiro', address: 'Puerta de Alcalá, Retiro', lat: 40.4153, lng: -3.6844, zone: 'Retiro' },
  { id: 'bernabeu', name: 'Santiago Bernabéu', address: 'Av. de Concha Espina, 1, Chamartín', lat: 40.4531, lng: -3.6883, zone: 'Chamartín' },
  { id: 'moncloa', name: 'Intercambiador de Moncloa', address: 'Calle de la Princesa, Moncloa', lat: 40.4350, lng: -3.7188, zone: 'Moncloa' },
  { id: 'latina', name: 'Plaza de la Paja', address: 'La Latina, Centro', lat: 40.4114, lng: -3.7098, zone: 'La Latina' },
  { id: 'chamberi', name: 'Mercado de Chamberí', address: 'Calle de Alonso Cano, Chamberí', lat: 40.4342, lng: -3.7033, zone: 'Chamberí' },
  { id: 'salamanca', name: 'Barrio de Salamanca', address: 'Calle de Serrano, 50, Salamanca', lat: 40.4300, lng: -3.6820, zone: 'Salamanca' },
  { id: 'chamartin', name: 'Estación de Chamartín', address: 'Calle de Agustín de Foxá, Chamartín', lat: 40.4720, lng: -3.6825, zone: 'Chamartín' },
  { id: 'ifema', name: 'IFEMA Madrid', address: 'Av. del Partenón, 5, Barajas', lat: 40.4725, lng: -3.6160, zone: 'Barajas' },
  { id: 'barajas', name: 'Aeropuerto Adolfo Suárez T4', address: 'Terminal 4, Barajas', lat: 40.4719, lng: -3.5626, zone: 'Barajas' },
  { id: 'mayor', name: 'Plaza Mayor', address: 'Plaza Mayor, Centro', lat: 40.4155, lng: -3.7074, zone: 'Centro' },
  { id: 'nuevos', name: 'Nuevos Ministerios', address: 'Paseo de la Castellana, 189, Chamberí', lat: 40.4464, lng: -3.6925, zone: 'Chamberí' },
  { id: 'malasana', name: 'Plaza del Dos de Mayo', address: 'Malasaña, Centro', lat: 40.4262, lng: -3.7038, zone: 'Centro' },
  { id: 'rio', name: 'Madrid Río', address: 'Paseo de la Chopera, Arganzuela', lat: 40.4048, lng: -3.7178, zone: 'Arganzuela' },
  { id: 'lasventas', name: 'Plaza de Las Ventas', address: 'Calle de Alcalá, 237, Salamanca', lat: 40.4321, lng: -3.6630, zone: 'Salamanca' },
  { id: 'cibeles', name: 'Plaza de Cibeles', address: 'Plaza de Cibeles, Centro', lat: 40.4194, lng: -3.6930, zone: 'Centro' },
]

export const placeById = (id) => PLACES.find((p) => p.id === id)

export const searchPlaces = (query) => {
  const q = query.trim().toLowerCase()
  if (!q) return PLACES.slice(0, 6)
  return PLACES.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.address.toLowerCase().includes(q) ||
      p.zone.toLowerCase().includes(q),
  )
}
