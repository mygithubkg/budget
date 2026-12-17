"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, TrendingUp, ArrowRight, Lightbulb } from "lucide-react";
import { formatCurrency } from "@/lib/currency";

interface RecapCardProps {
  content: string;
  recapData?: {
    period: "weekly" | "monthly";
    projection?: {
      narrative: string;
      projectedTotal: number;
      comparedToAverage: string;
    };
    patterns?: Array<{ title: string; narrative: string }>;
    opportunities?: Array<{ title: string; narrative: string; category: string | null }>;
    stats?: {
      totalExpense: number;
      totalIncome: number;
      savingsRate: number;
      projectedMonthEndExpense: number;
      projectedDiffPercentage: number;
    };
  };
  currency?: string;
}

export function RecapCard({ content, recapData, currency = "INR" }: RecapCardProps) {
  const periodLabel = recapData?.period === "monthly" ? "Monthly Summary" : "Weekly Summary";
  const projection = recapData?.projection;
  const topPattern = recapData?.patterns?.[0];
  const topOpportunity = recapData?.opportunities?.[0];
  const stats = recapData?.stats;

  return (
    <div className="w-full rounded-2xl border border-border bg-surface p-4 sm:p-5 card-shadow space-y-3.5 text-xs text-foreground">
      {/* Header Badge */}
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <span className="font-semibold text-sm tracking-tight text-foreground">
            {periodLabel}
          </span>
        </div>
        <span className="text-xs font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-accent/25 bg-accent-soft text-accent font-semibold">
          AI Summary
        </span>
      </div>

      {/* Summary Narrative */}
      <div className="text-xs sm:text-sm text-foreground leading-relaxed">
        <p className="whitespace-pre-wrap">{content}</p>
      </div>

      {/* Projection Metric Pill */}
      {stats && projection && (
        <div className="rounded-xl border border-border bg-surface-subtle/60 p-3 grid grid-cols-2 sm:grid-cols-3 gap-2 text-center font-mono">
          <div className="space-y-0.5">
            <span className="text-xs text-foreground-muted uppercase">Total Spent</span>
            <p className="font-semibold text-foreground text-xs sm:text-sm tabular-nums">
              {formatCurrency(stats.totalExpense, currency)}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-xs text-foreground-muted uppercase">Forecast</span>
            <p className="font-semibold text-accent text-xs sm:text-sm tabular-nums">
              {formatCurrency(projection.projectedTotal, currency)}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 space-y-0.5">
            <span className="text-xs text-foreground-muted uppercase">vs Average</span>
            <p
              className={`font-bold text-xs sm:text-sm tabular-nums ${
                stats.projectedDiffPercentage > 15
                  ? "text-negative"
                  : stats.projectedDiffPercentage < -10
                  ? "text-positive"
                  : "text-foreground"
              }`}
            >
              {projection.comparedToAverage}
            </p>
          </div>
        </div>
      )}

      {/* Spotlight Observation */}
      {(topPattern || topOpportunity) && (
        <div className="space-y-2 pt-0.5">
          {topPattern && (
            <div className="flex items-start gap-2.5 text-xs text-foreground-muted bg-surface-subtle/50 border border-border rounded-xl p-3">
              <TrendingUp className="h-4 w-4 text-positive shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-foreground">{topPattern.title}: </span>
                <span>{topPattern.narrative}</span>
              </div>
            </div>
          )}
          {topOpportunity && (
            <div className="flex items-start gap-2.5 text-xs text-foreground-muted bg-surface-subtle/50 border border-border rounded-xl p-3">
              <Lightbulb className="h-4 w-4 text-accent shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-foreground">{topOpportunity.title}: </span>
                <span>{topOpportunity.narrative}</span>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="pt-1 flex justify-end">
        <Link
          href="/analysis"
          className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-accent hover:underline transition-opacity"
        >
          <span>View Full Analytics</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
