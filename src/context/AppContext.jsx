import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createSeedData } from '../lib/seed'
import {
  buildRoute,
  estimateTrip,
  pointAlongRoute,
  uid,
  shortId,
  categoryById,
} from '../lib/utils'

const STORAGE_KEY = 'movego.demo.state.v3'
const AppContext = createContext(null)

const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createSeedData()
    const parsed = JSON.parse(raw)
    if (!parsed || parsed.version !== 3) return createSeedData()
    const seed = createSeedData()
    return {
      ...seed,
      ...parsed,
      settings: { ...seed.settings, ...(parsed.settings || {}) },
      session: { ...seed.session, ...(parsed.session || {}) },
      onboarding: { ...seed.onboarding, ...(parsed.onboarding || {}) },
    }
  } catch {
    return createSeedData()
  }
}

function notification(type, title, body, href) {
  return {
    id: uid('n'),
    type,
    title,
    body,
    at: new Date().toISOString(),
    read: false,
    href,
  }
}

function pushNotification(state, type, title, body, href) {
  return [notification(type, title, body, href), ...state.notifications].slice(0, 80)
}

function getDriverVehicle(state, driverId) {
  const driver = state.drivers.find((d) => d.id === driverId)
  const vehicle = state.vehicles.find((v) => v.id === driver?.vehicleId)
  return { driver, vehicle }
}

function assignBookingToDriver(state, bookingId, driverId) {
  const booking = state.bookings.find((b) => b.id === bookingId)
  if (!booking || booking.status !== 'searching') return state
  const driver = state.drivers.find((d) => d.id === driverId)
  if (!driver) return state
  const vehicle = state.vehicles.find((v) => v.id === driver.vehicleId)
  const now = new Date()
  const pickup = booking.from
  const approachFrom = [pickup.lat + 0.014, pickup.lng - 0.009]
  const chatGreeting = {
    id: uid('msg'),
    from: 'driver',
    text: `Hola, soy ${driver.name.split(' ')[0]}. Estoy de camino a ${pickup.name}. Te aviso al llegar.`,
    at: now.toISOString(),
    auto: true,
  }
  const nextChats = { ...state.chats }
  const existing = nextChats[booking.id] || []
  nextChats[booking.id] = existing.length ? existing : [chatGreeting]

  return {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            driverId,
            vehicleId: vehicle?.id || null,
            status: 'accepted',
            acceptedAt: now.toISOString(),
            statusSince: now.getTime(),
            approachFrom,
            approachProgress: 0,
            driverPos: approachFrom,
            auto: true,
          }
        : b,
    ),
    drivers: state.drivers.map((d) =>
      d.id === driverId ? { ...d, status: 'on_trip' } : d,
    ),
    vehicles: state.vehicles.map((v) =>
      v.id === driver.vehicleId ? { ...v, status: 'on_trip' } : v,
    ),
    chats: nextChats,
    notifications: pushNotification(
      state,
      'booking',
      'Conductor asignado',
      `${driver.name} ha aceptado el viaje ${booking.id} hacia ${booking.to.name}.`,
      '/admin/viajes',
    ),
  }
}

// Shared settlement logic used both by manual completion and the simulation.
function settleTrip(state, bookingId, { auto = false } = {}) {
  const booking = state.bookings.find((b) => b.id === bookingId)
  if (!booking || !['in_progress', 'arrived'].includes(booking.status)) return state
  const now = new Date().toISOString()
  const rate = state.settings.commissionRate ?? 20
  const commission = round2(booking.fare * (rate / 100))
  const driverEarning = round2(booking.fare - commission)
  const { driver, vehicle } = getDriverVehicle(state, booking.driverId)
  const customer = state.customers.find((c) => c.id === booking.customerId)
  const alreadyPaid = state.transactions.some(
    (t) => t.bookingId === booking.id && t.type === 'trip',
  )
  const transaction = {
    id: shortId('TX'),
    bookingId: booking.id,
    customerId: booking.customerId,
    driverId: booking.driverId,
    type: 'trip',
    method: booking.paymentMethod,
    amount: booking.fare,
    commission,
    driverEarning,
    status: booking.paymentMethod === 'cash' ? 'pending' : 'completed',
    createdAt: now,
    note: auto ? 'Liquidación automática de la demo.' : 'Pago simulado del viaje.',
  }
  const recording = {
    id: shortId('REC'),
    bookingId: booking.id,
    driverId: booking.driverId,
    driverName: driver?.name || '—',
    vehicleId: booking.vehicleId,
    vehiclePlate: vehicle?.plate || '—',
    startedAt: booking.startedAt || new Date(Date.now() - (booking.durationMin || 20) * 60000).toISOString(),
    durationSec: Math.round((booking.durationMin || 20) * 60),
    status: 'processing',
    incident: false,
    secure: true,
    sizeMb: Math.round((booking.durationMin || 20) * 18.2 * 10) / 10,
    camera: 'Cabin + frontal',
    retentionDays: 30,
    note: 'Grabación simulada generada al completar el viaje.',
  }
  const collection =
    booking.paymentMethod === 'cash'
      ? {
          id: shortId('CO'),
          driverId: booking.driverId,
          bookingId: booking.id,
          amount: booking.fare,
          commission,
          status: 'pending',
          dueAt: new Date(Date.now() + 3 * 86400000).toISOString(),
          method: 'cash',
          note: 'Cobro en efectivo generado automáticamente.',
        }
      : null

  return {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            status: 'completed',
            progress: 1,
            completedAt: now,
            paymentStatus: booking.paymentMethod === 'cash' ? 'pending' : 'completed',
            commission,
            driverEarning,
            statusSince: Date.now(),
            driverPos: [b.to.lat, b.to.lng],
          }
        : b,
    ),
    drivers: state.drivers.map((d) =>
      d.id === booking.driverId
        ? {
            ...d,
            status: d.status === 'offline' ? 'offline' : 'online',
            trips: (d.trips || 0) + 1,
            earnings: round2((d.earnings || 0) + driverEarning),
          }
        : d,
    ),
    vehicles: state.vehicles.map((v) =>
      v.id === booking.vehicleId
        ? { ...v, status: v.status === 'maintenance' ? 'maintenance' : 'available' }
        : v,
    ),
    transactions: alreadyPaid ? state.transactions : [transaction, ...state.transactions],
    collections: collection ? [collection, ...state.collections] : state.collections,
    recordings: [recording, ...state.recordings],
    notifications: [
      notification(
        'trip',
        'Viaje completado',
        `${customer?.name || 'Cliente'} · ${booking.id} · ${booking.from.name} → ${booking.to.name}. Comisión: ${commission.toFixed(2)} €.`,
        '/admin/viajes',
      ),
      notification(
        'payment',
        'Pago generado',
        `Se ha registrado el pago de ${booking.fare.toFixed(2)} € del viaje ${booking.id}.`,
        '/admin/pagos',
      ),
      ...state.notifications,
    ].slice(0, 80),
  }
}

export function AppProvider({ children }) {
  const [state, setState] = useState(loadState)
  const [toasts, setToasts] = useState([])
  const [tourOpen, setTourOpen] = useState(false)
  const [roleMenuSignal, setRoleMenuSignal] = useState(0)

  // Persist the whole demo database. This is the only backend this prototype
  // uses — everything is simulated and stays in the browser.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (e) {
      // Large camera snapshots can exceed the quota; drop snapshots and retry.
      try {
        const snapshot = {
          ...state,
          customers: state.customers.map((c) => ({ ...c, faceSnapshot: null })),
          drivers: state.drivers.map((d) => ({ ...d, faceSnapshot: null })),
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
      } catch {
        /* storage unavailable — the demo still works for this session */
      }
    }
  }, [state])

  useEffect(() => {
    document.documentElement.lang = state.settings.locale === 'en' ? 'en' : 'es'
  }, [state.settings.locale])

  const toast = useCallback((message, type = 'success', title) => {
    const id = uid('toast')
    setToasts((prev) => [...prev, { id, message, type, title }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4200)
    return id
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // ---- simulation engine -------------------------------------------------
  useEffect(() => {
    if (!state.settings.demoMode) return undefined
    const timer = window.setInterval(() => {
      setState((prev) => {
        const speed = Number(prev.settings.demoSpeed) || 1
        let next = prev
        let changed = false
        const updatedBookings = []
        const completedIds = []
        const assignIds = []
        const bookingSnapshot = prev.bookings.map((b) => {
          if (b.auto === false) return b
          const elapsed = (Date.now() - (b.statusSince || Date.now())) / 1000
          if (b.status === 'searching' && prev.settings.autoAccept && elapsed > 6) {
            assignIds.push(b.id)
            return b
          }
          if (b.status === 'accepted' && elapsed > 6) {
            changed = true
            return { ...b, status: 'arriving', statusSince: Date.now(), approachProgress: 0.02 }
          }
          if (b.status === 'arriving') {
            const step = 0.045 * speed
            const approach = Math.min(1, (b.approachProgress || 0) + step)
            const from = b.approachFrom || [b.from.lat + 0.012, b.from.lng - 0.008]
            const pos = [
              from[0] + (b.from.lat - from[0]) * approach,
              from[1] + (b.from.lng - from[1]) * approach,
            ]
            changed = true
            if (approach >= 1) {
              return {
                ...b,
                approachProgress: 1,
                driverPos: [b.from.lat, b.from.lng],
                status: 'arrived',
                statusSince: Date.now(),
              }
            }
            return { ...b, approachProgress: approach, driverPos: pos }
          }
          if (b.status === 'arrived' && elapsed > 5) {
            changed = true
            return {
              ...b,
              status: 'in_progress',
              startedAt: b.startedAt || new Date().toISOString(),
              statusSince: Date.now(),
              progress: 0,
            }
          }
          if (b.status === 'in_progress') {
            const progress = Math.min(1, (b.progress || 0) + 0.011 * speed)
            changed = true
            if (progress >= 1) {
              completedIds.push(b.id)
              return { ...b, progress: 1, driverPos: [b.to.lat, b.to.lng] }
            }
            return {
              ...b,
              progress,
              driverPos: pointAlongRoute(b.route, progress),
            }
          }
          return b
        })
        if (!changed && assignIds.length === 0) return prev
        next = { ...prev, bookings: bookingSnapshot }
        assignIds.forEach((id) => {
          const booking = next.bookings.find((b) => b.id === id)
          if (!booking) return
          const available = next.drivers.filter(
            (d) =>
              d.status === 'online' &&
              d.verification === 'approved' &&
              d.vehicleId &&
              !next.bookings.some(
                (other) =>
                  other.id !== id &&
                  other.driverId === d.id &&
                  ['accepted', 'arriving', 'arrived', 'in_progress'].includes(other.status),
              ),
          )
          const exact = available.filter((d) => {
            const v = next.vehicles.find((x) => x.id === d.vehicleId)
            return v?.category === booking.category
          })
          const chosen = exact[0] || available[0]
          if (chosen) next = assignBookingToDriver(next, id, chosen.id)
        })
        completedIds.forEach((id) => {
          next = settleTrip(next, id, { auto: true })
        })
        // Softly move idle online vehicles around the city centre so the live
        // admin map always feels alive (clearly simulated).
        if (next.settings.demoMode && next.bookings.some((b) => b.status === 'in_progress')) {
          next = {
            ...next,
            drivers: next.drivers.map((d, idx) => {
              if (d.status !== 'online' || idx === 0) return d
              const lat = 40.4168 + Math.sin(Date.now() / 40000 + idx) * 0.008
              const lng = -3.7038 + Math.cos(Date.now() / 47000 + idx) * 0.01
              return { ...d, simulatedPos: [lat, lng] }
            }),
          }
        }
        return next
      })
    }, 1200)
    return () => window.clearInterval(timer)
  }, [state.settings.demoMode, state.settings.autoAccept, state.settings.demoSpeed])

  // ---- session / ui ------------------------------------------------------
  const setRole = useCallback((role) => {
    setState((prev) => ({
      ...prev,
      session: {
        ...prev.session,
        role,
        authenticated: true,
        startedAt: prev.session.startedAt || new Date().toISOString(),
      },
      onboarding: { ...prev.onboarding, completed: true },
    }))
  }, [])

  const login = useCallback(
    (role, email) => {
      setState((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          role,
          authenticated: true,
          startedAt: new Date().toISOString(),
          loggedEmail: email || null,
        },
        onboarding: { ...prev.onboarding, completed: true },
      }))
    },
    [],
  )

  const logout = useCallback(() => {
    setState((prev) => ({
      ...prev,
      session: { ...prev.session, authenticated: false },
    }))
  }, [])

  const updateSettings = useCallback((patch) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }))
  }, [])

  const markTourSeen = useCallback(() => {
    setState((prev) => ({
      ...prev,
      onboarding: { ...prev.onboarding, seenTour: true, completed: true },
    }))
  }, [])

  // ---- customers / drivers / vehicles -----------------------------------
  const updateCustomer = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }))
  }, [])

  const addCustomer = useCallback((data) => {
    const id = shortId('CUS')
    setState((prev) => ({
      ...prev,
      customers: [
        {
          id,
          name: data.name,
          email: data.email,
          phone: data.phone || '',
          city: data.city || 'Madrid',
          joined: new Date().toISOString(),
          status: 'active',
          rating: 0,
          trips: 0,
          spend: 0,
          notes: 'Cuenta creada desde el registro de la demo.',
          verification: { face: 'unverified', identity: 'unverified' },
          card: '',
          language: prev.settings.locale,
        },
        ...prev.customers,
      ],
    }))
    return id
  }, [])

  const toggleCustomerBlock = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === id ? { ...c, status: c.status === 'blocked' ? 'active' : 'blocked' } : c,
      ),
    }))
  }, [])

  const registerCustomer = useCallback((data) => {
    const id = shortId('CUS')
    setState((prev) => ({
      ...prev,
      customers: [
        {
          id,
          name: data.name,
          email: data.email,
          phone: data.phone || '',
          city: data.city || 'Madrid',
          joined: new Date().toISOString(),
          status: 'active',
          rating: 0,
          trips: 0,
          spend: 0,
          notes: 'Cuenta de cliente creada desde el registro de la demo.',
          verification: { face: 'unverified', identity: 'unverified' },
          card: '',
          language: prev.settings.locale,
          newAccount: true,
        },
        ...prev.customers,
      ],
      session: {
        ...prev.session,
        role: 'customer',
        customerId: id,
        authenticated: true,
        startedAt: new Date().toISOString(),
      },
      onboarding: { ...prev.onboarding, completed: true },
      notifications: pushNotification(
        prev,
        'driver',
        'Nuevo cliente registrado',
        `${data.name} ha creado una cuenta en la demo.`,
        '/admin/clientes',
      ),
    }))
    return id
  }, [])

  const registerDriver = useCallback((data) => {
    const id = shortId('DRV')
    setState((prev) => ({
      ...prev,
      drivers: [
        {
          id,
          name: data.name,
          email: data.email,
          phone: data.phone || '',
          city: data.city || 'Madrid',
          joined: new Date().toISOString(),
          status: 'offline',
          verification: 'pending',
          rating: 0,
          trips: 0,
          acceptance: 0,
          earnings: 0,
          licenseNumber: data.licenseNumber || 'Pendiente',
          licenseExpiry: data.licenseExpiry || null,
          vehicleId: null,
          notes: 'Alta de conductor desde el registro de la demo. Verificación pendiente.',
          docs: { face: 'pending', identity: 'pending', license: 'pending', insurance: 'pending', permit: 'pending' },
          faceSnapshot: null,
          bank: '',
          ratingCount: 0,
          newAccount: true,
        },
        ...prev.drivers,
      ],
      session: {
        ...prev.session,
        role: 'driver',
        driverId: id,
        authenticated: true,
        startedAt: new Date().toISOString(),
      },
      onboarding: { ...prev.onboarding, completed: true },
      notifications: pushNotification(
        prev,
        'verification',
        'Nuevo conductor registrado',
        `${data.name} está pendiente de verificación.`,
        '/admin/verificacion',
      ),
    }))
    return id
  }, [])

  const updateDriver = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }))
  }, [])

  const setDriverStatus = useCallback((id, status) => {
    setState((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) => (d.id === id ? { ...d, status } : d)),
    }))
  }, [])

  const toggleDriverActive = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) =>
        d.id === id
          ? { ...d, status: d.status === 'offline' && d.verification === 'approved' ? 'online' : 'offline' }
          : d,
      ),
    }))
  }, [])

  const addDriver = useCallback((data) => {
    const id = shortId('DRV')
    setState((prev) => ({
      ...prev,
      drivers: [
        {
          id,
          name: data.name,
          email: data.email,
          phone: data.phone || '',
          city: data.city || 'Madrid',
          joined: new Date().toISOString(),
          status: 'offline',
          verification: data.verification || 'pending',
          rating: 0,
          trips: 0,
          acceptance: 0,
          earnings: 0,
          licenseNumber: data.licenseNumber || 'Pendiente',
          licenseExpiry: data.licenseExpiry || null,
          vehicleId: data.vehicleId || null,
          notes: data.notes || 'Conductor añadido desde administración (demo).',
          docs: { face: 'pending', identity: 'pending', license: 'pending', insurance: 'pending', permit: 'pending' },
          faceSnapshot: null,
          bank: data.bank || '',
          ratingCount: 0,
        },
        ...prev.drivers,
      ],
    }))
    return id
  }, [])

  const addVehicle = useCallback((data) => {
    const id = shortId('VEH')
    setState((prev) => ({
      ...prev,
      vehicles: [
        {
          id,
          plate: data.plate.toUpperCase(),
          make: data.make,
          model: data.model,
          year: Number(data.year) || new Date().getFullYear(),
          color: data.color || 'Blanco',
          category: data.category || 'comfort',
          driverId: data.driverId || null,
          status: data.driverId ? 'available' : 'offline',
          km: 0,
          insuranceProvider: data.insuranceProvider || 'Pendiente',
          insurancePolicy: data.insurancePolicy || '—',
          insuranceExpiry: data.insuranceExpiry || null,
          permitNumber: data.permitNumber || '—',
          permitExpiry: data.permitExpiry || null,
          lastInspection: new Date().toISOString(),
          notes: data.notes || '',
        },
        ...prev.vehicles,
      ],
      drivers: data.driverId
        ? prev.drivers.map((d) => (d.id === data.driverId ? { ...d, vehicleId: id } : d))
        : prev.drivers,
    }))
    return id
  }, [])

  const updateVehicle = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }))
  }, [])

  const deleteVehicle = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.filter((v) => v.id !== id),
      drivers: prev.drivers.map((d) => (d.vehicleId === id ? { ...d, vehicleId: null } : d)),
    }))
  }, [])

  // ---- bookings ----------------------------------------------------------
  const createBooking = useCallback(
    ({ customerId, from, to, category, paymentMethod = 'card', note = '' }) => {
      const id = shortId('BK')
      const est = estimateTrip(from, to, category)
      const settings = state.settings
      const now = new Date()
      const booking = {
        id,
        customerId: customerId || state.session.customerId || 'c1',
        driverId: null,
        vehicleId: null,
        category,
        from,
        to,
        route: buildRoute(from, to),
        distanceKm: est.distanceKm,
        durationMin: est.durationMin,
        fare: est.fare,
        commissionRate: settings.commissionRate,
        commission: round2(est.fare * (settings.commissionRate / 100)),
        driverEarning: round2(est.fare * (1 - settings.commissionRate / 100)),
        status: 'searching',
        paymentMethod,
        paymentStatus: 'pending',
        createdAt: now.toISOString(),
        acceptedAt: null,
        startedAt: null,
        completedAt: null,
        cancelledAt: null,
        cancelReason: '',
        rating: null,
        review: '',
        progress: 0,
        driverPos: null,
        statusSince: now.getTime(),
        approachFrom: null,
        approachProgress: 0,
        auto: true,
        rejectedBy: [],
        disputed: false,
        note,
        index: 0,
      }
      setState((prev) => ({
        ...prev,
        bookings: [booking, ...prev.bookings],
        chats: { ...prev.chats, [id]: [] },
        notifications: pushNotification(
          prev,
          'booking',
          'Nueva reserva creada',
          `${booking.from.name} → ${booking.to.name} · ${booking.fare.toFixed(2)} €`,
          '/admin/reservas',
        ),
      }))
      return booking
    },
    [state.settings],
  )

  const acceptBooking = useCallback(
    (bookingId, driverId) => {
      setState((prev) => {
        const booking = prev.bookings.find((b) => b.id === bookingId)
        if (!booking) return prev
        return assignBookingToDriver(prev, bookingId, driverId || prev.session.driverId || 'd1')
      })
      toast('Viaje aceptado. Dirígete al punto de recogida.', 'success', 'Nuevo viaje')
    },
    [toast],
  )

  const rejectBooking = useCallback(
    (bookingId, driverId) => {
      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId
            ? { ...b, rejectedBy: [...(b.rejectedBy || []), driverId || prev.session.driverId] }
            : b,
        ),
      }))
      toast('Solicitud rechazada. Se ofrecerá a otro conductor.', 'info')
    },
    [toast],
  )

  const cancelBooking = useCallback(
    (bookingId, reason = 'Cancelado por el cliente') => {
      setState((prev) => {
        const booking = prev.bookings.find((b) => b.id === bookingId)
        if (!booking) return prev
        return {
          ...prev,
          bookings: prev.bookings.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  status: 'cancelled',
                  cancelledAt: new Date().toISOString(),
                  cancelReason: reason,
                  auto: false,
                  progress: 0,
                  statusSince: Date.now(),
                }
              : b,
          ),
          drivers: prev.drivers.map((d) =>
            d.id === booking.driverId && d.status === 'on_trip' ? { ...d, status: 'online' } : d,
          ),
          vehicles: prev.vehicles.map((v) =>
            v.id === booking.vehicleId && v.status === 'on_trip' ? { ...v, status: 'available' } : v,
          ),
          notifications: pushNotification(
            prev,
            'trip',
            'Reserva cancelada',
            `${booking.id} · ${reason}`,
            '/admin/reservas',
          ),
        }
      })
      toast('Reserva cancelada. Se ha notificado a las partes.', 'warning', 'Reserva cancelada')
    },
    [toast],
  )

  const driverArrived = useCallback(
    (bookingId) => {
      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: 'arrived',
                driverPos: [b.from.lat, b.from.lng],
                approachProgress: 1,
                statusSince: Date.now(),
              }
            : b,
        ),
      }))
      toast('Cliente notificado: has llegado al punto de recogida.', 'success')
    },
    [toast],
  )

  const startBooking = useCallback(
    (bookingId) => {
      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: 'in_progress',
                startedAt: new Date().toISOString(),
                progress: 0,
                statusSince: Date.now(),
                auto: true,
              }
            : b,
        ),
        notifications: pushNotification(
          prev,
          'trip',
          'Viaje iniciado',
          `El viaje ${bookingId} está en curso. La grabación simulada se ha activado.`,
          '/admin/viajes',
        ),
      }))
      toast('Viaje iniciado. Seguimiento GPS simulado activo.', 'success', 'En ruta')
    },
    [toast],
  )

  const completeBooking = useCallback(
    (bookingId) => {
      setState((prev) => settleTrip(prev, bookingId))
      toast('Viaje completado. Pago y comisión calculados.', 'success', 'Viaje finalizado')
    },
    [toast],
  )

  const advanceBooking = useCallback((bookingId, amount = 0.1) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id !== bookingId) return b
        if (b.status === 'in_progress') {
          const progress = Math.min(0.99, (b.progress || 0) + amount)
          return { ...b, progress, driverPos: pointAlongRoute(b.route, progress) }
        }
        return b
      }),
    }))
  }, [])

  const rateBooking = useCallback(
    (bookingId, rating, review = '') => {
      setState((prev) => {
        const booking = prev.bookings.find((b) => b.id === bookingId)
        if (!booking) return prev
        return {
          ...prev,
          bookings: prev.bookings.map((b) =>
            b.id === bookingId ? { ...b, rating, review } : b,
          ),
          drivers: prev.drivers.map((d) => {
            if (d.id !== booking.driverId) return d
            const count = (d.ratingCount || 1) + 1
            const newRating = ((d.rating || 0) * (count - 1) + rating) / count
            return {
              ...d,
              rating: Math.round(newRating * 100) / 100,
              ratingCount: count,
            }
          }),
          notifications: pushNotification(
            prev,
            'support',
            'Nueva valoración recibida',
            `${rating}★ en el viaje ${bookingId}.`,
            '/admin/conductores',
          ),
        }
      })
      toast('¡Gracias por tu valoración!', 'success')
    },
    [toast],
  )

  const sendMessage = useCallback((bookingId, from, text) => {
    if (!text.trim()) return
    setState((prev) => {
      const message = {
        id: uid('msg'),
        from,
        text: text.trim(),
        at: new Date().toISOString(),
      }
      return {
        ...prev,
        chats: {
          ...prev.chats,
          [bookingId]: [...(prev.chats[bookingId] || []), message],
        },
      }
    })
    // Friendly canned response to keep the chat demo alive.
    window.setTimeout(() => {
      setState((prev) => {
        const booking = prev.bookings.find((b) => b.id === bookingId)
        if (!booking) return prev
        const replies =
          from === 'customer'
            ? [
                'Recibido, gracias. En un momento estoy allí.',
                'Perfecto, te aviso cuando llegue.',
                'De acuerdo. Cualquier cosa me dices por aquí.',
              ]
            : [
                'Entendido, gracias por avisar.',
                'Perfecto, te espero en el punto indicado.',
                'Voy saliendo, nos vemos en unos minutos.',
              ]
        const message = {
          id: uid('msg'),
          from: from === 'customer' ? 'driver' : 'customer',
          text: replies[Math.floor(Math.random() * replies.length)],
          at: new Date().toISOString(),
          auto: true,
        }
        return {
          ...prev,
          chats: {
            ...prev.chats,
            [bookingId]: [...(prev.chats[bookingId] || []), message],
          },
        }
      })
    }, 1700)
  }, [])

  // ---- support tickets ---------------------------------------------------
  const createTicket = useCallback(
    ({ customerId, subject, category, priority: p = 'medium', message, assignee = 'Sin asignar' }) => {
      const id = shortId('TCK')
      setState((prev) => {
        const customer = prev.customers.find((c) => c.id === customerId)
        const ticket = {
          id,
          customerId,
          subject,
          category,
          priority: p,
          status: 'open',
          agent: assignee,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          messages: [
            {
              id: uid('m'),
              from: 'customer',
              author: customer?.name || 'Cliente',
              text: message,
              at: new Date().toISOString(),
            },
          ],
        }
        return {
          ...prev,
          tickets: [ticket, ...prev.tickets],
          notifications: pushNotification(
            prev,
            'support',
            'Nueva incidencia de cliente',
            `${customer?.name || 'Cliente'}: ${subject}`,
            '/admin/soporte',
          ),
        }
      })
      toast('Solicitud enviada. Te responderemos en breve.', 'success', 'Ticket creado')
      return id
    },
    [toast],
  )

  const replyTicket = useCallback((ticketId, from, text, author) => {
    if (!text.trim()) return
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: from === 'agent' ? 'in_progress' : 'pending',
              updatedAt: new Date().toISOString(),
              messages: [
                ...t.messages,
                {
                  id: uid('m'),
                  from,
                  author,
                  text: text.trim(),
                  at: new Date().toISOString(),
                },
              ],
            }
          : t,
      ),
    }))
  }, [])

  const updateTicket = useCallback((ticketId, patch) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t,
      ),
    }))
  }, [])

  const createTechTicket = useCallback(
    ({ title, category, priority: p, reporter, device, notes }) => {
      const id = shortId('TEC')
      setState((prev) => ({
        ...prev,
        techTickets: [
          {
            id,
            title,
            category,
            priority: p || 'medium',
            status: 'open',
            reporter: reporter || 'Interno',
            device: device || 'Web',
            technician: 'Sin asignar',
            createdAt: new Date().toISOString(),
            notes: notes || '',
          },
          ...prev.techTickets,
        ],
        notifications: pushNotification(
          prev,
          'support',
          'Nueva incidencia técnica',
          `${title} (${p || 'media'})`,
          '/admin/soporte-tecnico',
        ),
      }))
      toast('Incidencia técnica registrada.', 'success')
      return id
    },
    [toast],
  )

  const updateTechTicket = useCallback((ticketId, patch) => {
    setState((prev) => ({
      ...prev,
      techTickets: prev.techTickets.map((t) =>
        t.id === ticketId ? { ...t, ...patch } : t,
      ),
    }))
  }, [])

  // ---- verification ------------------------------------------------------
  const uploadVerification = useCallback(
    ({ subjectType, subjectId, type, fileName, faceImage = null }) => {
      setState((prev) => {
        const existing = prev.verificationRequests.find(
          (v) => v.subjectType === subjectType && v.subjectId === subjectId && v.type === type && v.status !== 'rejected',
        )
        const request = {
          id: existing?.id || shortId('VR'),
          subjectType,
          subjectId,
          type,
          status: 'pending',
          submittedAt: new Date().toISOString(),
          fileName: fileName || (type === 'face' ? 'captura_facial_demo.jpg' : 'documento_demo.pdf'),
          faceImage: faceImage || existing?.faceImage || null,
          note: 'Documento subido desde la demo. Pendiente de revisión manual.',
          reviewedAt: null,
          reviewer: null,
        }
        const subjectPatch = (subject) => {
          if (subjectType === 'driver') {
            return {
              ...subject,
              docs: { ...subject.docs, [type === 'identity' ? 'identity' : type]: 'pending' },
              verification:
                subject.verification === 'approved' && type !== 'face'
                  ? 'pending'
                  : subject.verification,
              faceSnapshot: faceImage || subject.faceSnapshot,
            }
          }
          return {
            ...subject,
            verification: { ...subject.verification, [type]: 'pending' },
            faceSnapshot: faceImage || subject.faceSnapshot,
          }
        }
        return {
          ...prev,
          verificationRequests: existing
            ? prev.verificationRequests.map((v) => (v.id === existing.id ? request : v))
            : [request, ...prev.verificationRequests],
          drivers:
            subjectType === 'driver'
              ? prev.drivers.map((d) => (d.id === subjectId ? subjectPatch(d) : d))
              : prev.drivers,
          customers:
            subjectType === 'customer'
              ? prev.customers.map((c) => (c.id === subjectId ? subjectPatch(c) : c))
              : prev.customers,
          notifications: pushNotification(
            prev,
            'verification',
            'Documentación recibida',
            `${type} de ${subjectId} pendiente de revisión.`,
            '/admin/verificacion',
          ),
        }
      })
      toast('Documento enviado para revisión.', 'success', 'Verificación')
    },
    [toast],
  )

  const reviewVerification = useCallback(
    (requestId, decision, reason = '') => {
      setState((prev) => {
        const request = prev.verificationRequests.find((v) => v.id === requestId)
        if (!request) return prev
        const approved = decision === 'approved'
        const updatedRequests = prev.verificationRequests.map((v) =>
          v.id === requestId
            ? {
                ...v,
                status: decision,
                note: approved ? 'Verificación simulada aprobada.' : reason || 'Documentación no válida.',
                reviewedAt: new Date().toISOString(),
                reviewer: 'Admin Demo',
              }
            : v,
        )
        const apply = (subject) => {
          if (request.subjectType === 'driver') {
            const docs = { ...subject.docs, [request.type]: decision }
            const allApproved = ['face', 'identity', 'license', 'insurance', 'permit'].every(
              (key) => docs[key] === 'approved',
            )
            const anyRejected = Object.values(docs).includes('rejected')
            return {
              ...subject,
              docs,
              verification: allApproved ? 'approved' : anyRejected ? 'rejected' : 'pending',
            }
          }
          return {
            ...subject,
            verification: { ...subject.verification, [request.type]: decision },
          }
        }
        return {
          ...prev,
          verificationRequests: updatedRequests,
          drivers:
            request.subjectType === 'driver'
              ? prev.drivers.map((d) => (d.id === request.subjectId ? apply(d) : d))
              : prev.drivers,
          customers:
            request.subjectType === 'customer'
              ? prev.customers.map((c) => (c.id === request.subjectId ? apply(c) : c))
              : prev.customers,
          notifications: pushNotification(
            prev,
            'verification',
            approved ? 'Verificación aprobada' : 'Verificación rechazada',
            `${request.type} · ${request.subjectId}${approved ? '' : ` · ${reason}`}`,
            '/admin/verificacion',
          ),
        }
      })
      toast(
        decision === 'approved' ? 'Documento aprobado correctamente.' : 'Documento rechazado.',
        decision === 'approved' ? 'success' : 'error',
      )
    },
    [toast],
  )

  // ---- money -------------------------------------------------------------
  const refundTransaction = useCallback(
    (transactionId, reason = 'Reembolso solicitado por el cliente') => {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === transactionId
            ? {
                ...t,
                status: 'refunded',
                note: `${t.note ? `${t.note} ` : ''}Reembolso simulado: ${reason}`,
              }
            : t,
        ),
        notifications: pushNotification(
          prev,
          'payment',
          'Reembolso procesado',
          `${transactionId} · ${reason}`,
          '/admin/pagos',
        ),
      }))
      toast('Reembolso simulado registrado.', 'success', 'Pagos')
    },
    [toast],
  )

  const payPayout = useCallback(
    (payoutId) => {
      setState((prev) => ({
        ...prev,
        payouts: prev.payouts.map((p) =>
          p.id === payoutId
            ? { ...p, status: 'paid', paidAt: new Date().toISOString() }
            : p,
        ),
      }))
      toast('Pago al conductor marcado como realizado.', 'success', 'Tesorería')
    },
    [toast],
  )

  const settleCollection = useCallback(
    (collectionId) => {
      setState((prev) => ({
        ...prev,
        collections: prev.collections.map((c) =>
          c.id === collectionId ? { ...c, status: 'settled', settledAt: new Date().toISOString() } : c,
        ),
      }))
      toast('Cobro registrado y conciliado.', 'success', 'Cobros')
    },
    [toast],
  )

  const createPayout = useCallback(
    ({ driverId, amount, method = 'Transferencia SEPA', iban = '', note = '' }) => {
      const id = shortId('PO')
      setState((prev) => ({
        ...prev,
        payouts: [
          {
            id,
            driverId,
            amount: round2(amount),
            status: 'pending',
            requestedAt: new Date().toISOString(),
            method,
            iban: iban || prev.drivers.find((d) => d.id === driverId)?.bank || '—',
            note,
          },
          ...prev.payouts,
        ],
      }))
      toast('Liquidación creada en la demo.', 'success', 'Tesorería')
      return id
    },
    [toast],
  )

  const addCollection = useCallback(
    ({ driverId, bookingId, amount, commission, dueAt, note = '' }) => {
      const id = shortId('CO')
      setState((prev) => ({
        ...prev,
        collections: [
          {
            id,
            driverId,
            bookingId: bookingId || '—',
            amount: round2(amount),
            commission: round2(commission ?? Number(amount) * 0.2),
            status: 'pending',
            dueAt: dueAt || new Date(Date.now() + 3 * 86400000).toISOString(),
            method: 'cash',
            note: note || 'Cobro creado manualmente desde la demo.',
          },
          ...prev.collections,
        ],
      }))
      toast('Cobro en efectivo registrado.', 'success', 'Cobros')
      return id
    },
    [toast],
  )

  const updateInsurance = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      insurances: prev.insurances.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    }))
  }, [])

  const updatePermit = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      permits: prev.permits.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }))
  }, [])

  // ---- sponsors & professionals -----------------------------------------
  const addSponsor = useCallback((data) => {
    const id = shortId('SPO')
    setState((prev) => ({
      ...prev,
      sponsors: [
        {
          id,
          company: data.company,
          contact: data.contact,
          email: data.email,
          phone: data.phone,
          tier: data.tier || 'Bronce',
          status: data.status || 'pending',
          monthlyFee: Number(data.monthlyFee) || 0,
          totalPaid: 0,
          startDate: new Date().toISOString(),
          endDate: data.endDate || new Date(Date.now() + 365 * 86400000).toISOString(),
          impressions: 0,
          clicks: 0,
          conversions: 0,
          notes: data.notes || '',
          payments: [],
        },
        ...prev.sponsors,
      ],
    }))
    return id
  }, [])

  const updateSponsor = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      sponsors: prev.sponsors.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }))
  }, [])

  const deleteSponsor = useCallback((id) => {
    setState((prev) => ({ ...prev, sponsors: prev.sponsors.filter((s) => s.id !== id) }))
  }, [])

  const recordSponsorPayment = useCallback(
    (sponsorId, amount) => {
      setState((prev) => ({
        ...prev,
        sponsors: prev.sponsors.map((s) =>
          s.id === sponsorId
            ? {
                ...s,
                totalPaid: round2((s.totalPaid || 0) + Number(amount)),
                payments: [
                  {
                    id: shortId('SP'),
                    sponsorId,
                    amount: Number(amount),
                    date: new Date().toISOString(),
                    status: 'paid',
                    concept: 'Pago manual registrado desde el panel',
                  },
                  ...s.payments,
                ],
              }
            : s,
        ),
      }))
      toast('Pago de patrocinio registrado.', 'success', 'Patrocinadores')
    },
    [toast],
  )

  const addProfessional = useCallback((data) => {
    const id = shortId('PRO')
    setState((prev) => ({
      ...prev,
      professionals: [
        {
          id,
          name: data.name,
          category: data.category,
          role: data.role,
          email: data.email,
          phone: data.phone,
          city: data.city || 'Madrid',
          experience: Number(data.experience) || 0,
          rate: Number(data.rate) || 0,
          availability: data.availability || 'Disponible',
          portfolio: data.portfolio || '',
          skills: (data.skills || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          notes: data.notes || '',
          addedAt: new Date().toISOString(),
        },
        ...prev.professionals,
      ],
    }))
    return id
  }, [])

  const updateProfessional = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      professionals: prev.professionals.map((p) =>
        p.id === id
          ? {
              ...p,
              ...patch,
              skills: Array.isArray(patch.skills)
                ? patch.skills
                : typeof patch.skills === 'string'
                  ? patch.skills.split(',').map((s) => s.trim()).filter(Boolean)
                  : p.skills,
            }
          : p,
      ),
    }))
  }, [])

  const deleteProfessional = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      professionals: prev.professionals.filter((p) => p.id !== id),
    }))
  }, [])

  // ---- notifications / roles / recordings --------------------------------
  const markNotificationRead = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }))
  }, [])

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }))
  }, [])

  const clearNotifications = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: [] }))
  }, [])

  const togglePermission = useCallback((roleId, key) => {
    setState((prev) => ({
      ...prev,
      roles: prev.roles.map((r) =>
        r.id === roleId
          ? { ...r, permissions: { ...r.permissions, [key]: !r.permissions[key] } }
          : r,
      ),
    }))
  }, [])

  const saveRecordingNote = useCallback((id, patch) => {
    setState((prev) => ({
      ...prev,
      recordings: prev.recordings.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }))
  }, [])

  const deleteRecording = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      recordings: prev.recordings.filter((r) => r.id !== id),
    }))
  }, [])

  const resetDemo = useCallback(() => {
    const fresh = createSeedData()
    setState(fresh)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh))
    } catch {
      /* ignore */
    }
    toast('Todos los datos de demostración se han restablecido.', 'success', 'Demo restablecida')
  }, [toast])

  const value = useMemo(
    () => ({
      ...state,
      toast,
      toasts,
      dismissToast,
      tourOpen,
      setTourOpen,
      markTourSeen,
      setRole,
      login,
      logout,
      updateSettings,
      updateCustomer,
      addCustomer,
      registerCustomer,
      registerDriver,
      toggleCustomerBlock,
      updateDriver,
      addDriver,
      setDriverStatus,
      toggleDriverActive,
      addVehicle,
      updateVehicle,
      deleteVehicle,
      createBooking,
      acceptBooking,
      rejectBooking,
      cancelBooking,
      driverArrived,
      startBooking,
      completeBooking,
      advanceBooking,
      rateBooking,
      sendMessage,
      createTicket,
      replyTicket,
      updateTicket,
      createTechTicket,
      updateTechTicket,
      uploadVerification,
      reviewVerification,
      refundTransaction,
      payPayout,
      settleCollection,
      createPayout,
      addCollection,
      updateInsurance,
      updatePermit,
      addSponsor,
      updateSponsor,
      deleteSponsor,
      recordSponsorPayment,
      addProfessional,
      updateProfessional,
      deleteProfessional,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      togglePermission,
      saveRecordingNote,
      deleteRecording,
      resetDemo,
      roleMenuSignal,
      setRoleMenuSignal,
    }),
    [
      state,
      toast,
      toasts,
      dismissToast,
      tourOpen,
      markTourSeen,
      setRole,
      login,
      logout,
      updateSettings,
      updateCustomer,
      addCustomer,
      registerCustomer,
      registerDriver,
      toggleCustomerBlock,
      updateDriver,
      addDriver,
      setDriverStatus,
      toggleDriverActive,
      addVehicle,
      updateVehicle,
      deleteVehicle,
      createBooking,
      acceptBooking,
      rejectBooking,
      cancelBooking,
      driverArrived,
      startBooking,
      completeBooking,
      advanceBooking,
      rateBooking,
      sendMessage,
      createTicket,
      replyTicket,
      updateTicket,
      createTechTicket,
      updateTechTicket,
      uploadVerification,
      reviewVerification,
      refundTransaction,
      payPayout,
      settleCollection,
      createPayout,
      addCollection,
      updateInsurance,
      updatePermit,
      addSponsor,
      updateSponsor,
      deleteSponsor,
      recordSponsorPayment,
      addProfessional,
      updateProfessional,
      deleteProfessional,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      togglePermission,
      saveRecordingNote,
      deleteRecording,
      resetDemo,
      roleMenuSignal,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

export { STORAGE_KEY }
