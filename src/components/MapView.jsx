import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { cn } from '../lib/utils'

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const CAR_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14M6 17l1.5-5.5A2.5 2.5 0 0 1 9.9 9.5h4.2a2.5 2.5 0 0 1 2.4 2L18 17"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/><path d="M4 17h-1v-4l2-1M20 17h1v-4l-2-1"/></svg>`

function markerHtml(marker) {
  const { type, label, color, selected } = marker
  if (type === 'pickup' || type === 'destination') {
    const text = type === 'pickup' ? 'A' : 'B'
    const bg = type === 'pickup' ? '#2563eb' : '#0b1424'
    return `<div class="marker-pin" style="background:${bg};${selected ? 'transform:scale(1.12);' : ''}">${text}</div>`
  }
  if (type === 'driver' || type === 'vehicle') {
    const bg = color || (type === 'driver' ? '#0b1424' : '#2563eb')
    return `<div class="marker-car" style="background:${bg};position:relative;${selected ? 'transform:scale(1.12);' : ''}">${CAR_SVG}</div>`
  }
  return `<div class="marker-pin" style="background:${color || '#0f766e'};">${escapeHtml(label?.[0] || '•')}</div>`
}

export default function MapView({
  center = [40.4168, -3.7038],
  zoom = 13,
  routes = [],
  markers = [],
  className = '',
  fit = true,
  fitKey,
  onMarkerClick,
  selectedId,
  children,
  interactive = true,
  scrollWheelZoom = true,
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const featuresRef = useRef(null)
  const lastFitRef = useRef('')
  const timersRef = useRef([])
  const clickRef = useRef(onMarkerClick)
  clickRef.current = onMarkerClick

  // Initialise once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined
    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: false,
      attributionControl: true,
      preferCanvas: true,
      dragging: interactive,
      scrollWheelZoom: interactive && scrollWheelZoom,
      doubleClickZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive,
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
    })
    L.control.zoom({ position: 'bottomright' }).addTo(map)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · demo',
    }).addTo(map)
    featuresRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    const invalidate = () => {
      const timer = window.setTimeout(() => map.invalidateSize(), 60)
      timersRef.current.push(timer)
    }
    invalidate()
    const observer = new ResizeObserver(invalidate)
    observer.observe(containerRef.current)
    window.addEventListener('resize', invalidate)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', invalidate)
      timersRef.current.forEach((timer) => window.clearTimeout(timer))
      timersRef.current = []
      map.off()
      map.remove()
      mapRef.current = null
      featuresRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (fit) return
    map.setView(center, zoom, { animate: false })
  }, [center, zoom, fit])

  // Draw routes and markers
  useEffect(() => {
    const map = mapRef.current
    const group = featuresRef.current
    if (!map || !group) return
    group.clearLayers()

    const allPoints = []

    routes.forEach((route) => {
      if (!route || !route.coords || route.coords.length < 2) return
      allPoints.push(route.coords[0], route.coords[route.coords.length - 1])
      const path = Array.isArray(route.coords[0])
        ? route.coords
        : route.coords.map((p) => [p.lat, p.lng])
      // Outline improves readability over busy OSM streets.
      L.polyline(path, {
        color: '#ffffff',
        weight: (route.weight || 5) + 3,
        opacity: 0.75,
        lineJoin: 'round',
      }).addTo(group)
      L.polyline(path, {
        color: route.color || '#2563eb',
        weight: route.weight || 5,
        opacity: route.opacity ?? 1,
        dashArray: route.dashed ? '7 9' : undefined,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(group)
    })

    markers.forEach((marker) => {
      if (!marker?.position) return
      const [lat, lng] = marker.position
      allPoints.push([lat, lng])
      const icon = L.divIcon({
        html: markerHtml(marker),
        className: 'map-marker',
        iconSize: marker.type === 'driver' || marker.type === 'vehicle' ? [40, 40] : [34, 34],
        iconAnchor: marker.type === 'driver' || marker.type === 'vehicle' ? [20, 20] : [17, 34],
      })
      const leafletMarker = L.marker([lat, lng], {
        icon,
        title: marker.label,
        zIndexOffset: marker.type === 'driver' ? 600 : marker.type === 'pickup' || marker.type === 'destination' ? 500 : 200,
      }).addTo(group)
      if (marker.popup) {
        leafletMarker.bindPopup(`<div style="min-width:160px">${marker.popup}</div>`, {
          closeButton: false,
          offset: [0, -8],
        })
      }
      leafletMarker.on('click', () => {
        if (clickRef.current) clickRef.current(marker)
      })
      if (selectedId && marker.id === selectedId) {
        const timer = window.setTimeout(() => {
          if (mapRef.current === map) leafletMarker.openPopup()
        }, 80)
        timersRef.current.push(timer)
      }
    })

    const structural = fitKey || JSON.stringify(allPoints.slice(0, 2).concat(allPoints.slice(-2)))
    if (fit && allPoints.length > 0 && structural !== lastFitRef.current) {
      lastFitRef.current = structural
      const bounds = L.latLngBounds(allPoints)
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: false })
      }
    }
  }, [routes, markers, fit, fitKey, selectedId])

  return (
    <div className={cn('relative isolate overflow-hidden', className)}>
      <div ref={containerRef} className="h-full w-full" />
      {children}
      <div className="pointer-events-none absolute bottom-2 left-2 z-[400] rounded-md bg-white/85 px-1.5 py-0.5 text-[9px] font-medium text-ink-500 backdrop-blur">
        Mapa simulado · OpenStreetMap
      </div>
    </div>
  )
}
