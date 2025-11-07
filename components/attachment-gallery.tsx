"use client"

import Image from "next/image"
import { cn } from "@/lib/utils"

export type AttachmentItem = {
  id: string | number
  url: string
  label?: string | null
}

export function AttachmentGallery({ items, className }: { items: AttachmentItem[]; className?: string }) {
  if (!items.length) {
    return <p className={cn("text-sm text-muted-foreground", className)}>No attachments available.</p>
  }

  return (
    <div className={cn("grid grid-cols-2 gap-3 md:grid-cols-3", className)}>
      {items.map((item) => {
        const isImage = /\.(png|jpe?g|gif|webp|svg)$/i.test(item.url)
        return (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative block overflow-hidden rounded-lg border border-border bg-card/60 shadow-xs transition hover:border-primary"
          >
            {isImage ? (
              <Image
                src={item.url}
                alt={item.label ?? "Attachment"}
                width={320}
                height={180}
                className="h-32 w-full object-cover transition group-hover:scale-105"
              />
            ) : (
              <div className="flex h-32 items-center justify-center bg-muted text-sm text-muted-foreground">
                Download file
              </div>
            )}
            {item.label && (
              <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent px-2 py-1 text-xs text-white">
                {item.label}
              </span>
            )}
          </a>
        )
      })}
    </div>
  )
}
