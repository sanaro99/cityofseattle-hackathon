"use client"

import { apiFetch } from "@/lib/api-client"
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
  subCategory?: string | null
  urgency?: string | null
  classification?: ClassificationResult | null
}

export async function createReport(input: CreateReportInput): Promise<Report> {
  const metadata: Record<string, unknown> = { submitted_via: "web-portal" }
  if (input.classification) {
    metadata.classification = input.classification
    if (input.classification.department) {
      metadata.department_hint = input.classification.department
    }
    if (input.classification.dynamicFields) {
      metadata.dynamic_fields = input.classification.dynamicFields
    }
  }

  const body: Record<string, unknown> = {
    description_original: input.summary,
    details: input.details,
    title: input.title,
    category: input.category,
    sub_category: input.subCategory,
    urgency: input.urgency,
    location_lat: input.location.latitude,
    location_lng: input.location.longitude,
    location_address: input.location.label,
    photos: input.attachmentDataUrl ? [input.attachmentDataUrl] : [],
    citizen: input.reporterEmail
      ? {
          email: input.reporterEmail,
        }
      : undefined,
    metadata,
  }

  if (!input.category) delete body.category
  if (!input.subCategory) {
    delete body.sub_category
  }
  if (!input.urgency) {
    delete body.urgency
  }
  if (!input.attachmentDataUrl) delete body.photos
  if (!input.reporterEmail) delete body.citizen
  if (!input.classification) {
    delete body.metadata?.classification
  }

  const response = await apiFetch<BackendReport>("/api/requests/", {
    method: "POST",
    body: JSON.stringify(body),
  })

  return mapReport(response, {
    title: input.title,
    summary: input.summary,
    details: input.details,
    category: input.category,
    location: input.location,
    createdAt: new Date().toISOString(),
    attachments: input.attachmentDataUrl ? [input.attachmentDataUrl] : undefined,
  })
}

export async function getReportById(id: string): Promise<Report | null> {
  const response = await apiFetch<BackendReport>(`/api/requests/${id}/`)
  if (!response?.id) return null
  return mapReport(response)
}

export async function classifyReport(input: {
  description: string
  latitude?: number
  longitude?: number
  address?: string
}): Promise<ClassificationResult> {
  try {
    const result = await apiFetch<{
      category?: string
      sub_category?: string
      urgency?: string
      description?: string
      title?: string
      department?: string
      dynamic_fields?: Record<string, unknown>
      extracted_data?: Record<string, unknown>
    }>("/api/prioritization/classify/", {
      method: "POST",
      body: JSON.stringify({
        description: input.description,
        location: input.latitude
          ? { lat: input.latitude, lng: input.longitude, address: input.address }
          : undefined,
      }),
    })

    if (process.env.NODE_ENV !== "production") {
      console.debug("[report-service] classifyReport success", result)
    }

    const extracted = result.extracted_data ?? {}
    const dynamicFields: Record<string, string> = {}

    const registerField = (key: string, value: unknown) => {
      if (value === null || value === undefined) return
      if (typeof value === "object") return
      dynamicFields[key] = String(value)
    }

    const hintedDynamic = (result.dynamic_fields ?? extracted) as Record<string, unknown>
    Object.entries(hintedDynamic).forEach(([key, value]) => {
      if (["description", "title", "category", "sub_category", "urgency", "department"].includes(key)) return
      registerField(key, value)
    })

    const description =
      typeof result.description === "string"
        ? result.description
        : typeof extracted["description"] === "string"
          ? (extracted["description"] as string)
          : undefined

    const title =
      typeof result.title === "string"
        ? result.title
        : typeof extracted["title"] === "string"
          ? (extracted["title"] as string)
          : undefined

    const department =
      typeof result.department === "string"
        ? result.department
        : typeof extracted["department"] === "string"
          ? (extracted["department"] as string)
          : undefined

    return {
      category: result.category,
      subCategory: result.sub_category,
      urgency: result.urgency,
      description,
      title,
      department,
      dynamicFields: Object.keys(dynamicFields).length ? dynamicFields : undefined,
      extractedData: extracted,
    }
  } catch (error) {
    console.warn("Classification unavailable, using fallback guidance.", error)
    const warning =
      error instanceof Error ? error.message : "Classification service unavailable."
    return { warning }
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
