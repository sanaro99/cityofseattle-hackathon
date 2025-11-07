"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"
import { AttachmentGallery } from "@/components/attachment-gallery"
import {
  listWorkOrders,
  updateWorkOrder,
  WorkOrderRecord,
} from "@/lib/admin-service"

const STATUS_OPTIONS = [
  "pending",
  "scheduled",
  "in_progress",
  "on_hold",
  "completed",
  "cancelled",
]

export default function WorkOrdersPage() {
  const { toast } = useToast()
  const [workOrders, setWorkOrders] = useState<WorkOrderRecord[]>([])
  const [filter, setFilter] = useState<string>("all")
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<string | null>(null)

  const token = useMemo(() => {
    if (typeof window === "undefined") return undefined
    return window.localStorage.getItem("accessToken") ?? undefined
  }, [])

  const refresh = async () => {
    setLoading(true)
    try {
      const data = await listWorkOrders(token)
      setWorkOrders(data)
    } catch (error) {
      console.error(error)
      toast({
        title: "Failed to load work orders",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const filteredOrders = useMemo(() => {
    if (filter === "all") return workOrders
    return workOrders.filter((record) => record.status === filter)
  }, [workOrders, filter])

  const handleStatusChange = async (order: WorkOrderRecord, status: string) => {
    setSavingId(order.id)
    try {
      await updateWorkOrder(
        order.id,
        {
          status,
          notes: notesDraft[order.id] ?? order.notes ?? "",
        },
        token,
      )
      await refresh()
      toast({ title: "Work order updated" })
    } catch (error) {
      console.error(error)
      toast({
        title: "Unable to update work order",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">My work orders</h1>
          <p className="text-sm text-muted-foreground">
            Prioritize field work, update progress, and resolve assigned requests.
          </p>
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUS_OPTIONS.map((status) => (
              <SelectItem key={status} value={status}>
                {status.replace(/_/g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </header>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {filteredOrders.map((order) => {
          const statusLabel = order.status.replace(/_/g, " ")
          const attachments =
            order.attachments?.map((item) => ({
              id: item.id,
              url: item.file,
            })) ?? []
          return (
            <Card key={order.id} className="flex h-full flex-col">
              <CardHeader>
                <CardTitle className="flex items-start justify-between gap-4">
                  <span className="text-base font-semibold">#{order.id.slice(0, 8)}</span>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs uppercase tracking-wide text-primary">
                    {statusLabel}
                  </span>
                </CardTitle>
                <p className="text-sm text-muted-foreground">Request: {order.request}</p>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Description</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {order.description || "No description provided."}
                  </p>
                </div>

                <div>
                  <p className="text-sm font-medium text-foreground">Attachments</p>
                  <AttachmentGallery items={attachments} className="mt-2" />
                </div>

                <div>
                  <p className="text-sm font-medium text-foreground">Notes</p>
                  <Textarea
                    placeholder="Add status notes"
                    value={notesDraft[order.id] ?? order.notes ?? ""}
                    onChange={(event) =>
                      setNotesDraft((state) => ({
                        ...state,
                        [order.id]: event.target.value,
                      }))
                    }
                  />
                </div>

                <div className="mt-auto flex items-center justify-between gap-3">
                  <Select
                    value={order.status}
                    onValueChange={(value) => handleStatusChange(order, value)}
                    disabled={savingId === order.id}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status.replace(/_/g, " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="secondary"
                    onClick={() => handleStatusChange(order, order.status)}
                    disabled={savingId === order.id}
                  >
                    {savingId === order.id ? "Saving…" : "Save update"}
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs text-muted-foreground">
                  <div>
                    <p className="font-medium text-foreground">Assigned</p>
                    <p>{order.assigned_employee ? "Team member" : "Unassigned"}</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Last updated</p>
                    <p>{new Date(order.updated_at).toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
        {!filteredOrders.length && !loading && (
          <Card className="col-span-full">
            <CardContent className="py-20 text-center text-muted-foreground">
              No work orders match the current filter.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
