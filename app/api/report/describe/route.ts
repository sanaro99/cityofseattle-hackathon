import { NextResponse } from "next/server"

type DescribePayload = {
  imageName?: string
  imagePreview?: string
  latitude: number
  longitude: number
  locationLabel?: string
}

const FALLBACK_CATEGORY = (signal: string) => {
  const lower = signal.toLowerCase()
  if (lower.includes("animal")) return "Animal Control"
  if (lower.includes("car") || lower.includes("vehicle")) return "Abandoned Vehicle"
  return "General"
}

const FALLBACK_DEPARTMENT: Record<string, string> = {
  "Animal Control": "Seattle Animal Control",
  "Abandoned Vehicle": "Transportation & Parking Enforcement",
  General: "Customer Service Bureau",
}

const FALLBACK_DYNAMIC_FIELDS: Record<string, string[]> = {
  "Animal Control": ["animal_species", "number_of_animals"],
  "Abandoned Vehicle": ["license_plate", "vehicle_make", "vehicle_color"],
}

const fallbackDynamicFields = (category: string) => {
  const template = FALLBACK_DYNAMIC_FIELDS[category] ?? []
  return Object.fromEntries(template.map((field) => [field, ""]))
}

const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-latest:generateContent"

const systemPrompt =
  "You are the Seattle City Customer Service dispatch assistant. " +
  "Using the provided location context and photo, identify the most likely public service issue, " +
  "the responsible city department, and any category-specific data field crews need (e.g. license plates, animal species). " +
  "THINK step-by-step about what the image and location imply. " +
  "Respond only with minified JSON matching this schema:\n" +
  "{\n" +
  '  "title": string,\n' +
  '  "description": string,\n' +
  '  "category": string,\n' +
  '  "sub_category": string | null,\n' +
  '  "urgency": "low" | "medium" | "high" | "critical",\n' +
  '  "department": string,\n' +
  '  "dynamic_fields": { [key: string]: string }\n' +
  "}\n" +
  "Choose dynamic_fields keys relevant to the issue (for example {\"license_plate\":\"...\"}). " +
  "Do not include markdown or any additional commentary."

export async function POST(request: Request) {
  const body = (await request.json()) as DescribePayload
  const label = body.locationLabel ?? "the reported location"
  const descriptor = body.imageName?.toLowerCase() ?? ""
  const apiKey = process.env.GEMINI_API_KEY?.trim()

  if (!apiKey || !body.imagePreview) {
    const category = FALLBACK_CATEGORY(descriptor)
    return NextResponse.json({
      title: category === "General" ? "Citizen service request" : `${category} issue`,
      description: `Potential issue detected near ${label}.`,
      category,
      sub_category: null,
      urgency: "medium",
      department: FALLBACK_DEPARTMENT[category] ?? FALLBACK_DEPARTMENT.General,
      dynamic_fields: fallbackDynamicFields(category),
    })
  }

  let mimeType = "image/png"
  let base64Data = body.imagePreview
  if (body.imagePreview.startsWith("data:")) {
    const [meta, data] = body.imagePreview.split(",", 2)
    const match = meta?.match(/data:(.*);base64/)
    if (match?.[1]) mimeType = match[1]
    base64Data = data
  }

  const userPrompt = `Citizen submitted a photo near ${label} (lat ${body.latitude.toFixed(
    4,
  )}, lon ${body.longitude.toFixed(
    4,
  )}). Describe the maintenance or safety issue and recommend field crew actions based on Seattle city services.`

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [
          {
            role: "user",
            parts: [
              { text: userPrompt },
              { inline_data: { mime_type: mimeType, data: base64Data } },
            ],
          },
        ],
      }),
    })

    if (!response.ok) {
      const text = await response.text()
      throw new Error(`Gemini request failed (${response.status}): ${text}`)
    }

    const payload = (await response.json()) as any
    const candidateText: string | undefined =
      payload?.candidates?.[0]?.content?.parts?.find((part: any) => part.text)?.text

    if (!candidateText) {
      throw new Error("Gemini response missing content")
    }

    let parsed: {
      title?: string
      description?: string
      category?: string
      sub_category?: string | null
      urgency?: string
      department?: string
      dynamic_fields?: Record<string, unknown>
    }
    try {
      parsed = JSON.parse(candidateText)
    } catch {
      throw new Error("Gemini response was not valid JSON")
    }

    const category = parsed.category ?? FALLBACK_CATEGORY(descriptor)
    const dynamicFields =
      parsed.dynamic_fields && typeof parsed.dynamic_fields === "object"
        ? Object.fromEntries(
            Object.entries(parsed.dynamic_fields).map(([key, value]) => [key, String(value ?? "")]),
          )
        : fallbackDynamicFields(category)

    return NextResponse.json({
      title:
        parsed.title ??
        (category === "General" ? "Citizen service request" : `${category} issue`),
      description: parsed.description ?? `Potential issue detected near ${label}.`,
      category,
      sub_category: parsed.sub_category ?? null,
      urgency: parsed.urgency ?? "medium",
      department: parsed.department ?? FALLBACK_DEPARTMENT[category] ?? FALLBACK_DEPARTMENT.General,
      dynamic_fields: dynamicFields,
    })
  } catch (error) {
    console.error("Gemini classification error:", error)
    const category = FALLBACK_CATEGORY(descriptor)
    return NextResponse.json({
      title: category === "General" ? "Citizen service request" : `${category} issue`,
      description: `Potential issue detected near ${label}.`,
      category,
      sub_category: null,
      urgency: "medium",
      department: FALLBACK_DEPARTMENT[category] ?? FALLBACK_DEPARTMENT.General,
      dynamic_fields: fallbackDynamicFields(category),
    })
  }
}
