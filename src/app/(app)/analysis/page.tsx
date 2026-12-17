"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { formatCurrency } from "@/lib/currency";
import {
  AnalysisPeriod,
  FullAnalysisPayload,
  ProjectionPoint,
} from "@/types/analysis";
import {
  Sparkles,
  RefreshCw,
  TrendingUp,
  Calendar,
  Clock,
  Lightbulb,
  Info,
  DollarSign,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  MessageSquare,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
  Legend,
} from "recharts";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

export const dynamic = "force-dynamic";

export default function AIAnalysisPage() {
  const { userProfile, getIdToken } = useAuth();
  const currency = userProfile?.currency || "INR";

  const [period, setPeriod] = useState<AnalysisPeriod>("month");
  const [data, setData] = useState<FullAnalysisPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cooldownRemainingMs, setCooldownRemainingMs] = useState<number | null>(null);

  const fetchAnalysis = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const token = await getIdToken();
        const res = await fetch(
          `/api/analysis?period=${period}${isRefresh ? "&refresh=true" : ""}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || "Failed to load analysis");
        }

        const result: FullAnalysisPayload = await res.json();
        setData(result);

        if (result.cooldownRemainingMs && result.cooldownRemainingMs > 0) {
          setCooldownRemainingMs(result.cooldownRemainingMs);
          if (isRefresh) {
            const mins = Math.ceil(result.cooldownRemainingMs / 60000);
            toast.info(`Recent analysis is active. Refresh cooldown: ~${mins} min.`);
          }
        } else {
          setCooldownRemainingMs(null);
          if (isRefresh) {
            toast.success("AI spending analysis refreshed!");
          }
        }
      } catch (err: any) {
        console.error("Error fetching analysis:", err);
        toast.error(err.message || "Could not load AI analysis.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [getIdToken, period]
  );

  useEffect(() => {
    fetchAnalysis(false);
  }, [fetchAnalysis]);

  useEffect(() => {
    if (!cooldownRemainingMs || cooldownRemainingMs <= 0) return;

    const interval = setInterval(() => {
      setCooldownRemainingMs((prev) => {
        if (!prev || prev <= 1000) {
          clearInterval(interval);
          return null;
        }
        return prev - 1000;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [cooldownRemainingMs]);

  const formatCooldownTime = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}m ${secs.toString().padStart(2, "0")}s`;
  };

  const stats = data?.stats;
  const narrative = data?.narrative;

  const CustomLineTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const point: ProjectionPoint = payload[0].payload;
      return (
        <div className="rounded-xl border border-border bg-surface p-3 card-shadow text-xs font-mono">
          <p className="font-semibold text-foreground pb-1">
            Day {point.day} ({point.dateStr})
          </p>
          {point.actualSpend !== undefined && (
            <p className="text-info">
              Actual: {formatCurrency(point.actualSpend, currency)}
            </p>
          )}
          <p className="text-accent">
            Projected: {formatCurrency(point.projectedSpend, currency)}
          </p>
        </div>
      );
    }
    return null;
  };

  const CustomBarTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      return (
        <div className="rounded-xl border border-border bg-surface p-3 card-shadow text-xs font-mono">
          <p className="font-semibold text-foreground pb-1">{item.dayName} Pattern</p>
          <p className="text-foreground">Daily Avg: {formatCurrency(item.avgSpend, currency)}</p>
          <p className="text-foreground-muted">90d Total: {formatCurrency(item.totalSpend, currency)}</p>
          {item.isOutlierHigh && (
            <p className="text-negative font-semibold pt-1">Peak Spending Day</p>
          )}
          {item.isOutlierLow && (
            <p className="text-positive font-semibold pt-1">Lowest Spend Day</p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex-1 space-y-5 px-3.5 py-4 sm:p-6 lg:p-8 max-w-6xl mx-auto text-foreground">
      {/* Top Controls & 3D Period Selector */}
      <div className="space-y-4 border-b border-border pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-[11px] font-mono uppercase tracking-wider px-3 py-1 rounded-full border border-accent/25 bg-accent-soft text-accent font-semibold inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Spending Insights</span>
            </span>
            {stats && stats.totalExpense > 0 && !loading && (
              <span className="text-[11px] font-mono px-2.5 py-1 rounded-full border border-border bg-surface text-foreground-muted">
                Saved{" "}
                <strong className={stats.savingsRate >= 0.2 ? "text-positive" : "text-foreground"}>
                  {stats.savingsRatePercentFormatted || `${Math.round(stats.savingsRate * 100)}%`}
                </strong>{" "}
                vs Spend{" "}
                <strong className="text-foreground">
                  {stats.totalExpenseFormatted || formatCurrency(stats.totalExpense, currency)}
                </strong>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/chat?prefill=Analyze%20my%20spending%20for%20this%20month"
              className="flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-xs font-medium text-foreground transition-colors cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5 text-accent" />
              <span>Ask AI</span>
            </Link>
            <button
              type="button"
              onClick={() => fetchAnalysis(true)}
              disabled={loading || refreshing || Boolean(cooldownRemainingMs)}
              title={
                cooldownRemainingMs
                  ? `Cooldown active: ${formatCooldownTime(cooldownRemainingMs)}`
                  : "Refresh AI insights"
              }
              className="flex items-center gap-2 h-10 px-3.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-xs font-mono font-semibold text-foreground disabled:opacity-50 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-accent" : ""}`} />
              <span>
                {cooldownRemainingMs
                  ? formatCooldownTime(cooldownRemainingMs)
                  : refreshing
                  ? "Analyzing..."
                  : "Refresh"}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          {[
            { id: "week", label: "Week", subtitle: "Last 7 days" },
            { id: "month", label: "Month", subtitle: "This month" },
            { id: "3months", label: "90 Days", subtitle: "Last 3 months" },
          ].map((p) => {
            const active = period === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id as AnalysisPeriod)}
                className={`tab-card-3d px-3.5 py-3 text-left cursor-pointer ${
                  active ? "tab-card-3d-active" : ""
                }`}
              >
                <div className="text-sm font-semibold text-foreground">{p.label}</div>
                <div className="text-[11px] text-foreground-muted mt-0.5 truncate">{p.subtitle}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Bar */}
      {data?.generatedAt && !loading && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-foreground-muted px-1">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-positive" />
            <span>
              Updated {formatDistanceToNow(new Date(data.generatedAt), { addSuffix: true })}
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-positive" />
            <span>Calculated from your transactions</span>
          </span>
        </div>
      )}

      {loading ? (
        <div className="space-y-4 py-4 animate-pulse">
          <div className="h-28 rounded-2xl border border-border bg-surface" />
          <div className="h-72 rounded-2xl border border-border bg-surface" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-56 rounded-2xl border border-border bg-surface" />
            <div className="h-56 rounded-2xl border border-border bg-surface" />
          </div>
        </div>
      ) : !stats || stats.totalExpense === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center space-y-3">
          <div className="h-12 w-12 mx-auto rounded-xl border border-border bg-surface-subtle flex items-center justify-center text-accent">
            <Calendar className="h-5 w-5" />
          </div>
          <h2 className="font-display text-lg font-medium text-foreground">
            No Transactions in Selected Period
          </h2>
          <p className="text-xs text-foreground-muted max-w-md mx-auto">
            Record transactions in AI Chat or via Telegram to unlock spending forecasts, weekly patterns, and top expenses.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Column (7 cols): Summary + Projection Chart */}
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-3">
                <div className="flex items-center gap-2 border-b border-border pb-3">
                  <Sparkles className="h-4 w-4 text-accent" />
                  <h2 className="text-sm sm:text-base font-semibold text-foreground">
                    Overview
                  </h2>
                </div>
                <p className="text-sm text-foreground leading-relaxed">
                  {narrative?.summary}
                </p>
                {stats.transfersTotal > 0 && (
                  <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-surface-subtle border border-border text-xs text-foreground-muted mt-2">
                    <Info className="h-4 w-4 text-accent shrink-0" />
                    <span>
                      <strong className="text-foreground font-semibold">
                        {stats.transfersTotalFormatted}
                      </strong>{" "}
                      moved to savings/transfers (excluded from spending totals).
                    </span>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-accent" />
                    <h2 className="text-sm sm:text-base font-semibold text-foreground">
                      Spending Pace & Forecast
                    </h2>
                  </div>
                  <span className="text-[11px] font-mono text-foreground-muted">
                    {stats.daysElapsed} of {stats.daysInPeriod} days elapsed
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                  <div className="rounded-xl border border-border bg-surface-subtle/60 p-3 space-y-1">
                    <span className="text-[10px] text-foreground-muted uppercase font-semibold">
                      Actual Spend
                    </span>
                    <p className="font-bold text-foreground text-sm tabular-nums">
                      {stats.totalExpenseFormatted || formatCurrency(stats.totalExpense, currency)}
                    </p>
                    <span className="text-[10px] text-foreground-muted block">
                      ~{stats.currentDailyAvgFormatted || formatCurrency(stats.currentDailyAvg, currency)}/d
                    </span>
                  </div>

                  <div className="rounded-xl border border-border bg-surface-subtle/60 p-3 space-y-1">
                    <span className="text-[10px] text-foreground-muted uppercase font-semibold">
                      Est. Month End
                    </span>
                    <p className="font-bold text-negative text-sm tabular-nums">
                      {stats.projectedMonthEndExpenseFormatted ||
                        formatCurrency(stats.projectedMonthEndExpense, currency)}
                    </p>
                    <span className="text-[10px] text-foreground-muted block">Blended pace</span>
                  </div>

                  <div className="rounded-xl border border-border bg-surface-subtle/60 p-3 space-y-1">
                    <span className="text-[10px] text-foreground-muted uppercase font-semibold">
                      vs Usual
                    </span>
                    <div className="flex items-center gap-1 font-bold text-sm tabular-nums">
                      {stats.projectedDiffPercentage >= 0 ? (
                        <ArrowUpRight
                          className={`h-4 w-4 ${
                            stats.projectedDiffPercentage > 15 ? "text-negative" : "text-positive"
                          }`}
                        />
                      ) : (
                        <ArrowDownRight className="h-4 w-4 text-positive" />
                      )}
                      <span
                        className={
                          stats.projectedDiffPercentage > 15
                            ? "text-negative"
                            : stats.projectedDiffPercentage < -10
                            ? "text-positive"
                            : "text-foreground"
                        }
                      >
                        {Math.abs(stats.projectedDiffPercentage)}%
                      </span>
                    </div>
                    <span className="text-[10px] text-foreground-muted block">vs 90d avg</span>
                  </div>

                  <div className="rounded-xl border border-border bg-surface-subtle/60 p-3 space-y-1">
                    <span className="text-[10px] text-foreground-muted uppercase font-semibold">
                      Savings Rate
                    </span>
                    <p
                      className={`font-bold text-sm tabular-nums ${
                        stats.savingsRate >= 0.2 ? "text-positive" : "text-foreground"
                      }`}
                    >
                      {stats.savingsRatePercentFormatted ||
                        `${Math.round(stats.savingsRate * 100)}%`}
                    </p>
                    <span className="text-[10px] text-foreground-muted block">
                      Past:{" "}
                      {stats.historicalSavingsRatePercentFormatted ||
                        `${Math.round(stats.historicalSavingsRate * 100)}%`}
                    </span>
                  </div>
                </div>

                {narrative?.projection?.narrative && (
                  <div className="rounded-xl border border-border bg-surface-subtle/45 p-3.5 text-xs text-foreground leading-relaxed space-y-2">
                    <div>
                      <span className="font-mono font-semibold text-[11px] text-accent uppercase block pb-0.5">
                        End-of-Month Forecast
                      </span>
                      {narrative.projection.narrative}
                    </div>
                    {stats.recurringNotYetOccurredTotal > 0 && (
                      <div className="pt-2 border-t border-border text-[11px] text-foreground-muted flex items-center gap-1.5">
                        <Info className="h-3.5 w-3.5 text-accent shrink-0" />
                        <span>
                          Includes{" "}
                          <strong className="text-foreground">
                            {stats.recurringNotYetOccurredTotalFormatted}
                          </strong>{" "}
                          in upcoming recurring bills (
                          {stats.expectedRecurringItems.map((i) => i.description).join(", ")}).
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="h-64 sm:h-72 w-full pt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={stats.projectionSeries}
                      margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.08} />
                      <XAxis
                        dataKey="day"
                        stroke="currentColor"
                        opacity={0.55}
                        fontSize={11}
                        tickLine={false}
                        tickFormatter={(val) => `D${val}`}
                      />
                      <YAxis
                        stroke="currentColor"
                        opacity={0.55}
                        fontSize={11}
                        tickLine={false}
                        tickFormatter={(val) => `${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                      />
                      <Tooltip content={<CustomLineTooltip />} />
                      <Legend wrapperStyle={{ fontSize: 11, fontFamily: "var(--font-mono)" }} />
                      <Line
                        type="monotone"
                        dataKey="projectedSpend"
                        stroke="#D97706"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={false}
                        name="Projected Pace"
                      />
                      <Line
                        type="monotone"
                        dataKey="actualSpend"
                        stroke="#2563EB"
                        strokeWidth={2.5}
                        dot={{ r: 3, fill: "#2563EB" }}
                        activeDot={{ r: 5 }}
                        name="Actual Spend"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Right Column (5 cols): Weekday Pattern + Patterns + Opportunities */}
            <div className="lg:col-span-5 space-y-5">
              <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-accent" />
                    <h2 className="text-sm sm:text-base font-semibold text-foreground">
                      Weekday Pattern (90d)
                    </h2>
                  </div>
                  <span className="text-[10px] font-mono text-foreground-muted uppercase">
                    Daily Avg
                  </span>
                </div>

                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={stats.weekdayStats}
                      margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.08} />
                      <XAxis
                        dataKey="dayName"
                        stroke="currentColor"
                        opacity={0.55}
                        fontSize={11}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="currentColor"
                        opacity={0.55}
                        fontSize={11}
                        tickLine={false}
                        tickFormatter={(val) => `${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                      />
                      <Tooltip content={<CustomBarTooltip />} />
                      <Bar dataKey="avgSpend" radius={[5, 5, 0, 0]}>
                        {stats.weekdayStats.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={
                              entry.isOutlierHigh
                                ? "#D9483B"
                                : entry.isOutlierLow
                                ? "#15803D"
                                : "#475569"
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-4">
                <div className="flex items-center gap-2 border-b border-border pb-3">
                  <Lightbulb className="h-4 w-4 text-positive" />
                  <h2 className="text-sm sm:text-base font-semibold text-foreground">
                    Observed Patterns
                  </h2>
                </div>

                <div className="space-y-3">
                  {narrative?.patterns?.map((pattern, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-border bg-surface-subtle/50 p-3.5 space-y-1"
                    >
                      <h3 className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent shrink-0" />
                        <span>{pattern.title}</span>
                      </h3>
                      <p className="text-xs text-foreground-muted leading-relaxed">
                        {pattern.narrative}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {narrative?.opportunities && narrative.opportunities.length > 0 && (
                <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-4">
                  <div className="flex items-center gap-2 border-b border-border pb-3">
                    <Layers className="h-4 w-4 text-accent" />
                    <h2 className="text-sm sm:text-base font-semibold text-foreground">
                      Actionable Opportunities
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {narrative.opportunities.map((opp, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-border bg-surface-subtle/50 p-3.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-xs text-foreground flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-positive shrink-0" />
                            <span>{opp.title}</span>
                          </span>
                          {opp.category && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md border border-border bg-surface text-foreground-muted shrink-0">
                              {opp.category}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-foreground-muted leading-relaxed">
                          {opp.narrative}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {stats.topOutliers && stats.topOutliers.length > 0 && (
            <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-accent" />
                  <h2 className="text-sm sm:text-base font-semibold text-foreground">
                    Largest Transactions This Period
                  </h2>
                </div>
                <span className="text-[10px] font-mono text-foreground-muted uppercase">
                  Top Outliers
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 font-mono text-xs">
                {stats.topOutliers.map((tx, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface-subtle/50"
                  >
                    <div className="space-y-0.5 truncate mr-3">
                      <div className="font-sans font-semibold text-foreground truncate">
                        {tx.description}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-foreground-muted">
                        <span>{tx.date}</span>
                        <span>·</span>
                        <span>{tx.category}</span>
                      </div>
                    </div>
                    <span className="font-bold text-negative text-sm shrink-0 tabular-nums">
                      {formatCurrency(tx.amount, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-border bg-surface-subtle/50 p-4 text-center text-[11px] font-mono text-foreground-muted">
            Insights are calculated from your recorded transactions for informational use only.
          </div>
        </div>
      )}
    </div>
  );
}
