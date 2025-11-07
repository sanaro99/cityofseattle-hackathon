import { NextResponse } from "next/server"

const RAW_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").trim().replace(/\/+$/, "")
const API_ROOT = RAW_BASE.endsWith("/api") ? RAW_BASE : `${RAW_BASE}/api`
const REQUESTS_ENDPOINT = `${API_ROOT}/requests/`

export async function POST(request: Request) {
  try {
    if (!RAW_BASE) {
      console.error("[report/create] Missing NEXT_PUBLIC_API_BASE_URL")
      return NextResponse.json(
        { error: "Backend configuration is missing. Please set NEXT_PUBLIC_API_BASE_URL." },
        { status: 500 },
      )
    }

    const payload = await request.json()
    const photoCount = Array.isArray(payload?.photos) ? payload.photos.length : 0

    console.info("[report/create] Forwarding to backend", {
      url: REQUESTS_ENDPOINT,
      location: payload?.location_address ?? payload?.locationLabel ?? "unknown",
      photoCount,
      hasClassification: Boolean(payload?.classification),
    })

    const backendResponse = await fetch(REQUESTS_ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })

    const backendText = await backendResponse.text()
    let backendJson: any = null
    if (backendText) {
      try {
        backendJson = JSON.parse(backendText)
      } catch {
        backendJson = { raw: backendText }
      }
    }

    if (!backendResponse.ok) {
      console.error("[report/create] Backend returned error", {
        status: backendResponse.status,
        body: backendJson,
      })
      return NextResponse.json(
        {
          error: "Failed to submit report to backend.",
          details: backendJson,
        },
        { status: backendResponse.status },
      )
    }

    console.info("[report/create] Backend success", {
      status: backendResponse.status,
      id: backendJson?.id,
      requestNumber: backendJson?.request_number,
    })

    return NextResponse.json(backendJson ?? {}, { status: backendResponse.status })
  } catch (error) {
    console.error("[report/create] Unexpected error", error)
    return NextResponse.json({ error: "Unexpected error creating report." }, { status: 500 })
  }
}
