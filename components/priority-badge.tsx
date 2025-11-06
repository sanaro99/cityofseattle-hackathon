import { Badge } from "@/components/ui/badge"
import type { Priority } from "@/lib/mock-data"
import { AlertTriangle } from "lucide-react"

/**
 * Reusable Priority Badge Component
 * Consistent priority styling across the application
 */
export function PriorityBadge({ priority }: { priority: Priority }) {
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
