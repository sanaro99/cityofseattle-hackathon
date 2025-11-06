"use client"

import { supabase } from "@/lib/supabase-client"
import type { Report, ReportCategory, ReportStatus } from "@/lib/mock-data"

const TABLE = "reports"

const mapRowToReport = (row: Record<string, any>): Report => ({
  id: row.id,
  reporterEmail: row.reporter_email,
  title: row.title,
  summary: row.summary,
  details: row.details,
  category: row.category,
  status: row.status,
  createdAt: row.created_at,
  location: {
    label: row.location_label,
    latitude: row.latitude,
    longitude: row.longitude,
  },
  attachmentData: row.attachment_data ?? undefined,
})

export type CreateReportInput = {
  id: string
  reporterEmail: string
  title: string
  summary: string
  details: string
  category: ReportCategory
  status?: ReportStatus
  locationLabel: string
  latitude: number
  longitude: number
  attachmentData?: string | null
}

export async function createReport(input: CreateReportInput): Promise<Report> {
  const { data, error } = await supabase
    .from(TABLE)
    .insert({
      id: input.id,
      reporter_email: input.reporterEmail,
      title: input.title,
      summary: input.summary,
      details: input.details,
      category: input.category,
      status: input.status ?? "submitted",
      location_label: input.locationLabel,
      latitude: input.latitude,
      longitude: input.longitude,
      attachment_data: input.attachmentData ?? null,
    })
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return mapRowToReport(data)
}

export async function getReportById(id: string): Promise<Report | null> {
  const { data, error } = await supabase.from(TABLE).select("*").eq("id", id).maybeSingle()
  if (error) {
    throw new Error(error.message)
  }
  if (!data) return null
  return mapRowToReport(data)
}

export async function listReportsByUser(email: string, limit = 3): Promise<Report[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select("*")
    .eq("reporter_email", email)
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(error.message)
  }

  return (data ?? []).map(mapRowToReport)
}
