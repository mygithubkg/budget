"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  useTransactions,
  useAddTransaction,
  useDeleteTransaction,
} from "@/hooks/useTransactions";
import { useFriends } from "@/hooks/useFriends";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { TrendsView } from "@/components/dashboard/TrendsView";
import { CategoriesView } from "@/components/dashboard/CategoriesView";
import { MarketsView } from "@/components/dashboard/MarketsView";
import { Skeleton } from "@/components/ui/skeleton";
import { classifyTxNature } from "@/lib/transactions/nature";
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
  AlertCircle,
  RotateCcw,
  Target,
} from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { CATEGORY_COLORS, DEFAULT_CATEGORY_COLOR } from "@/lib/constants";
import {
  endOfDay,
  format,
  getDaysInMonth,
  isSameMonth,
  subMonths,
} from "date-fns";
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

  const { user, userProfile } = useAuth();
  const {
    data: transactions = [],
    isLoading: isTransLoading,
    isError: isTransError,
    refetch: refetchTrans,
  } = useTransactions();
  const { data: friends = [], isLoading: isFriendsLoading } = useFriends();
  const addMutation = useAddTransaction();
  const deleteMutation = useDeleteTransaction();

  const [aiDraft, setAiDraft] = useState("");
  const [monthlySpendTarget, setMonthlySpendTarget] = useState<number | null>(null);
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetDraft, setTargetDraft] = useState("");

  useEffect(() => {
    if (!user?.uid) return;
    try {
      const saved = localStorage.getItem(`finchat:spend-target:${user.uid}`);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed > 0) {
          setMonthlySpendTarget(parsed);
        }
      }
    } catch {
      // Ignore storage read errors in restricted contexts
    }
  }, [user?.uid]);

  const handleSaveTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(targetDraft);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toast.error("Enter a positive monthly spend target");
      return;
    }
    setMonthlySpendTarget(parsed);
    setEditingTarget(false);
    if (user?.uid) {
      try {
        localStorage.setItem(`finchat:spend-target:${user.uid}`, String(parsed));
      } catch {
        // Ignore storage errors
      }
    }
    toast.success("Monthly spend target saved");
  };

  const handleClearTarget = () => {
    setMonthlySpendTarget(null);
    setTargetDraft("");
    setEditingTarget(false);
    if (user?.uid) {
      try {
        localStorage.removeItem(`finchat:spend-target:${user.uid}`);
      } catch {
        // Ignore storage errors
      }
    }
    toast.success("Monthly spend target cleared");
  };

  const currency = userProfile?.currency || "INR";
  const now = useMemo(() => new Date(), []);
  const lastMonth = useMemo(() => subMonths(now, 1), [now]);
  const lastMonthCutoff = useMemo(
    () =>
      endOfDay(
        new Date(
          lastMonth.getFullYear(),
          lastMonth.getMonth(),
          Math.min(now.getDate(), getDaysInMonth(lastMonth))
        )
      ),
    [lastMonth, now]
  );

  const totalIncomeAllTime = useMemo(
    () =>
      transactions
        .filter((t) => classifyTxNature(t) === "income")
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
        .filter((t) => classifyTxNature(t) === "income")
        .reduce((sum, t) => sum + t.amount, 0),
    [thisMonthTrans]
  );

  const thisMonthExpense = useMemo(
    () =>
      thisMonthTrans
        .filter((t) => classifyTxNature(t) === "spend")
        .reduce((sum, t) => sum + (t.userShare ?? t.amount), 0),
    [thisMonthTrans]
  );

  const thisMonthTransfers = useMemo(
    () =>
      thisMonthTrans
        .filter((t) => classifyTxNature(t) === "transfer")
        .reduce((sum, t) => sum + (t.userShare ?? t.amount), 0),
    [thisMonthTrans]
  );

  const thisMonthNet = thisMonthIncome - thisMonthExpense;

  const lastMonthMtdExpense = useMemo(
    () =>
      transactions
        .filter((t) => {
          const d = toDate(t.date);
          return (
            isSameMonth(d, lastMonth) &&
            d <= lastMonthCutoff &&
            classifyTxNature(t) === "spend"
          );
        })
        .reduce((sum, t) => sum + (t.userShare ?? t.amount), 0),
    [transactions, lastMonth, lastMonthCutoff]
  );

  const spendDeltaPct =
    lastMonthMtdExpense > 0
      ? Math.round(
        ((thisMonthExpense - lastMonthMtdExpense) / lastMonthMtdExpense) * 100
      )
      : null;

  const budgetDenominator =
    monthlySpendTarget && monthlySpendTarget > 0
      ? monthlySpendTarget
      : thisMonthIncome;

  const spendToIncomeRatio =
    budgetDenominator > 0
      ? Math.round((thisMonthExpense / budgetDenominator) * 100)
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
      .filter((t) => classifyTxNature(t) === "spend")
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
    try {
      await deleteMutation.mutateAsync(t);
      toast("Transaction deleted", {
        description: t.description,
        duration: 8000,
        action: {
          label: "Undo",
          onClick: async () => {
            try {
              await addMutation.mutateAsync({
                groupId: t.groupId,
                type: t.type,
                nature: t.nature,
                amount: t.amount,
                userShare: t.userShare ?? t.amount,
                description: t.description,
                category: t.category,
                date: toDate(t.date),
                rawInput: t.rawInput || t.description,
                source: t.source || "manual",
                splits: t.splits?.map((s) => ({
                  friendId: s.friendId,
                  friendName: s.friendName,
                  amount: s.amount,
                  direction: s.direction,
                })),
              });
              toast.success("Transaction restored");
            } catch {
              toast.error("Failed to restore transaction");
            }
          },
        },
      });
    } catch {
      toast.error("Failed to delete transaction");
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
                className={`group relative text-left rounded-2xl border p-3.5 sm:p-4 cursor-pointer overflow-hidden ${isActive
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
                    className={`h-2 w-2 rounded-full transition-opacity ${isActive ? "bg-accent opacity-100" : "bg-border opacity-40"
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
        <div className="flex items-center justify-between sm:justify-end gap-2 text-xs font-mono text-foreground-muted">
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
          {isTransError && (
            <div className="rounded-xl border border-negative/30 bg-negative-soft px-4 py-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-negative font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Could not load your latest ledger entries.</span>
              </div>
              <button
                type="button"
                onClick={() => refetchTrans()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-negative/30 bg-surface text-foreground font-mono font-semibold hover:bg-surface-subtle cursor-pointer shrink-0"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Row 1: Current Balance + AI Quick Bar (7 cols) | This Month Summary (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* Hero Balance & Quick Add */}
            <div className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow desktop-card-hover flex flex-col justify-between gap-5">
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full blur-3xl opacity-[0.08] ${currentTotalBalance >= 0 ? "bg-positive" : "bg-negative"
                  }`}
              />

              <div className="relative space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground-muted">
                      Current Balance
                    </span>
                    <span className="hidden sm:inline-block h-1 w-1 rounded-full bg-border-strong" />
                    <span className="hidden sm:inline text-[11px] text-foreground-muted">
                      {userProfile?.displayName || "Personal Account"}
                    </span>
                  </div>

                  {isTransLoading ? (
                    <Skeleton className="h-5 w-16 rounded-full" />
                  ) : (
                    <span
                      className={`font-mono text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full border ${currentTotalBalance >= 0
                        ? "border-positive/25 bg-positive-soft text-positive"
                        : "border-negative/25 bg-negative-soft text-negative"
                        }`}
                    >
                      {currentTotalBalance >= 0 ? "Positive" : "Negative"}
                    </span>
                  )}
                </div>

                {isTransLoading ? (
                  <div className="space-y-2 py-0.5">
                    <Skeleton className="h-10 w-48" />
                    <Skeleton className="h-3.5 w-36" />
                  </div>
                ) : (
                  <>
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <span
                        className={`font-mono font-bold tracking-tight text-3xl sm:text-[42px] leading-none tabular-nums ${currentTotalBalance >= 0 ? "text-foreground" : "text-negative"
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
                  </>
                )}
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
                    className="w-full bg-transparent py-3 pr-2 text-xs sm:text-sm text-foreground placeholder:text-foreground-muted rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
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
                  <span className="text-[10px] font-mono uppercase tracking-wider text-foreground-muted shrink-0 mr-0.5">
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
                  <span className="text-xs text-foreground-muted">
                    {format(now, "MMMM yyyy")}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setTargetDraft(
                        monthlySpendTarget ? String(monthlySpendTarget) : ""
                      );
                      setEditingTarget((prev) => !prev);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-foreground-muted hover:text-foreground cursor-pointer"
                    title="Set monthly spend target"
                  >
                    <Target className="h-3.5 w-3.5 text-accent" />
                    <span>
                      {monthlySpendTarget ? "Edit target" : "Set target"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabChange("trends")}
                    className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-accent hover:underline cursor-pointer"
                  >
                    <span>See Trends</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {editingTarget && (
                <form
                  onSubmit={handleSaveTarget}
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface-subtle/60 p-2.5"
                >
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={targetDraft}
                    onChange={(e) => setTargetDraft(e.target.value)}
                    placeholder="Monthly spend target"
                    aria-label="Monthly spend target amount"
                    className="flex-1 min-w-[120px] rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-mono text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus:border-accent"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                  {monthlySpendTarget && (
                    <button
                      type="button"
                      onClick={handleClearTarget}
                      className="px-2.5 py-1.5 rounded-lg border border-border bg-surface text-[11px] text-foreground-muted hover:text-foreground cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </form>
              )}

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
                  {isTransLoading ? (
                    <Skeleton className="h-6 w-24" />
                  ) : (
                    <div className="font-mono text-lg sm:text-xl font-bold text-positive tabular-nums truncate">
                      +{formatCurrency(thisMonthIncome, currency)}
                    </div>
                  )}
                  <div className="text-[10px] font-mono text-foreground-muted truncate">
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
                  {isTransLoading ? (
                    <Skeleton className="h-6 w-24" />
                  ) : (
                    <div className="font-mono text-lg sm:text-xl font-bold text-negative tabular-nums truncate">
                      −{formatCurrency(thisMonthExpense, currency)}
                    </div>
                  )}
                  <div className="text-[10px] font-mono text-foreground-muted truncate">
                    {isTransLoading ? (
                      "Loading pace..."
                    ) : spendDeltaPct !== null ? (
                      <span
                        className={
                          spendDeltaPct > 0 ? "text-negative" : "text-positive"
                        }
                      >
                        {spendDeltaPct >= 0
                          ? `+${spendDeltaPct}%`
                          : `${spendDeltaPct}%`}{" "}
                        vs same period last month
                      </span>
                    ) : (
                      "Money spent"
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                {isTransLoading ? (
                  <Skeleton className="h-2 w-full" />
                ) : (
                  <>
                    <div className="flex items-center justify-between text-[11px] font-mono gap-2">
                      <span className="text-foreground-muted truncate">
                        {monthlySpendTarget && monthlySpendTarget > 0
                          ? `${Math.min(spendToIncomeRatio, 999)}% of ${formatCurrency(
                            monthlySpendTarget,
                            currency
                          )} target`
                          : thisMonthIncome > 0
                            ? `${Math.min(spendToIncomeRatio, 999)}% of income spent`
                            : "Set a spend target or add income"}
                      </span>
                      {monthlySpendTarget && monthlySpendTarget > 0 ? (
                        <span
                          className={`font-semibold tabular-nums shrink-0 ${monthlySpendTarget - thisMonthExpense >= 0
                            ? "text-positive"
                            : "text-negative"
                            }`}
                        >
                          {monthlySpendTarget - thisMonthExpense >= 0
                            ? `${formatCurrency(
                              monthlySpendTarget - thisMonthExpense,
                              currency
                            )} left`
                            : `Over ${formatCurrency(
                              Math.abs(monthlySpendTarget - thisMonthExpense),
                              currency
                            )}`}
                        </span>
                      ) : (
                        <span
                          className={`font-semibold tabular-nums shrink-0 ${thisMonthNet >= 0 ? "text-positive" : "text-negative"
                            }`}
                        >
                          {thisMonthNet >= 0 ? "Saved +" : "Overspent −"}
                          {formatCurrency(Math.abs(thisMonthNet), currency)}
                        </span>
                      )}
                    </div>

                    <div className="h-2 w-full rounded-full bg-surface-subtle overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${spendToIncomeRatio > 90
                          ? "bg-negative"
                          : spendToIncomeRatio > 70
                            ? "bg-warning"
                            : "bg-positive"
                          }`}
                        style={{ width: `${Math.min(100, spendToIncomeRatio)}%` }}
                      />
                    </div>

                    {thisMonthTransfers > 0 && (
                      <p className="text-[10px] font-mono text-foreground-muted">
                        Excludes {formatCurrency(thisMonthTransfers, currency)} in
                        savings/transfers
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Row 2: Savings Rate + Friends Balance + Top Spending */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {isTransLoading ? (
              <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 card-shadow space-y-3">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-2 w-full" />
              </div>
            ) : (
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
            )}

            {isFriendsLoading ? (
              <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 card-shadow space-y-3">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-8 w-28" />
                <Skeleton className="h-3 w-36" />
              </div>
            ) : (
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
            )}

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

              {isTransLoading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-4/6" />
                </div>
              ) : (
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
                            <span className="text-[10px] text-foreground-muted">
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
              )}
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
              <div className="p-4 sm:p-5 space-y-3">
                {[1, 2, 3, 4].map((idx) => (
                  <div key={idx} className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 flex-1">
                      <Skeleton className="h-3 w-3 rounded-full" />
                      <Skeleton className="h-4 w-44" />
                    </div>
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))}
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
                    const isTransfer = classifyTxNature(t) === "transfer";
                    const effectiveAmount = t.userShare ?? t.amount;
                    const dateObj = toDate(t.date);
                    const dotColor =
                      CATEGORY_COLORS[t.category || "General"] ||
                      DEFAULT_CATEGORY_COLOR;
                    const splitLabel =
                      t.splits && t.splits.length > 0
                        ? `Split · ${t.splits
                          .map((s) => s.friendName)
                          .slice(0, 2)
                          .join(", ")}${t.splits.length > 2 ? ` +${t.splits.length - 2}` : ""
                        }`
                        : null;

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
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-sm font-medium text-foreground truncate">
                                {t.description}
                              </p>
                              {isTransfer && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-subtle border border-border text-foreground-muted shrink-0">
                                  Transfer
                                </span>
                              )}
                              {splitLabel && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-info-soft text-info shrink-0">
                                  {splitLabel}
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
                            className={`font-mono text-sm font-bold tabular-nums ${isExpense ? "text-negative" : "text-positive"
                              }`}
                          >
                            {isExpense ? "−" : "+"}
                            {formatCurrency(effectiveAmount, currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDelete(t)}
                            className="h-8 w-8 flex items-center justify-center rounded-lg text-foreground-muted hover:text-negative hover:bg-negative-soft transition-colors cursor-pointer"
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
                        const isTransfer = classifyTxNature(t) === "transfer";
                        const effectiveAmount = t.userShare ?? t.amount;
                        const dateObj = toDate(t.date);
                        const splitLabel =
                          t.splits && t.splits.length > 0
                            ? `Split · ${t.splits
                              .map((s) => s.friendName)
                              .slice(0, 2)
                              .join(", ")}${t.splits.length > 2 ? ` +${t.splits.length - 2}` : ""
                            }`
                            : null;

                        return (
                          <tr key={t.id} className="desktop-row-hover group">
                            <td className="py-3.5 px-5 text-foreground-muted whitespace-nowrap">
                              {format(dateObj, "MMM dd, yyyy")}
                            </td>
                            <td className="py-3.5 px-5 font-medium text-foreground font-sans">
                              <span>{t.description}</span>
                              {isTransfer && (
                                <span className="ml-2 text-[10px] font-mono font-semibold text-foreground-muted border border-border px-2 py-0.5 rounded-full bg-surface-subtle">
                                  Transfer
                                </span>
                              )}
                              {splitLabel && (
                                <span className="ml-2 text-[10px] font-mono font-semibold text-info border border-info/25 px-2 py-0.5 rounded-full bg-info-soft">
                                  {splitLabel}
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
                              className={`py-3.5 px-5 text-right font-bold whitespace-nowrap tabular-nums ${isExpense ? "text-negative" : "text-positive"
                                }`}
                            >
                              {isExpense ? "−" : "+"}
                              {formatCurrency(effectiveAmount, currency)}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                type="button"
                                onClick={() => handleDelete(t)}
                                className="text-foreground-muted hover:text-negative transition-colors p-1.5 rounded-lg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-negative-soft cursor-pointer"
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
