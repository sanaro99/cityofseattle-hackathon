import type { LucideIcon } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

/**
 * Empty State Component
 * Reusable empty state with icon and message
 */
interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
}

export function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <Card>
      <CardContent className="py-12 text-center">
        <Icon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-lg font-medium mb-2">{title}</p>
        <p className="text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  )
}
