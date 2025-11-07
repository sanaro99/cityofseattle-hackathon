import { NextResponse } from "next/server"
import { GoogleGenerativeAI } from "@google/generative-ai"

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

const SYSTEM_PROMPT =
  "You are the Seattle City Customer Service dispatch assistant. " +
  "Using BOTH the provided location context and photo, determine the most likely public service issue, " +
  "the responsible city department, and any category-specific fields crews require (e.g., license plates, animal species). " +
  "THINK CAREFULLY and return a COMPLETE RESPONSE that matches this exact JSON schema with lowercase keys:\n" +
  '{\n' +
  '  "title": string,\n' +
  '  "description": string,\n' +
  '  "category": string,\n' +
  '  "sub_category": string | null,\n' +
  '  "urgency": "low" | "medium" | "high" | "critical",\n' +
  '  "department": string,\n' +
  '  "dynamic_fields": { [key: string]: string }\n' +
  "}\n" +
  "Rules:\n" +
  "1. Return ONLY raw JSON. Do NOT include markdown, code fences, explanations, or extra text.\n" +
  "2. Title must follow the pattern \"<category> near <location>\" using the provided location label (capitalize properly).\n" +
  "3. Description must be 2-3 sentences that mention the location, provide objective observations from the photo, and include any subjective triage details or urgency cues.\n" +
  '4. If unsure about a field, use an empty string "" (or null for sub_category). dynamic_fields must be an object (use {} if nothing applies).\n' +
  "5. When the category is not \"General\", include at least one meaningful dynamic_fields entry (e.g., license_plate, animal_species).\n"

export async function POST(request: Request) {
  const body = (await request.json()) as DescribePayload
  const label = body.locationLabel ?? "the reported location"
  const locationShort = label.split(",")[0]?.trim() || label
  const descriptor = body.imageName?.toLowerCase() ?? ""
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  const shouldLog = process.env.NODE_ENV !== "production"

  if (!apiKey || !body.imagePreview) {
    const category = FALLBACK_CATEGORY(descriptor)
    if (shouldLog) {
      console.debug("[report/describe] using fallback response", {
        locationLabel: label,
        imageProvided: Boolean(body.imagePreview),
        category,
      })
    }
    return NextResponse.json({
      title: category === "General" ? `General issue near ${locationShort}` : `${category} issue near ${locationShort}`,
      description: `Potential ${category.toLowerCase()} concern reported near ${locationShort}. Additional inspection recommended at ${label}.`,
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

  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" })

  if (shouldLog) {
    console.debug("[report/describe] Gemini request metadata", {
      imageName: body.imageName,
      mimeType,
      previewLength: base64Data?.length ?? 0,
      latitude: body.latitude,
      longitude: body.longitude,
      locationLabel: body.locationLabel,
    })
  }

  try {
    const result = await model.generateContent({
      systemInstruction: {
        role: "system",
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Citizen submitted a photo near ${label} (lat ${body.latitude.toFixed(
                4,
              )}, lon ${body.longitude.toFixed(
                4,
              )}). Identify the issue, category, urgency, department, and key dynamic fields crew members need. Craft the title as "<category> near ${locationShort}" and ensure the description references this location with objective and subjective details.`,
            },
            { inlineData: { data: base64Data, mimeType } },
          ],
        },
      ],
    })

    const candidateText = result.response.text()

    if (!candidateText) {
      throw new Error("Gemini response missing content")
    }

    const sanitized = candidateText
      .replace(/```json\s*/gi, "")
      .replace(/```/g, "")
      .trim()

    if (shouldLog) {
      console.debug("[report/describe] Gemini response snippet", sanitized.slice(0, 400))
      if (sanitized !== candidateText) {
        console.debug("[report/describe] Removed formatting artifacts from Gemini output")
      }
    }

    if (!sanitized.startsWith("{")) {
      throw new Error("Gemini response was not valid JSON (missing object start)")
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
      parsed = JSON.parse(sanitized)
    } catch {
      throw new Error("Gemini response was not valid JSON")
    }

    const category = parsed.category ?? FALLBACK_CATEGORY(descriptor)
    const normalizedTitle =
      parsed.title && parsed.title.toLowerCase().includes(locationShort.toLowerCase())
        ? parsed.title
        : `${category} near ${locationShort}`
    const normalizedDescription =
      parsed.description && parsed.description.toLowerCase().includes(locationShort.toLowerCase())
        ? parsed.description
        : `${parsed.description ? `${parsed.description.trim()} ` : ""}Observed near ${locationShort} at ${label}.`
    const dynamicFieldsRaw =
      parsed.dynamic_fields && typeof parsed.dynamic_fields === "object"
        ? Object.fromEntries(
            Object.entries(parsed.dynamic_fields).map(([key, value]) => [key, String(value ?? "")]),
          )
        : {}
    const dynamicFields =
      Object.keys(dynamicFieldsRaw).length > 0 ? dynamicFieldsRaw : fallbackDynamicFields(category)

    if (shouldLog) {
      console.debug("[report/describe] parsed classification", {
        category,
        dynamicFieldKeys: Object.keys(dynamicFields),
      })
    }

    return NextResponse.json({
      title: normalizedTitle,
      description: normalizedDescription,
      category,
      sub_category: parsed.sub_category ?? null,
      urgency: parsed.urgency ?? "medium",
      department: parsed.department ?? FALLBACK_DEPARTMENT[category] ?? FALLBACK_DEPARTMENT.General,
      dynamic_fields: dynamicFields,
    })
  } catch (error) {
    console.error("Gemini classification error:", error)
    const category = FALLBACK_CATEGORY(descriptor)
    if (shouldLog) {
      console.debug("[report/describe] falling back after Gemini error", {
        locationLabel: label,
        inferredCategory: category,
      })
    }
    return NextResponse.json({
      title: category === "General" ? `General issue near ${locationShort}` : `${category} issue near ${locationShort}`,
      description: `Potential ${category.toLowerCase()} concern reported near ${locationShort}. Additional inspection recommended at ${label}.`,
      category,
      sub_category: null,
      urgency: "medium",
      department: FALLBACK_DEPARTMENT[category] ?? FALLBACK_DEPARTMENT.General,
      dynamic_fields: fallbackDynamicFields(category),
    })
  }
}
