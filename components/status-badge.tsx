import { Badge } from "@/components/ui/badge"
import type { RequestStatus } from "@/lib/mock-data"

/**
 * Reusable Status Badge Component
 * Consistent status styling across the application
 */
export function StatusBadge({ status }: { status: RequestStatus }) {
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
