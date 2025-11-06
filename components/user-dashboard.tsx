"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { mockRequests, type Request, type RequestStatus } from "@/lib/mock-data"
import { searchReportsByEmail, type Report } from "@/lib/report-service"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/components/ui/use-toast"
import { Clock, AlertCircle, CheckCircle2, ArrowRight } from "lucide-react"

/**
 * User Dashboard Component
 * Displays all requests raised by the logged-in user
 * Shows status, priority, and summary details for each request
 */
export function UserDashboard() {
  const router = useRouter()
  const [requests, setRequests] = useState<Request[]>([])
  const [reports, setReports] = useState<Report[]>([])
  const [reportsLoading, setReportsLoading] = useState(true)
  const [reportsError, setReportsError] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState("")

  const { toast } = useToast()

  useEffect(() => {
    // Check authentication
    const userData = localStorage.getItem("user")
    if (!userData) {
      router.push("/")
      return
    }

    const user = JSON.parse(userData)
    setUserEmail(user.email)

    // Filter requests for this user
    const userRequests = mockRequests.filter((req) => req.userId === user.email)
    setRequests(userRequests)

    const loadReports = async (emailValue: string) => {
      try {
        if (process.env.NODE_ENV !== "production") {
          console.debug("[UserDashboard] Loading reports for", emailValue)
        }
        setReportsLoading(true)
        setReportsError(null)
        const data = await searchReportsByEmail(emailValue)
        setReports(data)
      } catch (error) {
        console.error(error)
        const friendly =
          error instanceof Error
            ? error.message
            : "Unable to load reports. Please try again later."
        setReportsError(friendly)
        toast({
          title: "Could not load reports",
          description: friendly,
          variant: "destructive",
        })
        setReports([])
      } finally {
        setReportsLoading(false)
      }
    }

    loadReports(user.email)
    const handleFocus = () => loadReports(user.email)
    window.addEventListener("focus", handleFocus)

    return () => window.removeEventListener("focus", handleFocus)
  }, [router])

  // Get status badge styling
  const getStatusBadge = (status: RequestStatus) => {
    switch (status) {
      case "open":
        return (
          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
            Open
          </Badge>
        )
      case "in-progress":
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            In Progress
          </Badge>
        )
      case "completed":
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            Completed
          </Badge>
        )
    }
  }

  // Get priority badge styling
  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "urgent":
        return <Badge variant="destructive">Urgent</Badge>
      case "high":
        return (
          <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
            High
          </Badge>
        )
      case "medium":
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            Medium
          </Badge>
        )
      case "low":
        return <Badge variant="secondary">Low</Badge>
    }
  }

  // Get status icon
  const getStatusIcon = (status: RequestStatus) => {
    switch (status) {
      case "open":
        return <AlertCircle className="h-5 w-5 text-yellow-600" />
      case "in-progress":
        return <Clock className="h-5 w-5 text-blue-600" />
      case "completed":
        return <CheckCircle2 className="h-5 w-5 text-green-600" />
    }
  }

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  const formatReportDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })

  const formatStatus = (status?: string) =>
    status ? status.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()) : "Submitted"

  const formatUrgency = (value?: string) =>
    value ? value.replace(/\b\w/g, (char) => char.toUpperCase()) : undefined

  const handleCreateReport = () => router.push("/user/reports/new")

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">My Requests</h1>
            <p className="text-muted-foreground">Track and manage your submitted requests</p>
          </div>
          <Button className="sm:w-auto w-full" onClick={handleCreateReport}>
            Report an Issue
          </Button>
        </div>

        {reports.length > 0 || reportsLoading || reportsError ? (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="text-lg">Recent Reports</CardTitle>
              <CardDescription>Keep tabs on issues you’ve flagged for the city</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {reportsLoading ? (
                <p className="text-sm text-muted-foreground">Loading your recent reports…</p>
              ) : reports.length === 0 ? (
                <p className="text-sm text-muted-foreground">No reports yet. Use the button above to submit one.</p>
              ) : (
                reports.slice(0, 3).map((report) => (
                  <div
                    key={report.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-border px-4 py-3 hover:bg-muted/60"
                    onClick={() => router.push(`/user/reports/${report.id}`)}
                    role="button"
                  >
                    <div className="space-y-1">
                      <p className="font-medium text-foreground">{report.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatStatus(report.status)} · {formatReportDate(report.createdAt)}
                      </p>
                      {report.requestNumber && (
                        <p className="text-xs text-muted-foreground">Tracking #{report.requestNumber}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {formatUrgency(report.urgency) && (
                        <Badge variant="secondary">{formatUrgency(report.urgency)}</Badge>
                      )}
                      <Button size="sm" variant="outline" className="self-start sm:self-auto">
                        View status
                      </Button>
                    </div>
                  </div>
                ))
              )}
              {reportsError && <p className="text-xs text-destructive">{reportsError}</p>}
              {reports.length > 3 && !reportsLoading && (
                <Button variant="ghost" className="px-0 text-sm" onClick={() => router.push("/user/reports/new")}>
                  File another report
                </Button>
              )}
            </CardContent>
          </Card>
        ) : null}

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Open</p>
                  <p className="text-2xl font-bold">{requests.filter((r) => r.status === "open").length}</p>
                </div>
                <AlertCircle className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">In Progress</p>
                  <p className="text-2xl font-bold">{requests.filter((r) => r.status === "in-progress").length}</p>
                </div>
                <Clock className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold">{requests.filter((r) => r.status === "completed").length}</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Requests List */}
        <div className="space-y-4">
          {requests.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No requests found. Create your first request to get started.</p>
              </CardContent>
            </Card>
          ) : (
            requests.map((request) => (
              <Card
                key={request.id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => router.push(`/user/requests/${request.id}`)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      {getStatusIcon(request.status)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <CardTitle className="text-lg">{request.title}</CardTitle>
                          {getStatusBadge(request.status)}
                          {getPriorityBadge(request.priority)}
                        </div>
                        <CardDescription className="line-clamp-2">{request.description}</CardDescription>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                    <div>
                      <span className="font-medium">ID:</span> {request.id}
                    </div>
                    <div>
                      <span className="font-medium">Created:</span> {formatDate(request.createdAt)}
                    </div>
                    <div>
                      <span className="font-medium">Updated:</span> {formatDate(request.updatedAt)}
                    </div>
                    {request.assignedWorker && (
                      <div>
                        <span className="font-medium">Assigned to:</span> {request.assignedWorker}
                      </div>
                    )}
                    <div>
                      <span className="font-medium">Department:</span> {request.departmentId}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </main>
    </div>
  )
}
