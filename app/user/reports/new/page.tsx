"use client"

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Navbar } from "@/components/navbar"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  ReportLocationPicker,
  type ReportLocation,
} from "@/components/report-location-picker"
import { reportCategories, type Report, type ReportCategory } from "@/lib/mock-data"
import {
  classifyReport,
  createReport,
  type ClassificationResult,
} from "@/lib/report-service"
import { useToast } from "@/components/ui/use-toast"

const DEFAULT_LOCATION: ReportLocation = { latitude: 47.6062, longitude: -122.3321 }

type DescribeResponse = {
  title?: string
  description?: string
  category?: string
  sub_category?: string | null
  urgency?: string
  department?: string
  dynamic_fields?: Record<string, unknown>
}

const dataUrlToFile = (dataUrl: string, filename: string) => {
  const [meta, content] = dataUrl.split(",")
  const mimeMatch = meta?.match(/data:(.*?);/)
  const mime = mimeMatch ? mimeMatch[1] : "image/png"
  const binary = atob(content ?? "")
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new File([bytes], filename, { type: mime })
}

const ReportWizardFallback = () => (
  <div className="flex min-h-screen items-center justify-center bg-gray-50 text-muted-foreground">
    Loading report builder…
  </div>
)

function ReportWizard() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  const [location, setLocation] = useState<ReportLocation>(DEFAULT_LOCATION)
  const [locationLabel, setLocationLabel] = useState("Seattle, WA")
  const [isLoadingLocation, setIsLoadingLocation] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)

  const [isGenerating, setIsGenerating] = useState(false)
  const [summaryDraft, setSummaryDraft] = useState("")
  const [detailsDraft, setDetailsDraft] = useState("")
  const [category, setCategory] = useState<ReportCategory>("General")
  const [subCategory, setSubCategory] = useState("")
  const [urgency, setUrgency] = useState("medium")
  const [classification, setClassification] = useState<ClassificationResult | null>(null)
  const [contactEmail, setContactEmail] = useState("")

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [reporterEmail, setReporterEmail] = useState<string | null>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const [dynamicFields, setDynamicFields] = useState<Record<string, string>>({})
  const [notes, setNotes] = useState("")
  const [departmentRecommendation, setDepartmentRecommendation] = useState("")
  const [title, setTitle] = useState("")
  const prefillAppliedRef = useRef(false)
  const autoAdvanceImageRef = useRef(false)
  const autoAdvanceTriggeredRef = useRef(false)

  const lookupLocationLabel = useCallback(async (coords: ReportLocation) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.latitude}&lon=${coords.longitude}`,
      )
      const data = await response.json()
      if (data?.display_name) {
        setLocationLabel(data.display_name)
      } else {
        setLocationLabel("Pinned location")
      }
    } catch (error) {
      console.error(error)
      setLocationLabel("Pinned location")
    }
  }, [])

  useEffect(() => {
    setIsLoadingLocation(true)
    if (!navigator.geolocation) {
      setIsLoadingLocation(false)
      lookupLocationLabel(DEFAULT_LOCATION)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }
        setLocation(coords)
        lookupLocationLabel(coords)
        setIsLoadingLocation(false)
      },
      () => {
        setLocation(DEFAULT_LOCATION)
        lookupLocationLabel(DEFAULT_LOCATION)
        setIsLoadingLocation(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }, [lookupLocationLabel])

  useEffect(() => {
    if (typeof window === "undefined") return
    const storedUser = window.localStorage.getItem("user")
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser)
        setReporterEmail(parsed.email ?? null)
        setContactEmail(parsed.email ?? "")
      } catch {
        setReporterEmail(null)
      }
    }
    setAuthChecked(true)
  }, [])

  useEffect(() => {
    if (prefillAppliedRef.current) return
    if (typeof window === "undefined") return

    const mode = searchParams.get("mode")
    const storedDescription =
      searchParams.get("prefillDescription") ??
      window.sessionStorage.getItem("prefillReportDescription") ??
      ""
    const storedContact =
      searchParams.get("contact") ??
      window.sessionStorage.getItem("prefillReportContact") ??
      ""
    const storedImage =
      mode === "image"
        ? window.sessionStorage.getItem("prefillReportImage")
        : null
    const storedImageName =
      window.sessionStorage.getItem("prefillReportImageName") ??
      "report-photo.png"
    const autoAdvanceFlag = window.sessionStorage.getItem("prefillAutoAdvance")

    if (storedImage) {
      setImagePreview(storedImage)
      setImageFile(dataUrlToFile(storedImage, storedImageName))
      setStep(1)
      window.sessionStorage.removeItem("prefillReportImage")
      window.sessionStorage.removeItem("prefillReportImageName")
      if (autoAdvanceFlag === "image") {
        autoAdvanceImageRef.current = true
        window.sessionStorage.removeItem("prefillAutoAdvance")
      }
    } else if (autoAdvanceFlag) {
      window.sessionStorage.removeItem("prefillAutoAdvance")
    }

    if (storedDescription) {
      setSummaryDraft((prev) => prev || storedDescription)
      setDetailsDraft((prev) => prev || storedDescription)
      if (mode !== "image") {
        setStep(2)
      }
      window.sessionStorage.removeItem("prefillReportDescription")
    }

    if (storedContact && !notes) {
      setNotes(storedContact)
      if (!contactEmail) setContactEmail(storedContact)
      window.sessionStorage.removeItem("prefillReportContact")
    }

    if (storedImage || storedDescription || storedContact) {
      prefillAppliedRef.current = true
    }
  }, [searchParams, notes, contactEmail])

  const handleLocationChange = useCallback(
    (coords: ReportLocation) => {
      setLocation(coords)
      lookupLocationLabel(coords)
    },
    [lookupLocationLabel],
  )

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setImageFile(file)
    setClassification(null)

    const reader = new FileReader()
    reader.onload = () => setImagePreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  const deriveCategory = (signal: string): ReportCategory => {
    const lower = signal.toLowerCase()
    if (lower.includes("animal")) return "Animal Control"
    if (lower.includes("vehicle") || lower.includes("car")) return "Abandoned Vehicle"
    return "General"
  }

  const deriveTitle = useCallback((descriptionText: string, categoryHint?: string | null) => {
    if (categoryHint) return `${categoryHint} issue`
    if (!descriptionText) return "Citizen service request"
    return descriptionText.length > 60 ? `${descriptionText.slice(0, 57)}…` : descriptionText
  }, [])

  const advanceToReview = useCallback(async () => {
    if (!imagePreview || !imageFile) return
    setIsGenerating(true)
    setLocationError(null)

    try {
      const describePayload = {
        imageName: imageFile?.name,
        imagePreview,
        latitude: location.latitude,
        longitude: location.longitude,
        locationLabel,
      }

      if (process.env.NODE_ENV !== "production") {
        console.debug("[ReportWizard] describe request payload", {
          imageName: describePayload.imageName,
          latitude: describePayload.latitude,
          longitude: describePayload.longitude,
          locationLabel: describePayload.locationLabel,
          previewLength: describePayload.imagePreview?.length ?? 0,
        })
      }

      const describeResponse = await fetch("/api/report/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(describePayload),
      })

      if (!describeResponse.ok) {
        throw new Error(`Describe endpoint failed (${describeResponse.status})`)
      }

      const describeResult = (await describeResponse.json()) as DescribeResponse

      if (process.env.NODE_ENV !== "production") {
        console.debug("[ReportWizard] describe response", describeResult)
      }

      const fallbackSummary = `Potential issue reported near ${locationLabel}.`
      const baseSummary = describeResult.description?.trim() || fallbackSummary
      const baseCategory = (describeResult.category as ReportCategory | undefined) ?? deriveCategory(baseSummary)
      const baseSubCategory = describeResult.sub_category ?? ""
      const baseUrgency = describeResult.urgency ?? "medium"
      const baseDepartment = describeResult.department ?? ""
      const baseTitle = describeResult.title?.trim() || deriveTitle(baseSummary, describeResult.category ?? baseCategory)

      const describeDynamicFields =
        describeResult.dynamic_fields && typeof describeResult.dynamic_fields === "object"
          ? Object.fromEntries(
              Object.entries(describeResult.dynamic_fields).map(([key, value]) => [key, String(value ?? "")]),
            )
          : {}

      const backendClassification = await classifyReport({
        description: baseSummary,
        latitude: location.latitude,
        longitude: location.longitude,
        address: locationLabel,
      })

      if (process.env.NODE_ENV !== "production") {
        console.debug("[ReportWizard] backend classification response", backendClassification)
      }

      const mergedDynamicFields = {
        ...(backendClassification.dynamicFields ?? {}),
        ...describeDynamicFields,
      }

      if (process.env.NODE_ENV !== "production") {
        console.debug("[ReportWizard] merged dynamic fields", mergedDynamicFields)
      }

      const finalCategory =
        (backendClassification.category as ReportCategory | undefined) ?? baseCategory ?? deriveCategory(baseSummary)
      const finalSubCategory = backendClassification.subCategory ?? baseSubCategory
      const finalUrgency = backendClassification.urgency ?? baseUrgency
      const finalDepartment = backendClassification.department ?? baseDepartment
      const finalTitle = backendClassification.title?.trim() || baseTitle
      const finalSummary = backendClassification.description?.trim() || baseSummary

      const finalClassification: ClassificationResult = {
        ...backendClassification,
        category: finalCategory,
        subCategory: finalSubCategory,
        urgency: finalUrgency,
        description: finalSummary,
        title: finalTitle,
        department: finalDepartment,
        dynamicFields: Object.keys(mergedDynamicFields).length ? mergedDynamicFields : undefined,
      }

      setClassification(finalClassification)
      setCategory(finalCategory)
      setSubCategory(finalSubCategory)
      setUrgency(finalUrgency)
      setTitle(finalTitle)
      setSummaryDraft(finalSummary)
      setDepartmentRecommendation(finalDepartment)
      setDynamicFields(mergedDynamicFields)
      setNotes("")

      if (finalClassification.warning) {
        toast({
          title: "Using basic suggestions",
          description: finalClassification.warning,
        })
      }

      setStep(2)
    } catch (error) {
      console.error(error)
      const fallbackSummary = `Potential issue reported near ${locationLabel}.`
      setLocationError("Could not generate description. Please retry.")
      const fallbackCategory = deriveCategory(fallbackSummary)
      setCategory(fallbackCategory)
      setSubCategory("")
      setUrgency("medium")
      setTitle(deriveTitle(fallbackSummary, fallbackCategory))
      setSummaryDraft(fallbackSummary)
      setDepartmentRecommendation("")
      setDynamicFields({})
      setNotes("")
      toast({
        title: "Classification failed",
        description:
          error instanceof Error ? error.message : "Image review is currently unavailable.",
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
    }
  }, [
    imagePreview,
    imageFile,
    location.latitude,
    location.longitude,
    locationLabel,
    deriveCategory,
    deriveTitle,
    toast,
  ])

  useEffect(() => {
    if (!autoAdvanceImageRef.current || autoAdvanceTriggeredRef.current) return
    if (!imagePreview || !imageFile || step !== 1) return
    autoAdvanceTriggeredRef.current = true
    void advanceToReview()
  }, [advanceToReview, imageFile, imagePreview, step])

  const goToForm = () => {
    if (!summaryDraft.trim()) {
      setLocationError("Summary is required before proceeding.")
      return
    }
    setLocationError(null)
    setStep(3)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!summaryDraft.trim()) return

    setSubmitError(null)
    setIsSubmitting(true)

    try {
      const fallbackEmail = `guest+${Date.now()}@sefia.city`
      const effectiveEmail =
        contactEmail.trim() || (reporterEmail ?? "").trim() || fallbackEmail

      const created = await createReport({
        reporterEmail: effectiveEmail,
        title: title.trim() || "Public safety report",
        summary: summaryDraft.trim(),
        details: detailsDraft.trim(),
        category,
        subCategory: subCategory.trim() || null,
        urgency,
        classification,
        status: "submitted",
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          label: locationLabel,
        },
        locationLabel,
        latitude: location.latitude,
        longitude: location.longitude,
        attachmentDataUrl: imagePreview,
        attachmentFileName: imageFile?.name ?? null,
      })

      const tracking = created.requestNumber ?? created.id
      toast({
        title: "Report submitted",
        description: `Tracking number: ${tracking}`,
      })
      router.push(`/user/reports/${created.id}?new=1`)
    } catch (error) {
      console.error(error)
      const friendly =
        error instanceof Error
          ? error.message
          : "We couldn’t submit your report right now. Please try again soon."
      setSubmitError(friendly)
      toast({
        title: "Submission failed",
        description: friendly,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const stepLabel = useMemo(() => {
    if (step === 1) return "Upload & locate"
    if (step === 2) return "Review AI summary"
    return "Confirm & submit"
  }, [step])

  if (!authChecked) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex flex-col gap-2">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
            Report an Issue
          </p>
          <h1 className="text-3xl font-bold text-foreground">
            Create a new report
          </h1>
          <p className="text-muted-foreground">
            Step {step} · {stepLabel}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Step {step}</CardTitle>
            <CardDescription>
              {step === 1 &&
                "Upload evidence and confirm the pinpointed location."}
              {step === 2 &&
                "Review and edit the AI-generated description before proceeding."}
              {step === 3 && "Verify the report details and submit to the city."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-8">
            {step === 1 && (
              <>
                <section className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="report-image">Upload photo</Label>
                    <Input
                      id="report-image"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                    />
                    {imagePreview && (
                      <img
                        src={imagePreview}
                        alt="Report preview"
                        className="mt-3 h-48 w-full rounded-lg object-cover"
                      />
                    )}
                  </div>

                  <div className="space-y-3">
                    <Label>Location</Label>
                    <p className="text-sm text-muted-foreground">
                      {isLoadingLocation ? "Fetching your location…" : locationLabel}
                    </p>
                    <ReportLocationPicker
                      value={location}
                      onChange={handleLocationChange}
                    />
                    <p className="text-xs text-muted-foreground">
                      Click the map or drag the marker to adjust the location if
                      needed.
                    </p>
                  </div>
                </section>

                <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                  {locationError && (
                    <p className="text-sm text-destructive">{locationError}</p>
                  )}
                  <Button
                    onClick={advanceToReview}
                    disabled={!imagePreview || isGenerating}
                    className="sm:w-auto w-full"
                  >
                    {isGenerating ? "Analyzing…" : "Next: AI summary"}
                  </Button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                {classification && (
                  <div className="rounded-md border border-dashed bg-muted/40 p-4 text-sm">
                    <p>
                      <span className="font-medium">Suggested category:</span>{" "}
                      {classification.category ?? "General"}
                      {classification.subCategory
                        ? ` › ${classification.subCategory}`
                        : ""}
                    </p>
                    {classification.urgency && (
                      <p className="mt-1">
                        <span className="font-medium">Urgency:</span>{" "}
                        {classification.urgency.replace(
                          /\b\w/g,
                          (char) => char.toUpperCase(),
                        )}
                      </p>
                    )}
                  </div>
                )}

                <section className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="summary">AI summary</Label>
                    <textarea
                      id="summary"
                      value={summaryDraft}
                      onChange={(event) => setSummaryDraft(event.target.value)}
                      className="min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                    />
                  </div>
                </section>

                <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
                  <Button
                    variant="outline"
                    onClick={() => setStep(1)}
                    className="sm:w-auto w-full"
                  >
                    Back
                  </Button>
                  <div className="flex flex-col gap-2 sm:items-end">
                    {locationError && (
                      <p className="text-sm text-destructive">{locationError}</p>
                    )}
                    <Button onClick={goToForm} className="sm:w-auto w-full">
                      Next: Final form
                    </Button>
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <form className="space-y-6" onSubmit={handleSubmit}>
                {submitError && <p className="text-sm text-destructive">{submitError}</p>}
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Brief report title"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <select
                    id="category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value as ReportCategory)}
                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                  >
                    {reportCategories.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sub-category">Sub-category (optional)</Label>
                  <Input
                    id="sub-category"
                    value={subCategory}
                    onChange={(event) => setSubCategory(event.target.value)}
                    placeholder="Add a more specific category if known"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="urgency">Urgency</Label>
                  <select
                    id="urgency"
                    value={urgency}
                    onChange={(event) => setUrgency(event.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                  >
                    {["low", "medium", "high", "critical"].map((level) => (
                      <option key={level} value={level}>
                        {level.replace(/\b\w/g, (char) => char.toUpperCase())}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="summary-final">Summary</Label>
                  <textarea
                    id="summary-final"
                    value={summaryDraft}
                    onChange={(event) => setSummaryDraft(event.target.value)}
                    className="min-h-[96px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="details-final">Details for the city</Label>
                  <textarea
                    id="details-final"
                    value={detailsDraft}
                    onChange={(event) => setDetailsDraft(event.target.value)}
                    className="min-h-[140px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                  />
                </div>

                <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground">Location</p>
                  <p>{locationLabel}</p>
                  <p className="mt-2">
                    Coordinates: {location.latitude.toFixed(4)},{" "}
                    {location.longitude.toFixed(4)}
                  </p>
                  {urgency && (
                    <p className="mt-2">
                      Urgency: {urgency.replace(/\b\w/g, (char) => char.toUpperCase())}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(2)}
                    className="sm:w-auto w-full"
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="sm:w-auto w-full"
                  >
                    {isSubmitting ? "Submitting…" : "Submit report"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default function NewReportPage() {
  return (
    <Suspense fallback={<ReportWizardFallback />}>
      <ReportWizard />
    </Suspense>
  )
}
