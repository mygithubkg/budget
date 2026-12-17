"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTransactions } from "@/hooks/useTransactions";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { EmptyState } from "@/components/dashboard/EmptyState";
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Line,
  Cell,
  ReferenceLine,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  Flame,
  TrendingUp,
  BarChart3,
  Layers,
  CalendarDays,
  Zap,
} from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { CATEGORY_COLORS, DEFAULT_CATEGORY_COLOR } from "@/lib/constants";
import {
  format,
  subDays,
  subMonths,
  eachDayOfInterval,
  eachWeekOfInterval,
  eachMonthOfInterval,
  isSameDay,
  isSameWeek,
  isSameMonth,
  getDay,
  differenceInCalendarDays,
} from "date-fns";

type DateRangeType = "7d" | "30d" | "90d" | "6m" | "all";
type GroupingType = "day" | "week" | "month";
type ChartMode = "cashflow" | "cumulative" | "flow";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toDate(value: unknown): Date {
  if (value instanceof Date) return value;
  if (value && typeof (value as { toDate?: () => Date }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate();
  }
  return new Date(value as string | number);
}

export function TrendsView() {
  const { userProfile } = useAuth();
  const { data: transactions = [], isLoading } = useTransactions();

  const [dateRange, setDateRange] = useState<DateRangeType>("30d");
  const [grouping, setGrouping] = useState<GroupingType>("day");
  const [chartMode, setChartMode] = useState<ChartMode>("cashflow");

  const currency = userProfile?.currency || "INR";
  const now = useMemo(() => new Date(), []);

  const handleRangeChange = (next: DateRangeType) => {
    setDateRange(next);
    if (next === "7d" || next === "30d") setGrouping("day");
    else if (next === "90d") setGrouping("week");
    else setGrouping("month");
  };

  const rangeStart = useMemo(() => {
    if (dateRange === "7d") return subDays(now, 6);
    if (dateRange === "30d") return subDays(now, 29);
    if (dateRange === "90d") return subDays(now, 89);
    if (dateRange === "6m") return subMonths(now, 6);
    if (transactions.length === 0) return subDays(now, 29);
    const earliestMs = Math.min(...transactions.map((t) => toDate(t.date).getTime()));
    return new Date(earliestMs);
  }, [dateRange, now, transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => toDate(t.date) >= rangeStart);
  }, [transactions, rangeStart]);

  // 1. Time-series data (Income, Expense, Net, and Cumulative Net Balance)
  const chartData = useMemo(() => {
    if (filteredTransactions.length === 0) return [];

    let intervals: Date[];
    if (grouping === "day") {
      intervals = eachDayOfInterval({ start: rangeStart, end: now });
    } else if (grouping === "week") {
      intervals = eachWeekOfInterval({ start: rangeStart, end: now });
    } else {
      intervals = eachMonthOfInterval({ start: rangeStart, end: now });
    }

    let runningBalance = 0;

    return intervals.map((bucketDate) => {
      const bucketTrans = filteredTransactions.filter((t) => {
        const d = toDate(t.date);
        if (grouping === "day") return isSameDay(d, bucketDate);
        if (grouping === "week") return isSameWeek(d, bucketDate);
        return isSameMonth(d, bucketDate);
      });

      const income = bucketTrans
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0);
      const expense = bucketTrans
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + (t.userShare ?? t.amount), 0);
      const net = income - expense;
      runningBalance += net;

      const label =
        grouping === "day"
          ? format(bucketDate, "MMM dd")
          : grouping === "week"
            ? `Wk ${format(bucketDate, "dd MMM")}`
            : format(bucketDate, "MMM yy");

      return {
        label,
        income,
        expense,
        net,
        cumulative: runningBalance,
      };
    });
  }, [filteredTransactions, grouping, rangeStart, now]);

  // 2. Summary metrics
  const totalIncome = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactions]
  );

  const totalExpense = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + (t.userShare ?? t.amount), 0),
    [filteredTransactions]
  );

  const netCashflow = totalIncome - totalExpense;
  const savingsRate =
    totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : 0;

  const spanDays = Math.max(1, differenceInCalendarDays(now, rangeStart) + 1);
  const avgDailySpend = totalExpense / spanDays;

  const peakSpendBucket = useMemo(() => {
    if (chartData.length === 0) return null;
    return chartData.reduce(
      (max, item) => (item.expense > max.expense ? item : max),
      chartData[0]
    );
  }, [chartData]);

  const surplusIntervals = useMemo(
    () => chartData.filter((d) => d.net >= 0 && (d.income > 0 || d.expense > 0)).length,
    [chartData]
  );
  const deficitIntervals = useMemo(
    () => chartData.filter((d) => d.net < 0).length,
    [chartData]
  );

  // 3. Day-of-Week Spending Rhythm
  const weekdayData = useMemo(() => {
    const totals = new Array(7).fill(0);
    const counts = new Array(7).fill(0);

    filteredTransactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        const dayIdx = getDay(toDate(t.date));
        totals[dayIdx] += t.userShare ?? t.amount;
        counts[dayIdx] += 1;
      });

    // Order Mon -> Sun for natural reading
    const order = [1, 2, 3, 4, 5, 6, 0];
    const maxVal = Math.max(...totals, 1);

    return order.map((idx) => ({
      day: WEEKDAY_LABELS[idx],
      spend: totals[idx],
      count: counts[idx],
      isPeak: totals[idx] === maxVal && totals[idx] > 0,
      isWeekend: idx === 0 || idx === 6,
    }));
  }, [filteredTransactions]);

  const weekendVsWeekday = useMemo(() => {
    const weekendTotal = weekdayData
      .filter((d) => d.isWeekend)
      .reduce((s, d) => s + d.spend, 0);
    const weekdayTotal = weekdayData
      .filter((d) => !d.isWeekend)
      .reduce((s, d) => s + d.spend, 0);
    const weekendAvg = weekendTotal / 2;
    const weekdayAvg = weekdayTotal / 5;
    return { weekendAvg, weekdayAvg };
  }, [weekdayData]);

  // 4. Category Velocity Breakdown
  const categoryVelocity = useMemo(() => {
    const map = new Map<string, { amount: number; count: number }>();
    filteredTransactions
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        const name = t.category || "General";
        const curr = map.get(name) || { amount: 0, count: 0 };
        map.set(name, {
          amount: curr.amount + (t.userShare ?? t.amount),
          count: curr.count + 1,
        });
      });

    return Array.from(map.entries())
      .map(([name, info]) => ({
        name,
        amount: info.amount,
        count: info.count,
        avgPerTx: info.count > 0 ? info.amount / info.count : 0,
        pct: totalExpense > 0 ? Math.round((info.amount / totalExpense) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  }, [filteredTransactions, totalExpense]);

  const formatAxisValue = (v: number) => {
    const abs = Math.abs(v);
    const sign = v < 0 ? "−" : "";
    if (abs >= 100000) return `${sign}${(abs / 100000).toFixed(1)}L`;
    if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(0)}k`;
    return `${sign}${abs}`;
  };

  const CustomMainTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: Array<{ name: string; value: number; color: string; dataKey: string }>;
    label?: string;
  }) => {
    if (!active || !payload || payload.length === 0) return null;
    return (
      <div className="rounded-xl border border-border bg-surface/95 backdrop-blur-md p-3 card-shadow text-xs font-mono min-w-[170px]">
        <p className="font-semibold text-foreground pb-1.5 mb-1.5 border-b border-border">
          {label}
        </p>
        <div className="space-y-1">
          {payload.map((entry) => (
            <div
              key={entry.dataKey}
              className="flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-1.5 text-foreground-muted">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span>{entry.name}</span>
              </span>
              <span className="font-semibold text-foreground tabular-nums">
                {entry.value < 0 ? "−" : ""}
                {formatCurrency(Math.abs(entry.value), currency)}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const CustomWeekdayTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: Array<{ value: number; payload: { count: number } }>;
    label?: string;
  }) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0];
    return (
      <div className="rounded-xl border border-border bg-surface/95 backdrop-blur-md p-2.5 card-shadow text-xs font-mono">
        <p className="font-semibold text-foreground">{label}</p>
        <p className="text-negative font-bold tabular-nums mt-0.5">
          {formatCurrency(item.value, currency)}
        </p>
        <p className="text-[10px] text-foreground-muted mt-0.5">
          {item.payload.count} {item.payload.count === 1 ? "entry" : "entries"}
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[11px] font-mono uppercase text-foreground-muted hidden sm:inline shrink-0">
            Range
          </span>
          <div className="flex rounded-xl border border-border bg-surface-subtle p-1 text-xs font-mono shrink-0">
            {(
              [
                { id: "7d", label: "7D" },
                { id: "30d", label: "30D" },
                { id: "90d", label: "90D" },
                { id: "6m", label: "6M" },
                { id: "all", label: "All" },
              ] as { id: DateRangeType; label: string }[]
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleRangeChange(r.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${dateRange === r.id
                  ? "bg-surface text-foreground font-semibold shadow-xs"
                  : "text-foreground-muted hover:text-foreground"
                  }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <div className="flex rounded-xl border border-border bg-surface-subtle p-1 text-xs font-mono shrink-0">
            {(["day", "week", "month"] as GroupingType[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGrouping(g)}
                className={`px-2.5 py-1.5 rounded-lg capitalize transition-colors cursor-pointer ${grouping === g
                  ? "bg-surface text-foreground font-semibold shadow-xs"
                  : "text-foreground-muted hover:text-foreground"
                  }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Executive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <StatsCard
          title="Period Income"
          value={`+${formatCurrency(totalIncome, currency)}`}
          icon={ArrowUpRight}
          subtitle={`${spanDays}-day inflow`}
          type="income"
        />
        <StatsCard
          title="Period Spend"
          value={`−${formatCurrency(totalExpense, currency)}`}
          icon={ArrowDownRight}
          subtitle={`Avg ${formatCurrency(avgDailySpend, currency)} / day`}
          type="expense"
        />
        <StatsCard
          title="Net Cashflow"
          value={`${netCashflow >= 0 ? "+" : "−"}${formatCurrency(
            Math.abs(netCashflow),
            currency
          )}`}
          badge={totalIncome > 0 ? `${savingsRate}% saved` : undefined}
          badgeTone={savingsRate >= 0 ? "positive" : "negative"}
          icon={Flame}
          subtitle={netCashflow >= 0 ? "Net surplus" : "Net deficit"}
          type={netCashflow >= 0 ? "income" : "expense"}
        />
        <StatsCard
          title="Peak Spend"
          value={
            peakSpendBucket && peakSpendBucket.expense > 0
              ? formatCurrency(peakSpendBucket.expense, currency)
              : formatCurrency(0, currency)
          }
          icon={Zap}
          subtitle={
            peakSpendBucket && peakSpendBucket.expense > 0
              ? `Highest on ${peakSpendBucket.label}`
              : "No spend recorded"
          }
          type="neutral"
        />
      </div>

      {isLoading ? (
        <div className="h-80 rounded-2xl border border-border bg-surface animate-pulse" />
      ) : chartData.length === 0 ? (
        <EmptyState
          title="No Trends Data in Selected Period"
          description="Record entries in the AI Register to unlock cashflow trajectories, balance curves, and spending rhythm insights."
          actionText="Open AI Register"
          actionHref="/chat"
        />
      ) : (
        <>
          {/* Primary Multi-Mode Trajectory Chart */}
          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-6 card-shadow space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3.5">
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-accent" />
                  <span>
                    {chartMode === "cashflow"
                      ? "Income vs. Spend & Net Cashflow"
                      : chartMode === "cumulative"
                        ? "Cumulative Balance Trajectory"
                        : "Cashflow Volume Overlay"}
                  </span>
                </h2>
                <p className="text-xs text-foreground-muted mt-0.5">
                  {chartMode === "cashflow"
                    ? "Compare period inflows and outflows alongside your net movement"
                    : chartMode === "cumulative"
                      ? "Running net wealth change across the selected window"
                      : "Smoothed inflow and outflow momentum over time"}
                </p>
              </div>

              {/* Chart Mode Switcher */}
              <div className="flex rounded-xl border border-border bg-surface-subtle p-1 text-xs font-mono self-start sm:self-auto">
                {(
                  [
                    { id: "cashflow", label: "Cashflow", icon: BarChart3 },
                    { id: "cumulative", label: "Balance Curve", icon: TrendingUp },
                    { id: "flow", label: "Flow Area", icon: Layers },
                  ] as { id: ChartMode; label: string; icon: React.ElementType }[]
                ).map((m) => {
                  const Icon = m.icon;
                  const active = chartMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setChartMode(m.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${active
                        ? "bg-surface text-foreground font-semibold shadow-xs"
                        : "text-foreground-muted hover:text-foreground"
                        }`}
                    >
                      <Icon className={`h-3.5 w-3.5 ${active ? "text-accent" : ""}`} />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-72 sm:h-80 w-full pt-1">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === "cashflow" ? (
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: -14, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="currentColor"
                      opacity={0.08}
                    />
                    <XAxis
                      dataKey="label"
                      stroke="currentColor"
                      opacity={0.55}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="currentColor"
                      opacity={0.55}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={formatAxisValue}
                    />
                    <ReferenceLine y={0} stroke="currentColor" opacity={0.18} />
                    <Tooltip content={<CustomMainTooltip />} />
                    <Bar
                      dataKey="income"
                      name="Income"
                      fill="#15803D"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={24}
                    />
                    <Bar
                      dataKey="expense"
                      name="Spend"
                      fill="#D9483B"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={24}
                    />
                    <Line
                      type="monotone"
                      dataKey="net"
                      name="Net Flow"
                      stroke="#2563EB"
                      strokeWidth={2.25}
                      dot={{ r: 2.5, fill: "#2563EB" }}
                      activeDot={{ r: 5 }}
                    />
                  </ComposedChart>
                ) : chartMode === "cumulative" ? (
                  <AreaChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: -14, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="cumulGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor={netCashflow >= 0 ? "#15803D" : "#D9483B"}
                          stopOpacity={0.32}
                        />
                        <stop
                          offset="95%"
                          stopColor={netCashflow >= 0 ? "#15803D" : "#D9483B"}
                          stopOpacity={0.0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="currentColor"
                      opacity={0.08}
                    />
                    <XAxis
                      dataKey="label"
                      stroke="currentColor"
                      opacity={0.55}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="currentColor"
                      opacity={0.55}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={formatAxisValue}
                    />
                    <ReferenceLine
                      y={0}
                      stroke="currentColor"
                      strokeDasharray="4 4"
                      opacity={0.25}
                    />
                    <Tooltip content={<CustomMainTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="cumulative"
                      name="Cumulative Net"
                      stroke={netCashflow >= 0 ? "#15803D" : "#D9483B"}
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#cumulGrad)"
                    />
                  </AreaChart>
                ) : (
                  <AreaChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: -14, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="incomeGradV2" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#15803D" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#15803D" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="expenseGradV2" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D9483B" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#D9483B" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="currentColor"
                      opacity={0.08}
                    />
                    <XAxis
                      dataKey="label"
                      stroke="currentColor"
                      opacity={0.55}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="currentColor"
                      opacity={0.55}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={formatAxisValue}
                    />
                    <Tooltip content={<CustomMainTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="income"
                      name="Income"
                      stroke="#15803D"
                      strokeWidth={2.2}
                      fillOpacity={1}
                      fill="url(#incomeGradV2)"
                    />
                    <Area
                      type="monotone"
                      dataKey="expense"
                      name="Spend"
                      stroke="#D9483B"
                      strokeWidth={2.2}
                      fillOpacity={1}
                      fill="url(#expenseGradV2)"
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>

            {/* Clean Inline Legend & Cashflow Rhythm Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border text-[11px] font-mono text-foreground-muted">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#15803D]" />
                  <span>Income</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#D9483B]" />
                  <span>Spend</span>
                </span>
                {chartMode === "cashflow" && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-3.5 bg-[#2563EB] rounded-full" />
                    <span>Net Flow</span>
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-positive">{surplusIntervals} surplus</span>
                <span>·</span>
                <span className="text-negative">{deficitIntervals} deficit</span>
              </div>
            </div>
          </div>

          {/* Secondary 2-Column Analytical Insights Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            {/* Sub-Chart 1: Spending Rhythm by Day of Week */}
            <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 card-shadow flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-accent" />
                    <span>Day-of-Week Spending Rhythm</span>
                  </h3>
                  <p className="text-xs text-foreground-muted mt-0.5">
                    Identifies which days drive your biggest outflows
                  </p>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-border bg-surface-subtle text-foreground-muted shrink-0">
                  {weekendVsWeekday.weekendAvg > weekendVsWeekday.weekdayAvg
                    ? "Weekend heavy"
                    : "Weekday heavy"}
                </span>
              </div>

              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={weekdayData}
                    margin={{ top: 8, right: 4, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="currentColor"
                      opacity={0.07}
                    />
                    <XAxis
                      dataKey="day"
                      stroke="currentColor"
                      opacity={0.6}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="currentColor"
                      opacity={0.5}
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={formatAxisValue}
                    />
                    <Tooltip
                      content={<CustomWeekdayTooltip />}
                      cursor={{ fill: "currentColor", opacity: 0.05 }}
                    />
                    <Bar dataKey="spend" radius={[6, 6, 0, 0]} maxBarSize={32}>
                      {weekdayData.map((entry) => (
                        <Cell
                          key={entry.day}
                          fill={entry.isPeak ? "#D9483B" : "#475569"}
                          fillOpacity={entry.isPeak ? 0.95 : 0.45}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-border text-xs font-mono">
                <div className="rounded-xl bg-surface-subtle/60 px-3 py-2">
                  <span className="text-[10px] text-foreground-muted block">
                    Weekday Avg
                  </span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatCurrency(weekendVsWeekday.weekdayAvg, currency)}
                  </span>
                </div>
                <div className="rounded-xl bg-surface-subtle/60 px-3 py-2">
                  <span className="text-[10px] text-foreground-muted block">
                    Weekend Avg
                  </span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatCurrency(weekendVsWeekday.weekendAvg, currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* Sub-Chart 2: Category Velocity & Burn Rate */}
            <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 card-shadow flex flex-col justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Category Spend Velocity
                </h3>
                <p className="text-xs text-foreground-muted mt-0.5">
                  Top spend drivers & average ticket size in this period
                </p>
              </div>

              <div className="space-y-3.5 flex-1">
                {categoryVelocity.length === 0 ? (
                  <p className="text-xs text-foreground-muted py-8 text-center">
                    No expenses in this period
                  </p>
                ) : (
                  categoryVelocity.map((cat) => {
                    const color =
                      CATEGORY_COLORS[cat.name] || DEFAULT_CATEGORY_COLOR;
                    return (
                      <div key={cat.name} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: color }}
                            />
                            <span className="font-medium text-foreground truncate">
                              {cat.name}
                            </span>
                            <span className="text-[10px] font-mono text-foreground-subtle shrink-0">
                              ({cat.count}x · avg {formatCurrency(cat.avgPerTx, currency)})
                            </span>
                          </div>
                          <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                            <span className="text-[10px] text-foreground-muted">
                              {cat.pct}%
                            </span>
                            <span className="font-semibold text-foreground">
                              {formatCurrency(cat.amount, currency)}
                            </span>
                          </div>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.max(4, cat.pct)}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-border text-[11px] font-mono text-foreground-muted">
                <span>Est. 30-day run rate</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {formatCurrency(avgDailySpend * 30, currency)} / mo
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}