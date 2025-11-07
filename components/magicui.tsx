"use client"

import {
  Children,
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react"
import { cn } from "@/lib/utils"

export function GradientBackground({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}>
      <div className="absolute left-1/2 top-0 h-[520px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_farthest-side,rgba(56,189,248,0.35),transparent)] blur-3xl" />
      <div className="absolute -left-48 bottom-[-120px] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle_farthest-side,rgba(129,140,248,0.28),transparent)] blur-3xl" />
      <div className="absolute -right-32 top-24 h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle_farthest-side,rgba(244,114,182,0.25),transparent)] blur-3xl" />
      <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(14,116,144,0.12),transparent_60%)]" />
    </div>
  )
}

export const MagicInput = forwardRef<HTMLInputElement, ComponentPropsWithoutRef<"input">>(
  ({ className, ...props }, ref) => (
    <div className="relative">
      <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-br from-cyan-400/25 via-transparent to-purple-500/25 opacity-70 blur-xl transition-opacity" />
      <input
        ref={ref}
        className={cn(
          "relative w-full rounded-xl border border-white/20 bg-white/80 px-4 py-3 text-sm text-slate-900 shadow-sm backdrop-blur focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-300/50",
          className,
        )}
        {...props}
      />
    </div>
  ),
)
MagicInput.displayName = "MagicInput"

export const MagicTextarea = forwardRef<HTMLTextAreaElement, ComponentPropsWithoutRef<"textarea">>(
  ({ className, ...props }, ref) => (
    <div className="relative">
      <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-indigo-500/25 via-transparent to-cyan-500/25 opacity-70 blur-xl transition-opacity" />
      <textarea
        ref={ref}
        className={cn(
          "relative w-full rounded-2xl border border-white/20 bg-white/80 px-4 py-3 text-sm text-slate-900 shadow-sm backdrop-blur focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/50",
          className,
        )}
        {...props}
      />
    </div>
  ),
)
MagicTextarea.displayName = "MagicTextarea"

export const MagicButton = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<"button">>(
  ({ className, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 px-5 py-2 text-sm font-semibold text-white shadow-[0_10px_25px_-12px_rgba(59,130,246,0.8)] transition hover:from-cyan-300 hover:via-blue-400 hover:to-purple-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950 focus:ring-cyan-200",
        className,
      )}
      {...props}
    />
  ),
)
MagicButton.displayName = "MagicButton"

export function SparklesText({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center bg-gradient-to-r from-cyan-300 via-blue-300 to-purple-300 bg-clip-text text-transparent drop-shadow-[0_4px_20px_rgba(56,189,248,0.55)] animate-pulse", className)}>
      {children}
    </span>
  )
}

type SpotlightCardProps = {
  title: string
  effort: string
  description?: string
  action?: ReactNode
  children?: ReactNode
  className?: string
}

export function SpotlightCard({
  title,
  effort,
  description,
  action,
  children,
  className,
}: SpotlightCardProps) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-lg transition hover:border-white/40",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 opacity-0 transition group-hover:opacity-100">
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/25 via-transparent to-purple-500/25" />
      </div>
      <div className="relative space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.45rem] text-white/60">
          {effort}
        </p>
        <h3 className="text-lg font-semibold text-white sm:text-xl">{title}</h3>
        {description && <p className="text-sm text-white/70">{description}</p>}
        {children}
        {action && <div className="pt-2">{action}</div>}
      </div>
    </div>
  )
}

export function StaggeredFadeContainer({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const items = Children.toArray(children)
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {items.map((child, index) => (
        <div
          key={index}
          style={{ animationDelay: `${index * 120}ms` }}
          className="[animation:magic-fade_0.6s_ease-out_forwards] opacity-0"
        >
          {child}
        </div>
      ))}
      <style jsx>{`
        @keyframes magic-fade {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  )
}
