import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'

interface Props {
  lat: number
  lng: number
}

export default function LocationMap({ lat, lng }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<{ view: L.Map; marker: L.CircleMarker } | null>(null)

  useEffect(() => {
    const view = L.map(container.current!, { scrollWheelZoom: false })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(view)
    const marker = L.circleMarker([0, 0], { radius: 10, color: '#ffffff', weight: 3, fillColor: '#0369a1', fillOpacity: 1, interactive: false })
      .bindTooltip('Kỹ thuật viên', { permanent: true, direction: 'top', offset: [0, -10] })
    map.current = { view, marker }
    return () => {
      view.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    if (!map.current) return
    const { view, marker } = map.current
    marker.setLatLng([lat, lng])
    if (view.hasLayer(marker)) view.panTo([lat, lng])
    else {
      view.setView([lat, lng], 15)
      marker.addTo(view)
    }
  }, [lat, lng])

  return <div ref={container} role="region" aria-label="Bản đồ vị trí kỹ thuật viên" className="isolate h-72 w-full rounded-control bg-subtle" />
}
