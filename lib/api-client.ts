"use client"

const RAW_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000"
const NORMALISED_BASE =
  RAW_BASE_URL.trim().length > 0 && RAW_BASE_URL.endsWith("/")
    ? RAW_BASE_URL.trim()
    : `${RAW_BASE_URL.trim().replace(/\/+$/, "")}/`

const DEBUG_LOG = process.env.NODE_ENV !== "production"

export async function apiFetch<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const target =
    path.startsWith("http") || path.startsWith("https")
      ? path
      : new URL(path.startsWith("/") ? path : `/${path}`, NORMALISED_BASE).toString()
  const headers = new Headers(options.headers ?? {})
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json")
  }
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json")
  }

  if (DEBUG_LOG) {
    console.debug("[apiFetch] →", {
      method: options.method ?? "GET",
      url: target,
      hasBody: Boolean(options.body),
    })
  }

  if (process.env.NODE_ENV !== "production") {
    console.debug("[api-client] apiFetch request", {
      url: target,
      method: options.method ?? "GET",
    })
  }

  let response: Response
  try {
    response = await fetch(target, { ...options, headers })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown network error"
    throw new Error(
      `Failed to reach backend at ${target}. Ensure NEXT_PUBLIC_API_BASE_URL is correct and the API server is running. (${message})`,
    )
  }

  if (DEBUG_LOG) {
    console.debug("[apiFetch] ←", { url: target, status: response.status })
  }

  if (!response.ok && DEBUG_LOG) {
    const preview = await response.clone().text()
    console.error("[apiFetch] ← error", {
      url: target,
      status: response.status,
      preview: preview.slice(0, 400),
    })
  }

  if (!response.ok && process.env.NODE_ENV !== "production") {
    const preview = await response.clone().text()
    console.error("[api-client] apiFetch non-OK response", {
      url: target,
      status: response.status,
      preview: preview.slice(0, 400),
    })
  }

  if (!response.ok) {
    const message = await safeReadError(response)
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        message || "Authentication is required for this operation. Verify API credentials or contact an administrator.",
      )
    }
    throw new Error(message || `Request failed with status ${response.status}`)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

async function safeReadError(response: Response) {
  try {
    const data = await response.json()
    return typeof data === "string" ? data : data?.detail ?? data?.message
  } catch {
    return null
  }
}
