"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { mockRequests, type Request } from "@/lib/mock-data"
import { CheckCircle2, Clock, AlertTriangle, Eye } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * Worker Dashboard Component
 * Shows assigned work orders with priority sorting
 * Quick actions for marking tasks complete and viewing details
 */
export function WorkerDashboard() {
  const router = useRouter()
  const [assignedRequests, setAssignedRequests] = useState<Request[]>([])
  const [workerName, setWorkerName] = useState("")

  useEffect(() => {
    // Check authentication
    const userData = localStorage.getItem("user")
    if (!userData) {
      router.push("/")
      return
    }

    const user = JSON.parse(userData)
    if (user.role !== "worker") {
      router.push("/")
      return
    }

    // Mock: Get worker name from email
    const name = user.email
      .split("@")[0]
      .split(".")
      .map((n: string) => n.charAt(0).toUpperCase() + n.slice(1))
      .join(" ")
    setWorkerName(name)

    // Filter requests assigned to this worker (mock: use first worker's name)
    const workerRequests = mockRequests.filter((req) => req.assignedWorker && req.status !== "completed")

    // Sort by priority: urgent > high > medium > low
    const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 }
    const sortedRequests = workerRequests.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])

    setAssignedRequests(sortedRequests)
  }, [router])

  // Get priority badge and styling
  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "urgent":
        return (
          <Badge variant="destructive" className="gap-1">
            <AlertTriangle className="h-3 w-3" />
            Urgent
          </Badge>
        )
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

  // Get priority color for card border
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "border-l-4 border-l-red-500"
      case "high":
        return "border-l-4 border-l-orange-500"
      case "medium":
        return "border-l-4 border-l-blue-500"
      case "low":
        return "border-l-4 border-l-gray-400"
    }
  }

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  // Handle mark as complete
  const handleMarkComplete = (requestId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    // In production, this would call an API
    alert(`Request ${requestId} marked as complete!`)
    setAssignedRequests((prev) => prev.filter((req) => req.id !== requestId))
  }

  // Calculate time since created
  const getTimeSince = (dateString: string) => {
    const now = new Date()
    const created = new Date(dateString)
    const diffMs = now.getTime() - created.getTime()
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffHours / 24)

    if (diffDays > 0) return `${diffDays}d ago`
    if (diffHours > 0) return `${diffHours}h ago`
    return "Just now"
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">My Work Orders</h1>
          <p className="text-muted-foreground">Today's assigned tasks - sorted by priority</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Tasks</p>
                  <p className="text-3xl font-bold">{assignedRequests.length}</p>
                </div>
                <Clock className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Urgent</p>
                  <p className="text-3xl font-bold text-red-600">
                    {assignedRequests.filter((r) => r.priority === "urgent").length}
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Completed Today</p>
                  <p className="text-3xl font-bold text-green-600">0</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Work Orders List */}
        <div className="space-y-4">
          {assignedRequests.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-4" />
                <p className="text-lg font-medium mb-2">All caught up!</p>
                <p className="text-muted-foreground">No pending work orders at the moment.</p>
              </CardContent>
            </Card>
          ) : (
            assignedRequests.map((request) => (
              <Card
                key={request.id}
                className={cn("hover:shadow-md transition-all cursor-pointer", getPriorityColor(request.priority))}
                onClick={() => router.push(`/user/requests/${request.id}`)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <CardTitle className="text-lg">{request.title}</CardTitle>
                        {getPriorityBadge(request.priority)}
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                          In Progress
                        </Badge>
                      </div>
                      <CardDescription className="line-clamp-2">{request.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    {/* Request Info */}
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <div>
                        <span className="font-medium">ID:</span> {request.id}
                      </div>
                      <div>
                        <span className="font-medium">Department:</span> {request.departmentId}
                      </div>
                      <div>
                        <span className="font-medium">Created:</span> {getTimeSince(request.createdAt)}
                      </div>
                      <div>
                        <span className="font-medium">Updated:</span> {formatDate(request.updatedAt)}
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          router.push(`/user/requests/${request.id}`)
                        }}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={(e) => handleMarkComplete(request.id, e)}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Mark Complete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Priority Legend */}
        {assignedRequests.length > 0 && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="text-base">Priority Guide</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded" />
                  <span className="text-sm">Urgent - Immediate attention</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-orange-500 rounded" />
                  <span className="text-sm">High - Same day</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-500 rounded" />
                  <span className="text-sm">Medium - This week</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-gray-400 rounded" />
                  <span className="text-sm">Low - When available</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
