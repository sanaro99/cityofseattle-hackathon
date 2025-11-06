"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { mockRequests, mockWorkers, mockKPIs, type Request, type Worker, type RequestStatus } from "@/lib/mock-data"
import { TrendingDown, TrendingUp, Minus, Users, Clock, CheckCircle2, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * Department Admin Dashboard Component
 * Shows KPIs, worker management, and departmental requests
 * Includes filtering and resource allocation views
 */
export function AdminDashboard() {
  const router = useRouter()
  const [requests, setRequests] = useState<Request[]>(mockRequests)
  const [workers, setWorkers] = useState<Worker[]>(mockWorkers)
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "all">("all")

  useEffect(() => {
    // Check authentication
    const userData = localStorage.getItem("user")
    if (!userData) {
      router.push("/")
      return
    }

    const user = JSON.parse(userData)
    if (user.role !== "admin") {
      router.push("/")
      return
    }
  }, [router])

  // Filter requests by status
  const filteredRequests = statusFilter === "all" ? requests : requests.filter((req) => req.status === statusFilter)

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

  // Get worker status badge
  const getWorkerStatusBadge = (status: string) => {
    switch (status) {
      case "available":
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            Available
          </Badge>
        )
      case "busy":
        return (
          <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
            Busy
          </Badge>
        )
      case "offline":
        return <Badge variant="secondary">Offline</Badge>
    }
  }

  // Get trend icon
  const getTrendIcon = (trend?: "up" | "down" | "neutral") => {
    switch (trend) {
      case "up":
        return <TrendingUp className="h-4 w-4 text-green-600" />
      case "down":
        return <TrendingDown className="h-4 w-4 text-red-600" />
      default:
        return <Minus className="h-4 w-4 text-gray-600" />
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Department Admin Dashboard</h1>
          <p className="text-muted-foreground">Monitor performance, manage resources, and track requests</p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {mockKPIs.map((kpi, index) => (
            <Card key={index}>
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">{kpi.label}</p>
                  <div className="flex items-end justify-between">
                    <p className="text-3xl font-bold">{kpi.value}</p>
                    {kpi.change && (
                      <div
                        className={cn(
                          "flex items-center gap-1 text-sm font-medium",
                          kpi.trend === "up" && "text-green-600",
                          kpi.trend === "down" && "text-red-600",
                          kpi.trend === "neutral" && "text-gray-600",
                        )}
                      >
                        {getTrendIcon(kpi.trend)}
                        <span>{kpi.change}</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Workers/Resources Table */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Workers & Resources</CardTitle>
                <CardDescription>Manage team assignments and availability</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Name</th>
                        <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Department</th>
                        <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Assigned</th>
                        <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {workers.map((worker) => (
                        <tr key={worker.id} className="border-b border-border last:border-0">
                          <td className="py-3 px-2">
                            <div>
                              <p className="font-medium text-sm">{worker.name}</p>
                              <p className="text-xs text-muted-foreground">{worker.email}</p>
                            </div>
                          </td>
                          <td className="py-3 px-2 text-sm">{worker.department}</td>
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">{worker.assignedRequests}</span>
                              <span className="text-xs text-muted-foreground">requests</span>
                            </div>
                          </td>
                          <td className="py-3 px-2">{getWorkerStatusBadge(worker.status)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Stats */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Team Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">Total Workers</span>
                  </div>
                  <span className="font-semibold">{workers.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span className="text-sm">Available</span>
                  </div>
                  <span className="font-semibold">{workers.filter((w) => w.status === "available").length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-orange-600" />
                    <span className="text-sm">Busy</span>
                  </div>
                  <span className="font-semibold">{workers.filter((w) => w.status === "busy").length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-gray-600" />
                    <span className="text-sm">Offline</span>
                  </div>
                  <span className="font-semibold">{workers.filter((w) => w.status === "offline").length}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Request Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Total Requests</span>
                  <span className="font-semibold">{requests.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Open</span>
                  <span className="font-semibold text-yellow-600">
                    {requests.filter((r) => r.status === "open").length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">In Progress</span>
                  <span className="font-semibold text-blue-600">
                    {requests.filter((r) => r.status === "in-progress").length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Completed</span>
                  <span className="font-semibold text-green-600">
                    {requests.filter((r) => r.status === "completed").length}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Requests Table */}
        <Card className="mt-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Department Requests</CardTitle>
                <CardDescription>View and manage all requests</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={statusFilter === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter("all")}
                >
                  All
                </Button>
                <Button
                  variant={statusFilter === "open" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter("open")}
                >
                  Open
                </Button>
                <Button
                  variant={statusFilter === "in-progress" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter("in-progress")}
                >
                  In Progress
                </Button>
                <Button
                  variant={statusFilter === "completed" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter("completed")}
                >
                  Completed
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">ID</th>
                    <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Title</th>
                    <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Status</th>
                    <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Priority</th>
                    <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Assigned To</th>
                    <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Department</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((request) => (
                    <tr
                      key={request.id}
                      className="border-b border-border last:border-0 hover:bg-muted/50 cursor-pointer"
                      onClick={() => router.push(`/user/requests/${request.id}`)}
                    >
                      <td className="py-3 px-2 text-sm font-mono">{request.id}</td>
                      <td className="py-3 px-2">
                        <p className="font-medium text-sm">{request.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{request.description}</p>
                      </td>
                      <td className="py-3 px-2">{getStatusBadge(request.status)}</td>
                      <td className="py-3 px-2">
                        <Badge
                          variant={request.priority === "urgent" ? "destructive" : "outline"}
                          className={cn(
                            request.priority === "high" && "bg-orange-50 text-orange-700 border-orange-200",
                            request.priority === "medium" && "bg-blue-50 text-blue-700 border-blue-200",
                          )}
                        >
                          {request.priority}
                        </Badge>
                      </td>
                      <td className="py-3 px-2 text-sm">
                        {request.assignedWorker || <span className="text-muted-foreground">Unassigned</span>}
                      </td>
                      <td className="py-3 px-2 text-sm">{request.departmentId}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
