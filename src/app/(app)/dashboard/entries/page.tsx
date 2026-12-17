"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useTransactions, useDeleteTransaction } from "@/hooks/useTransactions";
import { EmptyState } from "@/components/dashboard/EmptyState";
import {
    ArrowLeft,
    Calendar,
    Download,
    Search,
    Trash2,
    AlertCircle,
    SlidersHorizontal,
    ArrowUpRight,
    ArrowDownRight,
} from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { CATEGORY_COLORS, DEFAULT_CATEGORY_COLOR } from "@/lib/constants";
import {
    format,
    subDays,
    differenceInCalendarDays,
    startOfDay,
    endOfDay,
} from "date-fns";
import { toast } from "sonner";

export const dynamic = "force-dynamic";

const MAX_WINDOW_DAYS = 10; // Maximum inclusive days allowed on-screen

type QuickPreset = "1d" | "3d" | "7d" | "10d" | "custom";
type EntryTypeFilter = "all" | "expense" | "income";

function toDate(value: unknown): Date {
    if (value instanceof Date) return value;
    if (value && typeof (value as { toDate?: () => Date }).toDate === "function") {
        return (value as { toDate: () => Date }).toDate();
    }
    return new Date(value as string | number);
}

export default function AllEntriesPage() {
    const { userProfile } = useAuth();
    const { data: transactions = [], isLoading } = useTransactions();
    const deleteMutation = useDeleteTransaction();

    const currency = userProfile?.currency || "INR";
    const today = useMemo(() => new Date(), []);
    const todayStr = useMemo(() => format(today, "yyyy-MM-dd"), [today]);

    // Default: latest 10 days (today inclusive = subDays(today, 9) -> today)
    const [preset, setPreset] = useState<QuickPreset>("10d");
    const [fromDate, setFromDate] = useState<string>(
        format(subDays(today, MAX_WINDOW_DAYS - 1), "yyyy-MM-dd")
    );
    const [toDateStr, setToDateStr] = useState<string>(todayStr);
    const [searchQuery, setSearchQuery] = useState("");
    const [typeFilter, setTypeFilter] = useState<EntryTypeFilter>("all");
    const [categoryFilter, setCategoryFilter] = useState<string>("all");

    const applyPreset = (nextPreset: Exclude<QuickPreset, "custom">) => {
        setPreset(nextPreset);
        const daysMap = { "1d": 0, "3d": 2, "7d": 6, "10d": 9 };
        setFromDate(format(subDays(today, daysMap[nextPreset]), "yyyy-MM-dd"));
        setToDateStr(todayStr);
    };

    const handleFromChange = (val: string) => {
        setPreset("custom");
        setFromDate(val);
    };

    const handleToChange = (val: string) => {
        setPreset("custom");
        setToDateStr(val);
    };

    const handleClampTo10Days = () => {
        if (!toDateStr) return;
        const endObj = new Date(`${toDateStr}T00:00:00`);
        setFromDate(format(subDays(endObj, MAX_WINDOW_DAYS - 1), "yyyy-MM-dd"));
        setPreset("custom");
    };

    // Validate 10-day window
    const rangeMeta = useMemo(() => {
        if (!fromDate || !toDateStr) {
            return {
                isValid: false,
                isInverted: false,
                exceedsLimit: false,
                dayCount: 0,
            };
        }
        const start = new Date(`${fromDate}T00:00:00`);
        const end = new Date(`${toDateStr}T00:00:00`);
        const diff = differenceInCalendarDays(end, start);
        const isInverted = diff < 0;
        const dayCount = diff + 1;
        const exceedsLimit = dayCount > MAX_WINDOW_DAYS;
        return {
            isValid: !isInverted && !exceedsLimit,
            isInverted,
            exceedsLimit,
            dayCount,
        };
    }, [fromDate, toDateStr]);

    const availableCategories = useMemo(() => {
        const set = new Set<string>();
        transactions.forEach((t) => set.add(t.category || "General"));
        return Array.from(set).sort();
    }, [transactions]);

    const filteredEntries = useMemo(() => {
        if (!rangeMeta.isValid) return [];
        const startBound = startOfDay(new Date(`${fromDate}T00:00:00`));
        const endBound = endOfDay(new Date(`${toDateStr}T00:00:00`));
        const q = searchQuery.trim().toLowerCase();

        return transactions.filter((t) => {
            const d = toDate(t.date);
            if (d < startBound || d > endBound) return false;
            if (typeFilter !== "all" && t.type !== typeFilter) return false;
            if (categoryFilter !== "all" && (t.category || "General") !== categoryFilter) {
                return false;
            }
            if (
                q &&
                !t.description.toLowerCase().includes(q) &&
                !(t.category || "General").toLowerCase().includes(q)
            ) {
                return false;
            }
            return true;
        });
    }, [
        transactions,
        rangeMeta.isValid,
        fromDate,
        toDateStr,
        typeFilter,
        categoryFilter,
        searchQuery,
    ]);

    const windowIncome = useMemo(
        () =>
            filteredEntries
                .filter((t) => t.type === "income")
                .reduce((sum, t) => sum + t.amount, 0),
        [filteredEntries]
    );

    const windowSpend = useMemo(
        () =>
            filteredEntries
                .filter((t) => t.type === "expense")
                .reduce((sum, t) => sum + (t.userShare ?? t.amount), 0),
        [filteredEntries]
    );

    const windowNet = windowIncome - windowSpend;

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

    return (
        <div className="flex-1 space-y-5 px-3.5 py-4 sm:p-6 lg:p-8 max-w-6xl mx-auto text-foreground">
            {/* Top Breadcrumb & Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-foreground-muted hover:text-foreground transition-colors"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to Dashboard</span>
                </Link>

                <div className="flex items-center gap-2">
                    <Link
                        href="/chat"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-foreground px-3.5 h-9 text-xs font-semibold transition-all"
                    >
                        <span>+ Add</span>
                    </Link>
                    <Link
                        href="/dashboard/export"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground px-3.5 h-9 text-xs font-semibold transition-all shadow-xs active:scale-[0.98]"
                    >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export &gt; 10 Days</span>
                    </Link>
                </div>
            </div>

            {/* Filter & 10-Day Date Window Card */}
            <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 card-shadow space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3.5">
                    <div className="flex items-center gap-2">
                        <SlidersHorizontal className="h-4 w-4 text-accent" />
                        <div>
                            <h2 className="text-sm font-semibold text-foreground">
                                Recent Transactions (10-Day View)
                            </h2>
                            <p className="text-[11px] text-foreground-muted">
                                View up to 10 days on screen. Need a longer range? Use Export.
                            </p>
                        </div>
                    </div>

                    {/* Quick Range Presets */}
                    <div className="flex rounded-xl border border-border bg-surface-subtle p-1 text-xs font-mono overflow-x-auto no-scrollbar shrink-0">
                        {(
                            [
                                { id: "1d", label: "Today" },
                                { id: "3d", label: "3 Days" },
                                { id: "7d", label: "7 Days" },
                                { id: "10d", label: "10 Days" },
                            ] as { id: Exclude<QuickPreset, "custom">; label: string }[]
                        ).map((p) => (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => applyPreset(p.id)}
                                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${preset === p.id
                                        ? "bg-surface text-foreground font-semibold shadow-xs"
                                        : "text-foreground-muted hover:text-foreground"
                                    }`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Custom Date Pickers + Search + Type + Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                    {/* From Date */}
                    <div className="lg:col-span-3 space-y-1">
                        <label className="text-[11px] font-mono text-foreground-muted flex items-center gap-1.5">
                            <Calendar className="h-3 w-3" />
                            <span>From Date</span>
                        </label>
                        <input
                            type="date"
                            value={fromDate}
                            max={todayStr}
                            onChange={(e) => handleFromChange(e.target.value)}
                            className="w-full h-9 rounded-xl border border-border bg-surface-subtle/60 px-3 text-xs font-mono text-foreground focus:border-accent focus:outline-none transition-colors"
                        />
                    </div>

                    {/* To Date */}
                    <div className="lg:col-span-3 space-y-1">
                        <label className="text-[11px] font-mono text-foreground-muted flex items-center gap-1.5">
                            <Calendar className="h-3 w-3" />
                            <span>To Date</span>
                        </label>
                        <input
                            type="date"
                            value={toDateStr}
                            max={todayStr}
                            onChange={(e) => handleToChange(e.target.value)}
                            className="w-full h-9 rounded-xl border border-border bg-surface-subtle/60 px-3 text-xs font-mono text-foreground focus:border-accent focus:outline-none transition-colors"
                        />
                    </div>

                    {/* Search */}
                    <div className="lg:col-span-3 space-y-1">
                        <label className="text-[11px] font-mono text-foreground-muted">
                            Search
                        </label>
                        <div className="relative">
                            <Search className="h-3.5 w-3.5 text-foreground-subtle absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Merchant, note..."
                                className="w-full h-9 rounded-xl border border-border bg-surface-subtle/60 pl-8 pr-3 text-xs text-foreground placeholder:text-foreground-subtle focus:border-accent focus:outline-none transition-colors"
                            />
                        </div>
                    </div>

                    {/* Category */}
                    <div className="lg:col-span-3 space-y-1">
                        <label className="text-[11px] font-mono text-foreground-muted">
                            Category
                        </label>
                        <select
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            className="w-full h-9 rounded-xl border border-border bg-surface-subtle/60 px-3 text-xs text-foreground focus:border-accent focus:outline-none transition-colors"
                        >
                            <option value="all">All Categories</option>
                            {availableCategories.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Type Pills + Active Window Counter */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        {(["all", "expense", "income"] as EntryTypeFilter[]).map((tf) => (
                            <button
                                key={tf}
                                type="button"
                                onClick={() => setTypeFilter(tf)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-mono capitalize border transition-colors cursor-pointer ${typeFilter === tf
                                        ? "border-accent/40 bg-accent-soft text-accent font-semibold"
                                        : "border-border bg-surface-subtle/50 text-foreground-muted hover:text-foreground"
                                    }`}
                            >
                                {tf === "all" ? "All Types" : tf === "expense" ? "Expenses" : "Income"}
                            </button>
                        ))}
                        {(searchQuery || typeFilter !== "all" || categoryFilter !== "all") && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchQuery("");
                                    setTypeFilter("all");
                                    setCategoryFilter("all");
                                }}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-mono text-accent hover:underline cursor-pointer"
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>

                    {rangeMeta.isValid && (
                        <span className="text-[11px] font-mono text-foreground-muted">
                            Window: <strong className="text-foreground">{rangeMeta.dayCount}</strong> of{" "}
                            {MAX_WINDOW_DAYS} days max
                        </span>
                    )}
                </div>

                {/* Validation Callout: Exceeds 10 Days */}
                {rangeMeta.exceedsLimit && (
                    <div className="rounded-xl border border-warning/35 bg-warning-soft/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5 text-xs">
                            <AlertCircle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                            <div className="space-y-0.5">
                                <p className="font-semibold text-foreground">
                                    Selected range is {rangeMeta.dayCount} days (10-day on-screen limit)
                                </p>
                                <p className="text-foreground-muted">
                                    To view or download more than 10 days of transaction history, export a
                                    full CSV, Excel, or PDF statement.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={handleClampTo10Days}
                                className="px-3 h-9 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-xs font-mono font-semibold text-foreground transition-colors cursor-pointer"
                            >
                                Use 10 Days
                            </button>
                            <Link
                                href="/dashboard/export"
                                className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-colors shadow-xs"
                            >
                                <Download className="h-3.5 w-3.5" />
                                <span>Download Statement</span>
                            </Link>
                        </div>
                    </div>
                )}

                {/* Validation Callout: Inverted Dates */}
                {rangeMeta.isInverted && (
                    <div className="rounded-xl border border-negative/30 bg-negative-soft p-3 flex items-center gap-2 text-xs font-mono text-negative">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>&quot;From&quot; date cannot be after &quot;To&quot; date.</span>
                    </div>
                )}
            </div>

            {/* Window Summary Strip */}
            {rangeMeta.isValid && (
                <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-2xl border border-border bg-surface p-3.5 sm:p-4 card-shadow">
                        <div className="flex items-center justify-between text-[11px] font-mono text-foreground-muted">
                            <span>Money In</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-positive" />
                        </div>
                        <div className="font-mono text-base sm:text-xl font-bold text-positive tabular-nums mt-1 truncate">
                            +{formatCurrency(windowIncome, currency)}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border bg-surface p-3.5 sm:p-4 card-shadow">
                        <div className="flex items-center justify-between text-[11px] font-mono text-foreground-muted">
                            <span>Money Out</span>
                            <ArrowDownRight className="h-3.5 w-3.5 text-negative" />
                        </div>
                        <div className="font-mono text-base sm:text-xl font-bold text-negative tabular-nums mt-1 truncate">
                            −{formatCurrency(windowSpend, currency)}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border bg-surface p-3.5 sm:p-4 card-shadow">
                        <div className="flex items-center justify-between text-[11px] font-mono text-foreground-muted">
                            <span>Net Total</span>
                            <span className="text-[10px]">{filteredEntries.length} items</span>
                        </div>
                        <div
                            className={`font-mono text-base sm:text-xl font-bold tabular-nums mt-1 truncate ${windowNet >= 0 ? "text-foreground" : "text-negative"
                                }`}
                        >
                            {windowNet >= 0 ? "+" : "−"}
                            {formatCurrency(Math.abs(windowNet), currency)}
                        </div>
                    </div>
                </div>
            )}

            {/* Entries Table / Mobile List */}
            {rangeMeta.isValid && (
                <div className="rounded-2xl border border-border bg-surface card-shadow overflow-hidden">
                    {isLoading ? (
                        <div className="p-8 text-center text-xs font-mono text-foreground-muted animate-pulse">
                            Loading entries...
                        </div>
                    ) : filteredEntries.length === 0 ? (
                        <div className="p-5">
                            <EmptyState
                                title="No Entries in This Window"
                                description="Try adjusting your 10-day date range, clearing filters, or exporting older history."
                                actionText="Open Export Page"
                                actionHref="/dashboard/export"
                            />
                        </div>
                    ) : (
                        <>
                            {/* Mobile List */}
                            <div className="divide-y divide-border sm:hidden">
                                {filteredEntries.map((t) => {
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
                                                        <span>{format(dateObj, "MMM dd, yyyy")}</span>
                                                        <span>·</span>
                                                        <span className="truncate">{t.category || "General"}</span>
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

                            {/* Desktop Table */}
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
                                        {filteredEntries.map((t) => {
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
                                                            className="text-foreground-subtle hover:text-negative transition-colors p-1.5 rounded-lg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-negative-soft cursor-pointer"
                                                            title="Delete entry"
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
                        </>
                    )}
                </div>
            )}
        </div>
    );
}