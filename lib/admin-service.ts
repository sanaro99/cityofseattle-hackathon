import { apiFetch } from "./api-client"

type IdLike = number | string

const authHeaders = (token?: string) =>
  token ? { Authorization: `Bearer ${token}` } : undefined

export type DepartmentRecord = {
  id: number
  name: string
  parent: number | null
  manager: { id: number; name: string } | number | null
  service_categories: string[]
  avg_resolution_time_targets: Record<string, number>
}

export type DepartmentPayload = {
  name?: string
  parent?: number | null
  manager?: number | null
  service_categories?: string[]
  avg_resolution_time_targets?: Record<string, number>
}

export async function listDepartments(token?: string) {
  return apiFetch<DepartmentRecord[]>("api/departments/", {
    headers: authHeaders(token),
  })
}

export async function createDepartment(data: DepartmentPayload, token?: string) {
  return apiFetch<DepartmentRecord>("api/departments/", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

export async function updateDepartment(id: IdLike, data: DepartmentPayload, token?: string) {
  return apiFetch<DepartmentRecord>(`api/departments/${id}/`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

export type EmployeeRecord = {
  id: number
  name: string
  email: string
  phone: string
  department: DepartmentRecord | number | null
  role: string
  geographic_area: string | null
  service_categories: string[]
  active: boolean
  performance_metrics: Record<string, unknown>
}

export type EmployeePayload = {
  name?: string
  email?: string
  phone?: string
  department?: number | null
  role?: string
  geographic_area?: string | null
  service_categories?: string[]
  active?: boolean
}

export async function listEmployees(token?: string) {
  return apiFetch<EmployeeRecord[]>("api/employees/", {
    headers: authHeaders(token),
  })
}

export async function createEmployee(data: EmployeePayload, token?: string) {
  return apiFetch<EmployeeRecord>("api/employees/", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

export async function updateEmployee(id: IdLike, data: EmployeePayload, token?: string) {
  return apiFetch<EmployeeRecord>(`api/employees/${id}/`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

export type GeographicAreaRecord = {
  id: number
  name: string
  area_geojson: Record<string, unknown>
  demographic_overlays: Record<string, unknown>
}

export type GeographicAreaPayload = {
  name?: string
  area_geojson?: Record<string, unknown>
  demographic_overlays?: Record<string, unknown>
}

export async function listGeographicAreas(token?: string) {
  return apiFetch<GeographicAreaRecord[]>("api/areas/", {
    headers: authHeaders(token),
  })
}

export async function createGeographicArea(data: GeographicAreaPayload, token?: string) {
  return apiFetch<GeographicAreaRecord>("api/areas/", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

export async function updateGeographicArea(id: IdLike, data: GeographicAreaPayload, token?: string) {
  return apiFetch<GeographicAreaRecord>(`api/areas/${id}/`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

export type WorkOrderRecord = {
  id: string
  request: string
  created_at: string
  updated_at: string
  description: string
  assigned_employee: EmployeeRecord | number | null
  status: string
  estimated_start: string | null
  estimated_end: string | null
  actual_start: string | null
  actual_end: string | null
  notes: string
  attachments?: Array<{ id: number; file: string }>
}

export type WorkOrderPayload = {
  status?: string
  notes?: string
  assigned_employee?: number | null
  estimated_start?: string | null
  estimated_end?: string | null
}

export async function listWorkOrders(token?: string) {
  return apiFetch<WorkOrderRecord[]>("api/workorders/", {
    headers: authHeaders(token),
  })
}

export async function updateWorkOrder(id: IdLike, data: WorkOrderPayload, token?: string) {
  return apiFetch<WorkOrderRecord>(`api/workorders/${id}/`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })
}

export type NotificationRecord = {
  id: number
  request: string | null
  type: string
  recipients: string[]
  channels: string[]
  payload: Record<string, unknown>
  sent_at: string | null
}

export async function listNotifications(token?: string) {
  return apiFetch<NotificationRecord[]>("api/notifications/", {
    headers: authHeaders(token),
  })
}

export type HistoryRecord = {
  id: number
  change_type: string
  changed_at: string
  actor: { id: number; email: string } | number | null
  from_value: Record<string, unknown> | null
  to_value: Record<string, unknown> | null
  details: Record<string, unknown>
}

export async function listRequestHistory(token?: string) {
  return apiFetch<HistoryRecord[]>("api/request-history/", {
    headers: authHeaders(token),
  })
}
