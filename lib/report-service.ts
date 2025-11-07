"use client"

import { apiFetch } from "./api-client"
import type { Report, ReportCategory, ReportStatus } from "@/lib/mock-data"

type BackendReport = {
  id: string
  title?: string
  description_original?: string
  summary?: string
  details?: string
  status?: string
  category?: string
  location_lat?: number
  location_lng?: number
  location_address?: string
  photos?: string[]
  created_at?: string
  updated_at?: string
  sub_category?: string
  urgency?: string
  priority_score?: number
  status_change_history?: BackendStatusChange[]
  request_number?: string
  assigned_employee?: {
    id?: string
    name?: string
    email?: string
  } | string
  metadata?: Record<string, unknown>
}

type BackendStatusChange = {
  status?: string
  new_status?: string
  notes?: string | null
  note?: string | null
  changed_at?: string
  created_at?: string
  updated_at?: string
  actor?: {
    id?: string
    name?: string
    email?: string
  }
  updated_by?: {
    id?: string
    name?: string
    email?: string
  }
}

export interface ClassificationResult {
  category?: string
  subCategory?: string
  urgency?: string
  description?: string
  title?: string
  department?: string
  dynamicFields?: Record<string, string>
  extractedData?: Record<string, any>
  warning?: string
}

const normaliseStatus = (status?: string): ReportStatus => {
  if (!status) return "submitted"
  return status.replace(/_/g, "-")
}

const mapStatusChange = (entry: BackendStatusChange) => ({
  status: (entry.new_status ?? entry.status ?? "").toString(),
  notes: entry.notes ?? entry.note ?? null,
  changedAt: entry.changed_at ?? entry.updated_at ?? entry.created_at,
  updatedBy: entry.actor ?? entry.updated_by ?? null,
})

const mapReport = (data: BackendReport, fallback?: Partial<Report>): Report => ({
  id: data.id,
  requestNumber: data.request_number ?? fallback?.requestNumber,
  title:
    data.title ??
    fallback?.title ??
    data.summary ??
    data.description_original ??
    fallback?.summary ??
    "City Service Request",
  summary: data.summary ?? data.description_original ?? fallback?.summary ?? "Submitted report",
  details: data.details ?? fallback?.details ?? data.description_original ?? "",
  category: (data.category ?? fallback?.category) as ReportCategory | string | undefined,
  subCategory: data.sub_category ?? fallback?.subCategory,
  urgency: data.urgency ?? fallback?.urgency,
  status: normaliseStatus(data.status),
  priorityScore: data.priority_score ?? fallback?.priorityScore ?? null,
  createdAt: data.created_at ?? fallback?.createdAt ?? new Date().toISOString(),
  location: {
    latitude: data.location_lat ?? fallback?.location?.latitude ?? 0,
    longitude: data.location_lng ?? fallback?.location?.longitude ?? 0,
    label: data.location_address ?? fallback?.location?.label,
  },
  attachments: Array.isArray(data.photos) ? data.photos : fallback?.attachments,
  assignedTo: data.assigned_employee
    ? typeof data.assigned_employee === "string"
      ? { id: data.assigned_employee }
      : {
          id: data.assigned_employee.id,
          name: data.assigned_employee.name,
          email: data.assigned_employee.email,
        }
    : fallback?.assignedTo ?? null,
  statusChangeHistory: Array.isArray(data.status_change_history)
    ? data.status_change_history.map(mapStatusChange)
    : fallback?.statusChangeHistory,
  metadata: data.metadata ?? fallback?.metadata,
})

const BACKEND_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").trim().replace(/\/+$/, "")
const FILE_UPLOAD_ENDPOINT = BACKEND_BASE_URL ? `${BACKEND_BASE_URL}/api/files/` : null

async function uploadReportPhoto(dataUrl: string, originalName?: string | null): Promise<string> {
  if (!FILE_UPLOAD_ENDPOINT) {
    throw new Error("Photo upload endpoint is not configured.")
  }

  const [meta, base64] = dataUrl.split(",", 2)
  if (!base64) {
    throw new Error("Invalid image data provided.")
  }

  const mimeMatch = meta?.match(/data:(.*?);base64/)
  const mimeType = mimeMatch?.[1] ?? "application/octet-stream"
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }

  const blob = new Blob([bytes], { type: mimeType })
  const formData = new FormData()
  const safeName =
    originalName && originalName.trim().length > 0 ? originalName : `report-photo-${Date.now()}.jpg`
  formData.append("file", blob, safeName)

  const response = await fetch(FILE_UPLOAD_ENDPOINT, {
    method: "POST",
    body: formData,
  })

  if (!response.ok) {
    const preview = await response.clone().text()
    console.error("[report-service] backend photo upload failed", {
      status: response.status,
      preview: preview.slice(0, 400),
    })
    throw new Error(preview || `Photo upload failed with status ${response.status}`)
  }

  const json = await response.json()
  const uploadedUrl: string | undefined = json?.file ?? json?.url ?? json?.path

  if (!uploadedUrl) {
    console.error("[report-service] upload response missing file url", json)
    throw new Error("Photo upload succeeded but did not return a file URL.")
  }

  return uploadedUrl
}

export type CreateReportInput = {
  reporterEmail: string
  title: string
  summary: string
  details: string
  category?: ReportCategory
  location: {
    label: string
    latitude: number
    longitude: number
  }
  attachmentDataUrl?: string | null
  attachmentFileName?: string | null
  subCategory?: string | null
  urgency?: string | null
  classification?: ClassificationResult | null
}

export async function createReport(input: CreateReportInput): Promise<Report> {
  const classificationCategory = (input.category ?? input.classification?.category ?? "General") as
    | ReportCategory
    | string
  const classificationSubCategory = input.subCategory ?? input.classification?.subCategory ?? ""

  const metadata: Record<string, unknown> = {
    submitted_via: "web-portal",
    ...(input.classification ? { classification: input.classification } : {}),
  }
  if (input.classification?.department) {
    metadata.department_hint = input.classification.department
  }
  if (input.classification?.dynamicFields) {
    metadata.dynamic_fields = input.classification.dynamicFields
  }

  const photos: string[] = []

  if (input.attachmentDataUrl) {
    if (process.env.NODE_ENV !== "production") {
      console.debug("[report-service] preparing photo upload", {
        hasEndpoint: Boolean(FILE_UPLOAD_ENDPOINT),
        fileName: input.attachmentFileName,
      })
    }

    try {
      const uploadedUrl = await uploadReportPhoto(input.attachmentDataUrl, input.attachmentFileName)
      photos.push(uploadedUrl)
      if (process.env.NODE_ENV !== "production") {
        console.debug("[report-service] photo uploaded", { uploadedUrl })
      }
    } catch (error) {
      console.error("[report-service] photo upload failed", error)
      throw new Error(
        error instanceof Error ? `We couldn't upload the photo: ${error.message}` : "Photo upload failed. Please try again.",
      )
    }
  }

  const payload = {
    description_original: input.details?.trim() ? input.details : input.summary,
    description_processed: input.summary,
    category: classificationCategory,
    sub_category: classificationSubCategory,
    location_lat: input.location.latitude,
    location_lng: input.location.longitude,
    location_address: input.location.label,
    photos,
  }

  if (process.env.NODE_ENV !== "production") {
    console.debug("[report-service] createReport →", {
      endpoint: "POST api/requests/",
      payload,
    })
  }

  try {
    const created = await apiFetch<BackendReport>("api/requests/", {
      method: "POST",
      body: JSON.stringify(payload),
    })

    if (process.env.NODE_ENV !== "production") {
      console.debug("[report-service] createReport ←", {
        id: created?.id,
        requestNumber: created?.request_number ?? created?.requestNumber,
        status: created?.status,
      })
    }

    const fallback: Partial<Report> = {
      title: input.title,
      summary: input.summary,
      details: input.details,
      category: classificationCategory,
      subCategory: classificationSubCategory || undefined,
      urgency: input.urgency ?? input.classification?.urgency,
      location: input.location,
      attachments: photos,
      metadata,
    }

    return mapReport(created, fallback)
  } catch (error) {
    console.error("[report-service] createReport error", error)
    const rawMessage =
      error instanceof Error
        ? error.message
        : "We couldn’t submit your report right now. Please try again in a moment."
    const friendlyMessage = rawMessage.toLowerCase().includes("auth")
      ? "We couldn’t submit your report right now. Please try again in a moment."
      : rawMessage
    throw new Error(friendlyMessage)
  }
}

export async function getReportById(id: string): Promise<Report | null> {
  const response = await apiFetch<BackendReport>(`/api/requests/${id}/`)
  if (!response?.id) return null
  return mapReport(response)
}

export async function classifyReport(input: {
  description: string
  latitude: number
  longitude: number
  address?: string
}): Promise<ClassificationResult> {
  const requestBody = {
    description: input.description,
    location: { lat: input.latitude, lng: input.longitude, address: input.address },
  }

  if (process.env.NODE_ENV !== "production") {
    console.debug("[report-service] classifyReport →", requestBody)
  }

  try {
    const raw = await apiFetch<{
      category?: string
      sub_category?: string | null
      urgency?: string
      extracted_data?: Record<string, string>
      title?: string
      description?: string
      department?: string
    }>("api/prioritization/classify/", {
      method: "POST",
      body: JSON.stringify(requestBody),
    })

    if (process.env.NODE_ENV !== "production") {
      console.debug("[report-service] classifyReport ←", raw)
    }

    const extracted = raw.extracted_data ?? {}
    const dynamicFields: Record<string, string> = {}

    const registerField = (key: string, value: unknown) => {
      if (value === null || value === undefined) return
      if (typeof value === "object") return
      dynamicFields[key] = String(value)
    }

    const hintedDynamic = (raw.dynamic_fields ?? extracted) as Record<string, unknown>
    Object.entries(hintedDynamic).forEach(([key, value]) => {
      if (["description", "title", "category", "sub_category", "urgency", "department"].includes(key)) return
      registerField(key, value)
    })

    const description =
      typeof raw.description === "string"
        ? raw.description
        : typeof extracted["description"] === "string"
          ? (extracted["description"] as string)
          : undefined

    const title =
      typeof raw.title === "string"
        ? raw.title
        : typeof extracted["title"] === "string"
          ? (extracted["title"] as string)
          : undefined

    const department =
      typeof raw.department === "string"
        ? raw.department
        : typeof extracted["department"] === "string"
          ? (extracted["department"] as string)
          : undefined

    return {
      category: raw.category,
      subCategory: raw.sub_category,
      urgency: raw.urgency,
      description,
      title,
      department,
      dynamicFields: Object.keys(dynamicFields).length ? dynamicFields : undefined,
      extractedData: extracted,
    }
  } catch (error) {
    console.error("[report-service] classifyReport error", error)
    throw new Error(
      error instanceof Error ? error.message : "We couldn’t analyze the report right now. Please try again shortly.",
    )
  }
}

export async function searchReportsByEmail(email: string, limit = 10): Promise<Report[]> {
  const params = new URLSearchParams({ email })
  params.set("limit", String(limit))

  try {
    const response = await apiFetch<BackendReport[]>(`/api/requests/search?${params.toString()}`)
    if (process.env.NODE_ENV !== "production") {
      console.debug("[report-service] searchReportsByEmail success", {
        email,
        resultCount: response?.length ?? 0,
      })
    }
    return (response ?? [])
      .slice(0, limit)
      .filter((item) => item?.id)
      .map((item) => mapReport(item))
  } catch (error) {
    if (error instanceof Error && /Authentication/i.test(error.message)) {
      console.warn("Report search requires authentication. Returning empty list.", error)
      return []
    }
    if (error instanceof Error && /404/.test(error.message)) {
      console.warn("Request search endpoint returned 404. Returning empty report list.", error)
      return []
    }
    throw error
  }
}

export async function listReportsByEmail(email: string, limit = 3): Promise<Report[]> {
  const response = await apiFetch<BackendReport[]>(`/api/requests/search/?email=${encodeURIComponent(email)}`)

  return (response ?? [])
    .slice(0, limit)
    .filter((item) => item?.id)
    .map((item) => mapReport(item))
}
