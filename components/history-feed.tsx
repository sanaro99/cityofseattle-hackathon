"use client"

import { cn } from "@/lib/utils"

export type HistoryFeedItem = {
  id: string | number
  changeType: string
  changedAt: string
  actorLabel?: string | null
  summary?: string | null
  details?: Record<string, unknown> | null
}

export function HistoryFeed({ items, className }: { items: HistoryFeedItem[]; className?: string }) {
  if (!items.length) {
    return <p className={cn("text-sm text-muted-foreground", className)}>No history recorded yet.</p>
  }

  return (
    <ol className={cn("space-y-4 text-sm", className)}>
      {items.map((item) => {
        const when = new Date(item.changedAt)
        const timestamp = Number.isNaN(when.valueOf())
          ? item.changedAt
          : when.toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })

        return (
          <li key={item.id} className="rounded-lg border border-border bg-card/60 p-4 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-foreground">{item.changeType.replace(/_/g, " ")}</span>
              <span className="text-xs text-muted-foreground">{timestamp}</span>
            </div>
            {item.actorLabel && (
              <p className="mt-1 text-xs text-muted-foreground">By {item.actorLabel}</p>
            )}
            {item.summary && <p className="mt-3 text-foreground">{item.summary}</p>}
            {item.details && Object.keys(item.details).length > 0 && (
              <pre className="mt-3 max-h-48 overflow-auto rounded bg-muted/70 p-3 text-xs text-muted-foreground">
                {JSON.stringify(item.details, null, 2)}
              </pre>
            )}
          </li>
        )
      })}
    </ol>
  )
}
