import React from "react";
import Link from "next/link";
import { BookOpen, Plus } from "lucide-react";

interface EmptyStateProps {
  title?: string;
  description?: string;
  actionHref?: string;
  actionText?: string;
  onActionClick?: () => void;
}

export function EmptyState({
  title = "No transactions recorded yet",
  description = "Start by typing in AI Chat to add your first expense, income, or shared split.",
  actionHref = "/chat",
  actionText = "Open AI Chat",
  onActionClick,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong p-8 sm:p-10 text-center bg-surface/60 text-foreground">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-subtle text-accent mb-3.5">
        <BookOpen className="h-5 w-5" />
      </div>
      <h3 className="font-display text-lg font-medium text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-sm text-xs text-foreground-muted leading-relaxed">
        {description}
      </p>

      <div className="mt-5 flex flex-wrap gap-2.5 justify-center">
        {actionHref && (
          <Link
            href={actionHref}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary/90 px-4 h-10 text-xs font-semibold text-primary-foreground transition-colors shadow-xs"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{actionText}</span>
          </Link>
        )}
        {onActionClick && (
          <button
            type="button"
            onClick={onActionClick}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle px-4 h-10 text-xs font-medium text-foreground transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Manual Entry</span>
          </button>
        )}
      </div>
    </div>
  );
}
