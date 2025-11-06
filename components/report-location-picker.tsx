"use client"

import { useMemo } from "react"
import dynamic from "next/dynamic"
import type { LatLngLiteral } from "leaflet"

const LeafletMap = dynamic(() => import("@/components/report-location-picker.impl"), { ssr: false })

export type ReportLocation = {
  latitude: number
  longitude: number
}

type ReportLocationPickerProps = {
  value: ReportLocation
  onChange: (value: ReportLocation) => void
}

export function ReportLocationPicker({ value, onChange }: ReportLocationPickerProps) {
  const point = useMemo<LatLngLiteral>(
    () => ({ lat: value.latitude, lng: value.longitude }),
    [value.latitude, value.longitude],
  )

  return <LeafletMap position={point} onMove={(coords) => onChange({ latitude: coords.lat, longitude: coords.lng })} />
}
