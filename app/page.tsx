"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ChangeEvent,
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  GradientBackground,
  MagicButton,
  MagicInput,
  MagicTextarea,
  SparklesText,
  SpotlightCard,
} from "@/components/magicui"

type SubmissionTab = "image" | "description" | "call" | "visit"

const TAB_CONFIG: Array<{
  id: SubmissionTab
  label: string
  badge: string
}> = [
  { id: "image", label: "Click Image", badge: "Least effort" },
  { id: "description", label: "Describe your issue", badge: "Less effort" },
  { id: "call", label: "Call us", badge: "Medium effort" },
  { id: "visit", label: "Visit us", badge: "Most effort" },
]

export default function LandingPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<SubmissionTab>("image")
  const [photoName, setPhotoName] = useState<string | null>(null)
  const [photoData, setPhotoData] = useState<string | null>(null)
  const [imageFlowPending, setImageFlowPending] = useState(false)
  const [contactInfo, setContactInfo] = useState("")
  const [description, setDescription] = useState("")
  const filePickerRef = useRef<HTMLInputElement>(null)

  const callAndVisitCards = useMemo(
    () => [
      <SpotlightCard
        key="call"
        title="Call us at (206) 555-0100"
        effort="Medium effort"
        description="Prefer a human? SeFIA specialists are available Monday–Friday, 7am – 6pm PST."
        action={
          <a
            href="tel:12065550100"
            className="inline-flex items-center text-sm font-semibold text-white transition hover:text-cyan-300"
          >
            Call now →
          </a>
        }
      />,
      <SpotlightCard
        key="visit"
        title="Visit us at 700 5th Ave, Seattle"
        effort="Most effort"
        description="Stop by the Seattle Municipal Tower public counter. We’ll walk you through filing in person."
        action={
          <a
            href="https://maps.google.com/?q=700+5th+Ave+Seattle+WA"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center text-sm font-semibold text-white transition hover:text-cyan-300"
          >
            Get directions →
          </a>
        }
      />,
    ],
    [],
  )

  const handlePhotoPick = () => filePickerRef.current?.click()

  const beginImageFlow = useCallback((dataUrl: string, filename: string) => {
    try {
      window.sessionStorage.setItem("prefillReportImage", dataUrl)
      window.sessionStorage.setItem("prefillReportImageName", filename)
      window.sessionStorage.setItem("prefillReportDescription", "")
      window.sessionStorage.setItem("prefillAutoAdvance", "image")
    } catch (_) {
      /* no-op */
    }
    setImageFlowPending(false)
    router.push("/user/reports/new?mode=image")
  }, [router])

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) {
      setPhotoName(null)
      setPhotoData(null)
      setImageFlowPending(false)
      try {
        window.sessionStorage.removeItem("prefillReportImage")
        window.sessionStorage.removeItem("prefillReportImageName")
        window.sessionStorage.removeItem("prefillAutoAdvance")
      } catch (_) {
        /* no-op */
      }
      return
    }
    setPhotoName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : null
      setPhotoData(result)
    }
    reader.readAsDataURL(file)
    event.target.value = ""
  }

  const handleStartFromImage = () => {
    setImageFlowPending(true)
    if (!photoData) {
      handlePhotoPick()
      return
    }
    beginImageFlow(photoData, photoName ?? "report-photo.png")
  }

  const handleDescriptionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!description.trim()) return

    try {
      window.sessionStorage.setItem(
        "prefillReportDescription",
        description.trim(),
      )
      if (contactInfo.trim()) {
        window.sessionStorage.setItem(
          "prefillReportContact",
          contactInfo.trim(),
        )
      }
    } catch (_) {
      /* no-op */
    }

    const params = new URLSearchParams({ mode: "description" })
    params.set("prefillDescription", description.trim())
    if (contactInfo.trim()) params.set("contact", contactInfo.trim())
    router.push(`/user/reports/new?${params.toString()}`)
  }

  useEffect(() => {
    if (!imageFlowPending || !photoData) return
    beginImageFlow(photoData, photoName ?? "report-photo.png")
  }, [beginImageFlow, imageFlowPending, photoData, photoName])

  const renderActiveTab = () => {
    switch (activeTab) {
      case "image":
        return (
          <SpotlightCard
            title="Click Image"
            effort="Least effort"
            description="Let SeFIA read the scene from a photo and prefill your report instantly."
          >
            <div className="space-y-3 pt-2">
              <MagicButton type="button" onClick={handlePhotoPick}>
                Upload a photo
              </MagicButton>
              {photoName && (
                <p className="text-xs text-white/70">
                  Selected photo:{" "}
                  <span className="font-semibold text-white">
                    {photoName}
                  </span>
                </p>
              )}
              <MagicButton
                type="button"
                onClick={handleStartFromImage}
                disabled={imageFlowPending}
                className="bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500 text-white hover:from-cyan-400 hover:via-blue-400 hover:to-indigo-400"
              >
                {imageFlowPending ? "Preparing..." : "Start with image"}
              </MagicButton>
            </div>
          </SpotlightCard>
        )
      case "description":
        return (
          <SpotlightCard
            title="Describe your issue"
            effort="Less effort"
            description="Skip the photo and tell us what’s happening—your words will prefill the report."
          >
            <form onSubmit={handleDescriptionSubmit} className="space-y-3 pt-2">
              <MagicInput
                id="quick-contact"
                name="contact"
                placeholder="How can we reach you? (optional email or phone)"
                value={contactInfo}
                onChange={(event) => setContactInfo(event.target.value)}
              />
              <MagicTextarea
                id="quick-description"
                name="description"
                placeholder="Give us a sentence or two about the issue…"
                rows={5}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                required
              />
              <MagicButton
                type="submit"
                className="bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 text-slate-900 hover:from-emerald-300 hover:via-teal-300 hover:to-cyan-300"
              >
                Prefill from description
              </MagicButton>
            </form>
          </SpotlightCard>
        )
      case "call":
        return callAndVisitCards[0]
      case "visit":
        return callAndVisitCards[1]
      default:
        return null
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white">
      <GradientBackground />
      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-10 sm:px-10">
        <header className="flex items-center justify-between gap-4">
          <SparklesText className="text-xs font-semibold uppercase tracking-[0.5rem] text-white/70">
            Seattle Customer Service Innovation
          </SparklesText>
          <nav className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-white transition hover:border-white/40 hover:bg-white/10"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
            >
              Sign up
            </Link>
          </nav>
        </header>

        <section className="mt-14 flex flex-col gap-12 lg:mt-20">
          <div className="space-y-6">
            <SparklesText className="text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
              SeFIA&nbsp;– Seattle Fix It All
            </SparklesText>
            <p className="max-w-2xl text-base text-white/70 sm:text-lg">
              Submit a report your way. Whether you snap a quick image, type a few
              words, call, or swing by—SeFIA routes every issue to the right team
              and keeps you updated from start to finish.
            </p>
            <p className="text-sm font-semibold uppercase tracking-[0.4rem] text-white/50">
              choose your effort → all roads lead to help
            </p>
          </div>

          <div className="space-y-6">
            <div
              role="tablist"
              aria-label="Report submission options"
              className="flex flex-wrap gap-3"
            >
              {TAB_CONFIG.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                    activeTab === tab.id
                      ? "border-white bg-white text-slate-900"
                      : "border-white/25 text-white/80 hover:border-white/60 hover:text-white"
                  }`}
                >
                  {tab.label}
                  <span className="ml-2 text-xs uppercase tracking-widest text-white/50">
                    {tab.badge}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-white/10 p-6 shadow-[0_25px_55px_-35px_rgba(56,189,248,0.55)] backdrop-blur-xl sm:p-8">
              <input
                ref={filePickerRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoChange}
              />
              {renderActiveTab()}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
