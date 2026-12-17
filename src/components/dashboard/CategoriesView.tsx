"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTransactions } from "@/hooks/useTransactions";
import { useCategories, useAddCategory } from "@/hooks/useCategories";
import { EmptyState } from "@/components/dashboard/EmptyState";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import {
  PieChart as PieIcon,
  Plus,
  Layers,
  X,
} from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { CATEGORICAL_PALETTE } from "@/lib/constants";
import { format, isSameMonth, subMonths } from "date-fns";
import { toast } from "sonner";

export function CategoriesView() {
  const { userProfile } = useAuth();
  const { data: transactions = [], isLoading: isTransLoading } = useTransactions();
  const { isLoading: isCatsLoading } = useCategories();
  const addCategoryMutation = useAddCategory();

  const [timeFilter, setTimeFilter] = useState<"thisMonth" | "lastMonth" | "all">("thisMonth");
  const [selectedCategoryName, setSelectedCategoryName] = useState<string | null>(null);
  const [newCatName, setNewCatName] = useState("");

  const currency = userProfile?.currency || "INR";
  const now = useMemo(() => new Date(), []);

  const filteredExpenses = useMemo(() => {
    return transactions.filter((t) => {
      if (t.type !== "expense") return false;
      const d = t.date instanceof Date ? t.date : new Date(t.date as any);
      if (timeFilter === "thisMonth") return isSameMonth(d, now);
      if (timeFilter === "lastMonth") return isSameMonth(d, subMonths(now, 1));
      return true;
    });
  }, [transactions, timeFilter, now]);

  const totalExpense = useMemo(() => {
    return filteredExpenses.reduce((sum, t) => sum + (t.userShare ?? t.amount), 0);
  }, [filteredExpenses]);

  const categoryStats = useMemo(() => {
    const map = new Map<string, { amount: number; count: number }>();

    filteredExpenses.forEach((t) => {
      const cat = t.category || "General";
      const amt = t.userShare ?? t.amount;
      const existing = map.get(cat) || { amount: 0, count: 0 };
      map.set(cat, {
        amount: existing.amount + amt,
        count: existing.count + 1,
      });
    });

    const result = Array.from(map.entries()).map(([name, data]) => ({
      name,
      amount: data.amount,
      count: data.count,
      percentage: totalExpense > 0 ? Math.round((data.amount / totalExpense) * 100) : 0,
    }));

    return result.sort((a, b) => b.amount - a.amount);
  }, [filteredExpenses, totalExpense]);

  const selectedCategoryTransactions = useMemo(() => {
    if (!selectedCategoryName) return [];
    return filteredExpenses.filter((t) => (t.category || "General") === selectedCategoryName);
  }, [filteredExpenses, selectedCategoryName]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await addCategoryMutation.mutateAsync(newCatName.trim());
      setNewCatName("");
      toast.success("Category created");
    } catch {
      toast.error("Failed to create category");
    }
  };

  const CustomPieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="rounded-xl border border-border bg-surface p-3 card-shadow text-xs font-mono">
          <p className="font-semibold text-foreground pb-1">{data.name}</p>
          <p className="text-negative font-semibold">{formatCurrency(data.amount, currency)}</p>
          <p className="text-foreground-muted">{data.percentage}% of total spend</p>
        </div>
      );
    }
    return null;
  };

  const isLoading = isTransLoading || isCatsLoading;

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono uppercase text-foreground-muted hidden sm:inline">
            Timeframe
          </span>
          <div className="flex rounded-xl border border-border bg-surface-subtle p-1 text-xs font-mono">
            {[
              { id: "thisMonth", label: "This Month" },
              { id: "lastMonth", label: "Last Month" },
              { id: "all", label: "All Time" },
            ].map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeFilter(tf.id as "thisMonth" | "lastMonth" | "all")}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  timeFilter === tf.id
                    ? "bg-surface text-foreground font-semibold shadow-xs"
                    : "text-foreground-muted hover:text-foreground"
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        <div className="font-mono text-xs text-foreground-muted">
          <span>Total Outflow: </span>
          <span className="font-bold text-foreground text-sm">
            {formatCurrency(totalExpense, currency)}
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-pulse">
          <div className="h-72 rounded-2xl border border-border bg-surface" />
          <div className="h-72 rounded-2xl border border-border bg-surface" />
        </div>
      ) : categoryStats.length === 0 ? (
        <EmptyState
          title="No Category Expenses Recorded"
          description="Log purchases in the AI Register to organize and analyze your expenses by category."
          actionText="Open AI Register"
          actionHref="/chat"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Donut Chart */}
          <div className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5 card-shadow space-y-4">
            <h2 className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-2 border-b border-border pb-3">
              <PieIcon className="h-4 w-4 text-accent" />
              <span>Allocation Share</span>
            </h2>

            <div className="h-60 w-full relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip content={<CustomPieTooltip />} />
                  <Pie
                    data={categoryStats}
                    dataKey="amount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={2}
                  >
                    {categoryStats.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={CATEGORICAL_PALETTE[index % CATEGORICAL_PALETTE.length]}
                        stroke="none"
                        className="cursor-pointer transition-opacity hover:opacity-85"
                        onClick={() =>
                          setSelectedCategoryName(
                            selectedCategoryName === entry.name ? null : entry.name
                          )
                        }
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-1.5 pt-1">
              {categoryStats.slice(0, 5).map((cat, idx) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() =>
                    setSelectedCategoryName(
                      selectedCategoryName === cat.name ? null : cat.name
                    )
                  }
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-mono transition-colors cursor-pointer ${
                    selectedCategoryName === cat.name
                      ? "bg-accent-soft border border-accent/30"
                      : "hover:bg-surface-subtle border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: CATEGORICAL_PALETTE[idx % CATEGORICAL_PALETTE.length],
                      }}
                    />
                    <span className="font-semibold text-foreground truncate">{cat.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-foreground">{formatCurrency(cat.amount, currency)}</span>
                    <span className="text-foreground-muted text-[10px]">({cat.percentage}%)</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Breakdown & Drilldown */}
          <div className="lg:col-span-7 rounded-2xl border border-border bg-surface p-5 card-shadow space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-2">
                <Layers className="h-4 w-4 text-accent" />
                <span>
                  {selectedCategoryName ? `${selectedCategoryName} Entries` : "Category Breakdown"}
                </span>
              </h2>
              {selectedCategoryName && (
                <button
                  type="button"
                  onClick={() => setSelectedCategoryName(null)}
                  className="flex items-center gap-1 text-[11px] font-mono text-accent hover:underline cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Show All</span>
                </button>
              )}
            </div>

            {selectedCategoryName ? (
              <div className="space-y-2 font-mono text-xs max-h-80 overflow-y-auto pr-1">
                {selectedCategoryTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-border bg-surface-subtle/50"
                  >
                    <div className="space-y-0.5 min-w-0 pr-3">
                      <p className="font-sans font-medium text-foreground truncate">
                        {tx.description}
                      </p>
                      <span className="text-[10px] text-foreground-muted">
                        {format(tx.date instanceof Date ? tx.date : new Date(tx.date as any), "yyyy-MM-dd")}
                      </span>
                    </div>
                    <span className="font-semibold text-negative shrink-0">
                      −{formatCurrency(tx.userShare ?? tx.amount, currency)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border text-foreground-muted text-[10px] uppercase">
                      <th className="pb-2.5 font-semibold">Category</th>
                      <th className="pb-2.5 font-semibold text-center">Entries</th>
                      <th className="pb-2.5 font-semibold text-right">Total</th>
                      <th className="pb-2.5 font-semibold text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {categoryStats.map((cat, idx) => (
                      <tr
                        key={cat.name}
                        onClick={() => setSelectedCategoryName(cat.name)}
                        className="desktop-row-hover cursor-pointer transition-colors"
                      >
                        <td className="py-3 font-sans font-medium text-foreground flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: CATEGORICAL_PALETTE[idx % CATEGORICAL_PALETTE.length],
                            }}
                          />
                          <span>{cat.name}</span>
                        </td>
                        <td className="py-3 text-center text-foreground-muted">{cat.count}</td>
                        <td className="py-3 text-right font-semibold text-foreground">
                          {formatCurrency(cat.amount, currency)}
                        </td>
                        <td className="py-3 text-right text-foreground-muted">{cat.percentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <form onSubmit={handleAddCategory} className="pt-3 border-t border-border flex gap-2">
              <input
                type="text"
                placeholder="New Category Name..."
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="flex-1 h-10 rounded-xl border border-border bg-surface-subtle/60 px-3 text-xs font-mono text-foreground focus:outline-none focus:border-border-strong"
              />
              <button
                type="submit"
                disabled={!newCatName.trim() || addCategoryMutation.isPending}
                className="inline-flex items-center gap-1 px-4 h-10 rounded-xl bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50 transition-opacity cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
