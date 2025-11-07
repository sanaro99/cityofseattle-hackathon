"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/components/ui/use-toast"
import {
  createGeographicArea,
  GeographicAreaPayload,
  GeographicAreaRecord,
  listGeographicAreas,
  updateGeographicArea,
} from "@/lib/admin-service"

const emptyForm = {
  name: "",
  geojson: "",
  demographic: "",
}

export default function AreasPage() {
  const { toast } = useToast()
  const [areas, setAreas] = useState<GeographicAreaRecord[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [createForm, setCreateForm] = useState(emptyForm)
  const [editForm, setEditForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const token = useMemo(() => {
    if (typeof window === "undefined") return undefined
    return window.localStorage.getItem("accessToken") ?? undefined
  }, [])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const data = await listGeographicAreas(token)
        setAreas(data)
        if (data.length && selectedId === null) {
          setSelectedId(data[0].id)
        }
      } catch (error) {
        console.error(error)
        toast({
          title: "Failed to load areas",
          description: error instanceof Error ? error.message : "Unknown error",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [token, toast, selectedId])

  const selectedArea = useMemo(
    () => areas.find((entry) => entry.id === selectedId) ?? null,
    [areas, selectedId],
  )

  useEffect(() => {
    if (!selectedArea) {
      setEditForm(emptyForm)
      return
    }
    setEditForm({
      name: selectedArea.name,
      geojson: JSON.stringify(selectedArea.area_geojson ?? {}, null, 2),
      demographic: JSON.stringify(selectedArea.demographic_overlays ?? {}, null, 2),
    })
  }, [selectedArea])

  const parsePayload = (form: typeof emptyForm): GeographicAreaPayload => {
    const payload: GeographicAreaPayload = {}

    if (form.name.trim()) payload.name = form.name.trim()

    if (form.geojson.trim()) {
      try {
        payload.area_geojson = JSON.parse(form.geojson)
      } catch (error) {
        throw new Error("GeoJSON must be valid JSON.")
      }
    }

    if (form.demographic.trim()) {
      try {
        payload.demographic_overlays = JSON.parse(form.demographic)
      } catch (error) {
        throw new Error("Demographic overlays must be valid JSON.")
      }
    }

    return payload
  }

  const refreshAreas = async () => {
    const data = await listGeographicAreas(token)
    setAreas(data)
  }

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = parsePayload(createForm)
      if (!payload.name) {
        throw new Error("Area name is required.")
      }
      await createGeographicArea(payload, token)
      setCreateForm(emptyForm)
      await refreshAreas()
      toast({ title: "Area created" })
    } catch (error) {
      console.error(error)
      toast({
        title: "Unable to create area",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedArea) return
    setSaving(true)
    try {
      const payload = parsePayload(editForm)
      await updateGeographicArea(selectedArea.id, payload, token)
      await refreshAreas()
      toast({ title: "Area updated" })
    } catch (error) {
      console.error(error)
      toast({
        title: "Unable to update area",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Geographic areas</h1>
        <p className="text-sm text-muted-foreground">
          Define the service map, GeoJSON boundaries, and demographic overlays.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Area registry</CardTitle>
            <span className="text-sm text-muted-foreground">
              {loading ? "Loading…" : `${areas.length} areas`}
            </span>
          </CardHeader>
          <CardContent className="max-h-[540px] overflow-auto p-0">
            <ul className="divide-y divide-border">
              {areas.map((area) => (
                <li
                  key={area.id}
                  className={`cursor-pointer px-5 py-4 transition hover:bg-muted/40 ${
                    area.id === selectedId ? "bg-muted/60" : ""
                  }`}
                  onClick={() => setSelectedId(area.id)}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-foreground">{area.name}</p>
                      <p className="text-xs text-muted-foreground">ID #{area.id}</p>
                    </div>
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">
                      Polygons: {Array.isArray(area.area_geojson?.coordinates) ? area.area_geojson.coordinates.length : 0}
                    </span>
                  </div>
                </li>
              ))}
              {!areas.length && !loading && (
                <li className="px-5 py-8 text-center text-muted-foreground">
                  No geographic areas found.
                </li>
              )}
            </ul>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>New area</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <Input
                  placeholder="Area name"
                  value={createForm.name}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, name: event.target.value }))
                  }
                  required
                />
                <textarea
                  className="h-28 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                  placeholder='GeoJSON (e.g. {"type":"Polygon","coordinates":[...]})'
                  value={createForm.geojson}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, geojson: event.target.value }))
                  }
                  required
                />
                <textarea
                  className="h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                  placeholder='Demographic overlays JSON (optional)'
                  value={createForm.demographic}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, demographic: event.target.value }))
                  }
                />
                <Button type="submit" className="w-full" disabled={saving}>
                  {saving ? "Saving…" : "Create area"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {selectedArea && (
            <Card>
              <CardHeader>
                <CardTitle>Edit “{selectedArea.name}”</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdate} className="space-y-4">
                  <Input
                    placeholder="Area name"
                    value={editForm.name}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, name: event.target.value }))
                    }
                    required
                  />
                  <textarea
                    className="h-28 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                    value={editForm.geojson}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, geojson: event.target.value }))
                    }
                  />
                  <textarea
                    className="h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                    value={editForm.demographic}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, demographic: event.target.value }))
                    }
                  />
                  <Button type="submit" className="w-full" disabled={saving}>
                    {saving ? "Updating…" : "Update area"}
                  </Button>
                </form>
                <div className="mt-4 space-y-3 text-sm">
                  <div>
                    <p className="text-muted-foreground">GeoJSON</p>
                    <pre className="max-h-40 overflow-auto rounded-md bg-muted/60 p-3 text-xs">
                      {JSON.stringify(selectedArea.area_geojson ?? {}, null, 2)}
                    </pre>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Demographic overlays</p>
                    <pre className="max-h-32 overflow-auto rounded-md bg-muted/60 p-3 text-xs">
                      {JSON.stringify(selectedArea.demographic_overlays ?? {}, null, 2)}
                    </pre>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
