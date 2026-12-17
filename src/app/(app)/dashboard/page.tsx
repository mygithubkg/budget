"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useTransactions, useDeleteTransaction } from "@/hooks/useTransactions";
import { useFriends } from "@/hooks/useFriends";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { TrendsView } from "@/components/dashboard/TrendsView";
import { CategoriesView } from "@/components/dashboard/CategoriesView";
import { MarketsView } from "@/components/dashboard/MarketsView";
import {
  ArrowDownRight,
  ArrowUpRight,
  ArrowRight,
  PiggyBank,
  Users,
  Trash2,
  LayoutDashboard,
  TrendingUp,
  PieChart as PieChartIcon,
  Activity,
  Sparkles,
  CornerDownLeft,
  Download,
  ChevronRight,
} from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { CATEGORY_COLORS, DEFAULT_CATEGORY_COLOR } from "@/lib/constants";
import { format, isSameMonth, subMonths } from "date-fns";
import { toast } from "sonner";

export const dynamic = "force-dynamic";

const AI_QUICK_PROMPTS = [
  "Coffee 250",
  "Split dinner 1200 with friend",
  "Salary 50000",
];

function toDate(value: unknown): Date {
  if (value instanceof Date) return value;
  if (value && typeof (value as { toDate?: () => Date }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate();
  }
  return new Date(value as string | number);
}

export default function DashboardPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";

  const { userProfile } = useAuth();
  const { data: transactions = [], isLoading: isTransLoading } = useTransactions();
  const { data: friends = [], isLoading: isFriendsLoading } = useFriends();
  const deleteMutation = useDeleteTransaction();

  const [aiDraft, setAiDraft] = useState("");

  const currency = userProfile?.currency || "INR";
  const now = useMemo(() => new Date(), []);
  const lastMonth = useMemo(() => subMonths(now, 1), [now]);

  const totalIncomeAllTime = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  const totalExpenseAllTime = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + (t.userShare ?? t.amount), 0),
    [transactions]
  );

  const currentTotalBalance = totalIncomeAllTime - totalExpenseAllTime;

  const thisMonthTrans = useMemo(
    () => transactions.filter((t) => isSameMonth(toDate(t.date), now)),
    [transactions, now]
  );

  const thisMonthIncome = useMemo(
    () =>
      thisMonthTrans
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0),
    [thisMonthTrans]
  );

  const thisMonthExpense = useMemo(
    () =>
      thisMonthTrans
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + (t.userShare ?? t.amount), 0),
    [thisMonthTrans]
  );

  const thisMonthNet = thisMonthIncome - thisMonthExpense;

  const lastMonthTrans = useMemo(
    () => transactions.filter((t) => isSameMonth(toDate(t.date), lastMonth)),
    [transactions, lastMonth]
  );

  const lastMonthExpense = useMemo(
    () =>
      lastMonthTrans
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + (t.userShare ?? t.amount), 0),
    [lastMonthTrans]
  );

  const spendDeltaPct =
    lastMonthExpense > 0
      ? Math.round(((thisMonthExpense - lastMonthExpense) / lastMonthExpense) * 100)
      : null;

  const spendToIncomeRatio =
    thisMonthIncome > 0
      ? Math.round((thisMonthExpense / thisMonthIncome) * 100)
      : thisMonthExpense > 0
        ? 100
        : 0;

  const savingsRate =
    thisMonthIncome > 0
      ? Math.round(((thisMonthIncome - thisMonthExpense) / thisMonthIncome) * 100)
      : 0;

  const friendsNet = useMemo(
    () => friends.reduce((acc, f) => acc + (f.balance || 0), 0),
    [friends]
  );

  const topCategoriesThisMonth = useMemo(() => {
    const map = new Map<string, number>();
    thisMonthTrans
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        const cat = t.category || "General";
        map.set(cat, (map.get(cat) || 0) + (t.userShare ?? t.amount));
      });
    return Array.from(map.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        pct: thisMonthExpense > 0 ? Math.round((amount / thisMonthExpense) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 4);
  }, [thisMonthTrans, thisMonthExpense]);

  const recentFiveEntries = useMemo(() => transactions.slice(0, 5), [transactions]);

  const handleDelete = async (t: (typeof transactions)[number]) => {
    if (confirm(`Delete transaction "${t.description}"?`)) {
      try {
        await deleteMutation.mutateAsync(t);
        toast.success("Transaction deleted");
      } catch {
        toast.error("Failed to delete transaction");
      }
    }
  };

  const handleAiQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = aiDraft.trim();
    if (trimmed) {
      router.push(`/chat?prefill=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/chat");
    }
  };

  const handleQuickPromptClick = (prompt: string) => {
    router.push(`/chat?prefill=${encodeURIComponent(prompt)}`);
  };

  const isLoading = isTransLoading || isFriendsLoading;

  const handleTabChange = (tabKey: string) => {
    router.replace(`/dashboard?tab=${tabKey}`, { scroll: false });
  };

  const tabCards = [
    {
      id: "overview",
      label: "Overview",
      subtitle: "Balance & activity",
      icon: LayoutDashboard,
      iconBg: "bg-slate-900/10 dark:bg-slate-200/15 text-foreground",
      activeSurface: "bg-surface border-accent/70",
    },
    {
      id: "trends",
      label: "Trends",
      subtitle: "Spending over time",
      icon: TrendingUp,
      iconBg: "bg-positive-soft text-positive",
      activeSurface: "bg-surface border-positive/70",
    },
    {
      id: "categories",
      label: "Categories",
      subtitle: "Where money goes",
      icon: PieChartIcon,
      iconBg: "bg-accent-soft text-accent",
      activeSurface: "bg-surface border-accent/70",
    },
    {
      id: "markets",
      label: "Markets",
      subtitle: "Indices & news",
      icon: Activity,
      iconBg: "bg-info-soft text-info",
      activeSurface: "bg-surface border-info/70",
    },
  ];

  return (
    <div className="flex-1 space-y-5 px-3.5 py-4 sm:p-6 lg:p-8 max-w-6xl mx-auto text-foreground">
      {/* 3D Section Selector Cards (2x2 mobile, 4-col desktop) */}
      <div className="space-y-3">
        <div
          role="tablist"
          aria-label="Dashboard Sections"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
        >
          {tabCards.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`group relative text-left rounded-2xl border p-3.5 sm:p-4 cursor-pointer overflow-hidden ${
                  isActive
                    ? `${tab.activeSurface} tab-card-3d-active`
                    : "bg-surface/90 border-border hover:bg-surface tab-card-3d"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border border-border/60 shrink-0 transition-transform duration-150 group-hover:scale-105 ${tab.iconBg}`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                  </div>
                  <span
                    className={`h-2 w-2 rounded-full transition-opacity ${
                      isActive ? "bg-accent opacity-100" : "bg-border opacity-40"
                    }`}
                  />
                </div>
                <div className="mt-3">
                  <div className="text-xs sm:text-sm font-semibold text-foreground leading-tight">
                    {tab.label}
                  </div>
                  <div className="text-[11px] text-foreground-muted mt-0.5 truncate">
                    {tab.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Utility Row: Period + Export */}
        <div className="hidden sm:flex items-center justify-end gap-2 text-xs font-mono text-foreground-muted">
          <Link
            href="/dashboard/export"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-foreground-muted hover:text-foreground transition-colors"
            title="Export Statements"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export</span>
          </Link>
          <span className="px-2.5 py-1.5 rounded-lg bg-surface border border-border font-semibold text-foreground">
            {format(now, "MMMM yyyy")}
          </span>
        </div>
      </div>

      {activeTab === "trends" ? (
        <TrendsView />
      ) : activeTab === "categories" ? (
        <CategoriesView />
      ) : activeTab === "markets" ? (
        <MarketsView />
      ) : (
        /* OVERVIEW */
        <div className="space-y-5">
          {/* Row 1: Current Balance + AI Quick Bar (7 cols) | This Month Summary (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* Hero Balance & Quick Add */}
            <div className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow desktop-card-hover flex flex-col justify-between gap-5">
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full blur-3xl opacity-[0.08] ${
                  currentTotalBalance >= 0 ? "bg-positive" : "bg-negative"
                }`}
              />

              <div className="relative space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground-muted">
                      Current Balance
                    </span>
                    <span className="hidden sm:inline-block h-1 w-1 rounded-full bg-border-strong" />
                    <span className="hidden sm:inline text-[11px] text-foreground-subtle">
                      {userProfile?.displayName || "Personal Account"}
                    </span>
                  </div>

                  <span
                    className={`font-mono text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full border ${
                      currentTotalBalance >= 0
                        ? "border-positive/25 bg-positive-soft text-positive"
                        : "border-negative/25 bg-negative-soft text-negative"
                    }`}
                  >
                    {currentTotalBalance >= 0 ? "Positive" : "Negative"}
                  </span>
                </div>

                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span
                    className={`font-mono font-bold tracking-tight text-3xl sm:text-[42px] leading-none tabular-nums ${
                      currentTotalBalance >= 0 ? "text-foreground" : "text-negative"
                    }`}
                  >
                    {currentTotalBalance >= 0 ? "+" : "−"}
                    {formatCurrency(Math.abs(currentTotalBalance), currency)}
                  </span>
                </div>

                <p className="text-xs text-foreground-muted">
                  Total across {transactions.length}{" "}
                  {transactions.length === 1 ? "transaction" : "transactions"}
                </p>
              </div>

              {/* Quick AI Command Bar */}
              <div className="relative space-y-2.5 pt-1">
                <form
                  onSubmit={handleAiQuickSubmit}
                  className="group relative flex items-center rounded-xl border border-border-strong/70 bg-surface-subtle/70 focus-within:bg-surface focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15 transition-all"
                >
                  <div className="pl-3.5 pr-2 text-accent shrink-0">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    value={aiDraft}
                    onChange={(e) => setAiDraft(e.target.value)}
                    placeholder="Add an expense or income (e.g. Paid 250 for coffee)..."
                    aria-label="Quick add with AI Chat"
                    className="w-full bg-transparent py-3 pr-2 text-xs sm:text-sm text-foreground placeholder:text-foreground-subtle focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="m-1.5 inline-flex items-center gap-1.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground px-3 h-8 text-[11px] font-semibold transition-all shadow-xs active:scale-[0.98] shrink-0 cursor-pointer"
                    aria-label="Add with AI"
                  >
                    <span className="hidden sm:inline">Add</span>
                    <CornerDownLeft className="h-3.5 w-3.5" />
                  </button>
                </form>

                {/* Natural Examples */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-foreground-subtle shrink-0 mr-0.5">
                    Examples:
                  </span>
                  {AI_QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleQuickPromptClick(prompt)}
                      className="text-[11px] px-2.5 py-1 rounded-lg border border-border bg-surface-subtle/50 hover:bg-surface-subtle hover:border-border-strong text-foreground-muted hover:text-foreground transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* This Month Summary Card */}
            <div className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow desktop-card-hover flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground-muted block">
                    This Month
                  </span>
                  <span className="text-xs text-foreground-subtle">
                    {format(now, "MMMM yyyy")}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleTabChange("trends")}
                  className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-accent hover:underline cursor-pointer"
                >
                  <span>See Trends</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-surface-subtle/60 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-mono text-foreground-muted">
                      Income
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-positive-soft text-positive">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="font-mono text-lg sm:text-xl font-bold text-positive tabular-nums truncate">
                    +{formatCurrency(thisMonthIncome, currency)}
                  </div>
                  <div className="text-[10px] font-mono text-foreground-subtle truncate">
                    Money earned
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-surface-subtle/60 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-mono text-foreground-muted">
                      Expenses
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-negative-soft text-negative">
                      <ArrowDownRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="font-mono text-lg sm:text-xl font-bold text-negative tabular-nums truncate">
                    −{formatCurrency(thisMonthExpense, currency)}
                  </div>
                  <div className="text-[10px] font-mono text-foreground-subtle truncate">
                    {spendDeltaPct !== null ? (
                      <span
                        className={
                          spendDeltaPct > 0 ? "text-negative" : "text-positive"
                        }
                      >
                        {spendDeltaPct >= 0 ? `+${spendDeltaPct}%` : `${spendDeltaPct}%`} vs last month
                      </span>
                    ) : (
                      "Money spent"
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-foreground-muted">
                    {thisMonthIncome > 0
                      ? `${Math.min(spendToIncomeRatio, 999)}% of income spent`
                      : "Add income to track budget"}
                  </span>
                  <span
                    className={`font-semibold tabular-nums ${
                      thisMonthNet >= 0 ? "text-positive" : "text-negative"
                    }`}
                  >
                    {thisMonthNet >= 0 ? "Saved +" : "Overspent −"}
                    {formatCurrency(Math.abs(thisMonthNet), currency)}
                  </span>
                </div>

                <div className="h-2 w-full rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      spendToIncomeRatio > 90
                        ? "bg-negative"
                        : spendToIncomeRatio > 70
                          ? "bg-warning"
                          : "bg-positive"
                    }`}
                    style={{ width: `${Math.min(100, spendToIncomeRatio)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Savings Rate + Friends Balance + Top Spending */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            <StatsCard
              title="Savings Rate"
              value={`${savingsRate}%`}
              badge={
                thisMonthIncome > 0
                  ? savingsRate >= 20
                    ? "On Track"
                    : savingsRate > 0
                      ? "Fair"
                      : "Overspent"
                  : undefined
              }
              badgeTone={
                savingsRate >= 20
                  ? "positive"
                  : savingsRate > 0
                    ? "neutral"
                    : "negative"
              }
              progress={thisMonthIncome > 0 ? Math.max(0, savingsRate) : 0}
              subtitle={
                thisMonthIncome > 0
                  ? `${savingsRate}% of this month's income saved`
                  : "Add income to track savings"
              }
              icon={PiggyBank}
              type={savingsRate > 0 ? "income" : savingsRate < 0 ? "expense" : "neutral"}
            />

            <Link href="/dashboard/friends" className="block group">
              <StatsCard
                title="Friends Balance"
                value={`${friendsNet >= 0 ? "+" : "−"}${formatCurrency(
                  Math.abs(friendsNet),
                  currency
                )}`}
                badge={
                  friendsNet > 0
                    ? "Owed to you"
                    : friendsNet < 0
                      ? "You owe"
                      : "All settled"
                }
                badgeTone={
                  friendsNet > 0
                    ? "positive"
                    : friendsNet < 0
                      ? "negative"
                      : "neutral"
                }
                subtitle={
                  friends.length > 0
                    ? `Across ${friends.length} ${friends.length === 1 ? "friend" : "friends"}`
                    : "Split bills easily in AI Chat"
                }
                icon={Users}
                type={
                  friendsNet > 0
                    ? "income"
                    : friendsNet < 0
                      ? "expense"
                      : "neutral"
                }
                className="h-full"
              />
            </Link>

            <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 card-shadow desktop-card-hover flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground-muted">
                  Top Spending
                </span>
                <button
                  type="button"
                  onClick={() => handleTabChange("categories")}
                  className="text-[11px] font-mono font-semibold text-accent hover:underline cursor-pointer"
                >
                  See all
                </button>
              </div>

              <div className="space-y-2.5">
                {topCategoriesThisMonth.map((cat) => {
                  const color = CATEGORY_COLORS[cat.name] || DEFAULT_CATEGORY_COLOR;
                  return (
                    <div key={cat.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          <span className="text-foreground truncate font-medium">
                            {cat.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                          <span className="text-[10px] text-foreground-subtle">
                            {cat.pct}%
                          </span>
                          <span className="font-semibold text-foreground">
                            {formatCurrency(cat.amount, currency)}
                          </span>
                        </div>
                      </div>
                      <div className="h-1 w-full rounded-full bg-surface-subtle overflow-hidden">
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
                })}
                {topCategoriesThisMonth.length === 0 && (
                  <p className="text-xs text-foreground-muted py-3">
                    No expenses recorded this month yet
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Row 3: Recent Transactions (Latest 5 + See All) */}
          <div className="rounded-2xl border border-border bg-surface card-shadow overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-foreground">
                  Recent Transactions
                </h2>
                <p className="text-xs text-foreground-muted mt-0.5">
                  Latest 5 transactions · {transactions.length} total
                </p>
              </div>
              <Link
                href="/dashboard/entries"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-subtle hover:bg-surface-hover px-3.5 h-9 text-xs font-mono font-semibold text-foreground transition-colors shrink-0"
              >
                <span>See All</span>
                <ArrowRight className="h-3.5 w-3.5 text-accent" />
              </Link>
            </div>

            {isLoading ? (
              <div className="p-8 text-center text-xs font-mono text-foreground-muted animate-pulse">
                Loading transactions...
              </div>
            ) : recentFiveEntries.length === 0 ? (
              <div className="p-4 sm:p-6">
                <EmptyState
                  title="No transactions yet"
                  description="Type an expense in the box above or open AI Chat to add your first entry."
                  actionText="Open AI Chat"
                  actionHref="/chat"
                />
              </div>
            ) : (
              <>
                {/* Mobile Card List (<640px) */}
                <div className="divide-y divide-border sm:hidden">
                  {recentFiveEntries.map((t) => {
                    const isExpense = t.type === "expense";
                    const effectiveAmount = t.userShare ?? t.amount;
                    const dateObj = toDate(t.date);
                    const dotColor =
                      CATEGORY_COLORS[t.category || "General"] ||
                      DEFAULT_CATEGORY_COLOR;

                    return (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-3 px-4 py-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: dotColor }}
                          />
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <p className="text-sm font-medium text-foreground truncate">
                                {t.description}
                              </p>
                              {t.splits && t.splits.length > 0 && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-info-soft text-info shrink-0">
                                  Split
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] font-mono text-foreground-muted">
                              <span>{format(dateObj, "MMM dd")}</span>
                              <span>·</span>
                              <span className="truncate">
                                {t.category || "General"}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`font-mono text-sm font-bold tabular-nums ${
                              isExpense ? "text-negative" : "text-positive"
                            }`}
                          >
                            {isExpense ? "−" : "+"}
                            {formatCurrency(effectiveAmount, currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDelete(t)}
                            className="h-8 w-8 flex items-center justify-center rounded-lg text-foreground-subtle hover:text-negative hover:bg-negative-soft transition-colors cursor-pointer"
                            aria-label={`Delete ${t.description}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table (>=640px) */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-left font-mono text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border text-foreground-muted text-[10px] uppercase tracking-wider bg-surface-subtle/60">
                        <th className="py-3 px-5 font-semibold">Date</th>
                        <th className="py-3 px-5 font-semibold">Description</th>
                        <th className="py-3 px-5 font-semibold">Category</th>
                        <th className="py-3 px-5 font-semibold text-right">Amount</th>
                        <th className="py-3 px-5 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {recentFiveEntries.map((t) => {
                        const isExpense = t.type === "expense";
                        const effectiveAmount = t.userShare ?? t.amount;
                        const dateObj = toDate(t.date);

                        return (
                          <tr key={t.id} className="desktop-row-hover group">
                            <td className="py-3.5 px-5 text-foreground-muted whitespace-nowrap">
                              {format(dateObj, "MMM dd, yyyy")}
                            </td>
                            <td className="py-3.5 px-5 font-medium text-foreground font-sans">
                              <span>{t.description}</span>
                              {t.splits && t.splits.length > 0 && (
                                <span className="ml-2 text-[10px] font-mono font-semibold text-info border border-info/25 px-2 py-0.5 rounded-full bg-info-soft">
                                  Split
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-5">
                              <span className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg border border-border bg-surface-subtle text-foreground-muted font-medium">
                                <span
                                  className="h-1.5 w-1.5 rounded-full shrink-0"
                                  style={{
                                    backgroundColor:
                                      CATEGORY_COLORS[t.category || "General"] ||
                                      DEFAULT_CATEGORY_COLOR,
                                  }}
                                />
                                <span>{t.category || "General"}</span>
                              </span>
                            </td>
                            <td
                              className={`py-3.5 px-5 text-right font-bold whitespace-nowrap tabular-nums ${
                                isExpense ? "text-negative" : "text-positive"
                              }`}
                            >
                              {isExpense ? "−" : "+"}
                              {formatCurrency(effectiveAmount, currency)}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                type="button"
                                onClick={() => handleDelete(t)}
                                className="text-foreground-subtle hover:text-negative transition-colors p-1.5 rounded-lg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-negative-soft cursor-pointer"
                                title="Delete transaction"
                                aria-label={`Delete ${t.description}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Footer Strip linking to Full Entries Page */}
                <div className="px-4 sm:px-5 py-3 border-t border-border bg-surface-subtle/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[11px] text-foreground-muted">
                    Showing {recentFiveEntries.length} of {transactions.length} transactions
                  </span>
                  <Link
                    href="/dashboard/entries"
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-accent hover:underline"
                  >
                    <span>View all transactions</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
