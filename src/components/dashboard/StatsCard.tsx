import React from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon?: LucideIcon;
  type?: "expense" | "income" | "neutral" | "gold";
  badge?: string;
  badgeTone?: "positive" | "negative" | "neutral";
  progress?: number; // 0 to 100
  className?: string;
}

export function StatsCard({
  title,
  value,
  subtitle,
  icon: Icon,
  type = "neutral",
  badge,
  badgeTone = "neutral",
  progress,
  className,
}: StatsCardProps) {
  const isIncome = type === "income" || type === "gold";
  const isExpense = type === "expense";
  const clampedProgress =
    typeof progress === "number" ? Math.max(0, Math.min(100, progress)) : null;

  return (
    <div
      className={cn(
        "relative rounded-2xl border border-border bg-surface p-4 sm:p-5 card-shadow overflow-hidden desktop-card-hover group flex flex-col justify-between",
        className
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground-muted truncate">
            {title}
          </span>
          {Icon && (
            <div
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-xl border transition-colors shrink-0",
                isIncome
                  ? "bg-positive-soft border-positive/20 text-positive"
                  : isExpense
                    ? "bg-negative-soft border-negative/20 text-negative"
                    : "bg-surface-subtle border-border text-foreground-muted"
              )}
            >
              <Icon className="h-4 w-4" />
            </div>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <div
            className={cn(
              "font-mono text-xl sm:text-2xl font-bold tracking-tight tabular-nums",
              isIncome
                ? "text-positive"
                : isExpense
                  ? "text-negative"
                  : "text-foreground"
            )}
          >
            {value}
          </div>

          {badge && (
            <span
              className={cn(
                "inline-flex items-center font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0",
                badgeTone === "positive"
                  ? "border-positive/25 bg-positive-soft text-positive"
                  : badgeTone === "negative"
                    ? "border-negative/25 bg-negative-soft text-negative"
                    : "border-border bg-surface-subtle text-foreground-muted"
              )}
            >
              {badge}
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {clampedProgress !== null && (
          <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                isIncome
                  ? "bg-positive"
                  : isExpense
                    ? "bg-negative"
                    : "bg-accent"
              )}
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
        )}

        {subtitle && (
          <div className="text-[11px] text-foreground-muted truncate">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}