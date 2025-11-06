"use client"

import { useEffect } from "react"
import type { LatLngLiteral } from "leaflet"
import L from "leaflet"
import { MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet"
import "leaflet/dist/leaflet.css"

const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})
L.Marker.prototype.options.icon = defaultIcon

export default function ReportLocationLeaflet({
  position,
  onMove,
}: {
  position: LatLngLiteral
  onMove: (coords: LatLngLiteral) => void
}) {
  return (
    <MapContainer
      center={position}
      zoom={16}
      scrollWheelZoom
      className="h-64 w-full rounded-lg border border-border shadow-sm"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='© <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
      />
      <MarkerController position={position} onMove={onMove} />
    </MapContainer>
  )
}

function MarkerController({
  position,
  onMove,
}: {
  position: LatLngLiteral
  onMove: (coords: LatLngLiteral) => void
}) {
  const map = useMapEvents({
    click(event) {
      onMove(event.latlng)
    },
  })

  useEffect(() => {
    map.setView(position)
  }, [map, position])

  return (
    <Marker
      position={position}
      draggable
      eventHandlers={{
        dragend(event) {
          const marker = event.target as L.Marker
          onMove(marker.getLatLng())
        },
      }}
    />
  )
}
