"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams, useParams } from "next/navigation"
import { Navbar } from "@/components/navbar"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { Report } from "@/lib/mock-data"
import { getReportById } from "@/lib/report-service"

export default function ReportStatusPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useParams<{ id: string }>()
  const id = Array.isArray(params.id) ? params.id[0] : params.id
  const [report, setReport] = useState<Report | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return

    let active = true
    ;(async () => {
      try {
        const data = await getReportById(id)
        if (!active) return
        setReport(data)
      } catch (err) {
        console.error(err)
        if (!active) return
        setError("Unable to load report.")
      } finally {
        if (active) setIsLoading(false)
      }
    })()

    return () => {
      active = false
    }
  }, [id])

  const formatStatus = (value?: string) =>
    value
      ? value.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
      : "Submitted"

  const formatUrgency = (value?: string) =>
    value ? value.replace(/\b\w/g, (char) => char.toUpperCase()) : undefined

  const statusHint = useMemo(() => {
    if (!report) return "Report not found."
    const statusValue = report.status
    if (statusValue === "submitted" || statusValue === "new" || statusValue === "open") {
      return "Thanks! City staff will review shortly."
    }
    if (statusValue === "in-progress" || statusValue === "in review") {
      return "A crew has been assigned to this report."
    }
    if (statusValue === "resolved" || statusValue === "closed") {
      return "The city marked this report as resolved."
    }
    return `Current status: ${formatStatus(statusValue)}`
  }, [report])

  const isNew = searchParams?.get("new") === "1"

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!report ? (
          <Card>
            <CardContent className="py-12 text-center space-y-4">
              {isLoading ? (
                <p className="text-muted-foreground">Loading report…</p>
              ) : (
                <>
                  <p className="text-lg font-semibold text-foreground">
                    {error ?? "We couldn’t find that report."}
                  </p>
                  <Button onClick={() => router.push("/user/dashboard")}>
                    Return to dashboard
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="flex flex-col gap-2">
                <div>
                  <span>{report.title}</span>
                  <span className="mt-1 block text-base font-normal text-muted-foreground">
                    {report.requestNumber ? `Tracking #${report.requestNumber}` : `Report #${report.id}`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 text-sm">
                  <Badge variant="outline" className="capitalize">
                    {formatStatus(report.status)}
                  </Badge>
                  {formatUrgency(report.urgency) && (
                    <Badge>{formatUrgency(report.urgency)}</Badge>
                  )}
                </div>
              </CardTitle>
              <CardDescription>{statusHint}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {isNew && (
                <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                  Report submitted successfully. Save your tracking number: {report.id}
                </div>
              )}

              <section className="space-y-2">
                <h2 className="text-lg font-semibold">Summary</h2>
                <p className="text-sm text-foreground">{report.summary}</p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-semibold">Details for crews</h2>
                <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                  {report.details}
                </p>
              </section>

              <section className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-md border p-4">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Category
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground">
                    {report.category}
                  </p>
                </div>
                <div className="rounded-md border p-4">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Filed on
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground">
                    {new Date(report.createdAt).toLocaleString("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
                <div className="rounded-md border p-4 sm:col-span-2">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Location
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground">
                    {report.location.label}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    ({report.location.latitude.toFixed(4)}, {report.location.longitude.toFixed(4)})
                  </p>
                </div>
              </section>

              {report.attachments?.[0] && (
                <section className="space-y-2">
                  <h2 className="text-lg font-semibold">Attachment</h2>
                  <img
                    src={report.attachments[0]}
                    alt="Report evidence"
                    className="max-h-64 w-full rounded-lg object-cover"
                  />
                </section>
              )}

              <section className="space-y-2">
                <h2 className="text-lg font-semibold">Status history</h2>
                {report.statusChangeHistory?.length ? (
                  <ul className="space-y-3 text-sm">
                    {report.statusChangeHistory.map((entry, index) => (
                      <li
                        key={`${entry.status}-${entry.changedAt ?? index}`}
                        className="rounded-md border border-border bg-muted/40 p-3"
                      >
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                          <span className="font-medium capitalize">
                            {formatStatus(entry.status)}
                          </span>
                          {entry.changedAt && (
                            <span className="text-xs text-muted-foreground">
                              {new Date(entry.changedAt).toLocaleString("en-US", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })}
                            </span>
                          )}
                        </div>
                        {entry.notes && (
                          <p className="mt-2 text-muted-foreground">{entry.notes}</p>
                        )}
                        {entry.updatedBy?.name && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Updated by {entry.updatedBy.name}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">No status updates yet.</p>
                )}
              </section>

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <Button variant="outline" onClick={() => router.push("/user/dashboard")}>
                  Back to dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
