"use client"

import type { RequestStatus } from "@/lib/mock-data"
import { CheckCircle2, Circle, Clock } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * Request Timeline Component
 * Animated visual representation of request progression
 * Shows: Submitted → In Department → Assigned → Completed
 */
export function RequestTimeline({ status }: { status: RequestStatus }) {
  const stages = [
    { id: "submitted", label: "Submitted", description: "Request created" },
    { id: "in-department", label: "In Department", description: "Under review" },
    { id: "assigned", label: "Assigned", description: "Worker assigned" },
    { id: "completed", label: "Completed", description: "Request fulfilled" },
  ]

  // Determine which stages are complete based on status
  const getStageStatus = (stageId: string) => {
    if (status === "completed") return "complete"
    if (status === "in-progress") {
      if (stageId === "submitted" || stageId === "in-department") return "complete"
      if (stageId === "assigned") return "current"
      return "pending"
    }
    if (status === "open") {
      if (stageId === "submitted") return "complete"
      if (stageId === "in-department") return "current"
      return "pending"
    }
    return "pending"
  }

  return (
    <div className="py-4">
      <div className="relative">
        {/* Progress Line */}
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />

        {/* Animated Progress Line */}
        <div
          className={cn(
            "absolute left-4 top-0 w-0.5 bg-primary transition-all duration-1000 ease-out",
            status === "completed" && "h-full",
            status === "in-progress" && "h-1/2",
            status === "open" && "h-1/4",
          )}
        />

        {/* Stages */}
        <div className="relative space-y-8">
          {stages.map((stage, index) => {
            const stageStatus = getStageStatus(stage.id)
            const isComplete = stageStatus === "complete"
            const isCurrent = stageStatus === "current"

            return (
              <div key={stage.id} className="flex items-start gap-4">
                {/* Icon */}
                <div
                  className={cn(
                    "relative z-10 flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all duration-500",
                    isComplete && "bg-primary border-primary animate-scale-in",
                    isCurrent && "bg-white border-primary animate-pulse",
                    !isComplete && !isCurrent && "bg-white border-border",
                  )}
                >
                  {isComplete ? (
                    <CheckCircle2 className="h-4 w-4 text-white" />
                  ) : isCurrent ? (
                    <Clock className="h-4 w-4 text-primary" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>

                {/* Content */}
                <div
                  className={cn(
                    "flex-1 pb-8 transition-opacity duration-500",
                    isComplete || isCurrent ? "opacity-100" : "opacity-50",
                  )}
                >
                  <h4
                    className={cn(
                      "font-semibold mb-1",
                      isComplete || isCurrent ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {stage.label}
                  </h4>
                  <p className="text-sm text-muted-foreground">{stage.description}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
