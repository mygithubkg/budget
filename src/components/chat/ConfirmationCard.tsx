"use client";

import React, { useId, useState } from "react";
import { ParsedExpense, ParsedSplit } from "@/types";
import {
  Edit2,
  Check,
  Loader2,
  Trash2,
  X,
  ReceiptText,
  ArrowDownRight,
  ArrowUpRight,
  ArrowRightLeft,
  Image as ImageIcon,
} from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { useCategories } from "@/hooks/useCategories";
import { useFriends } from "@/hooks/useFriends";
import { SplitEditor } from "./SplitEditor";

interface ConfirmationCardProps {
  transactions?: ParsedExpense[];
  parsedData?: ParsedExpense;
  receiptImageUrl?: string;
  currency?: string;
  onConfirm: (finalList: ParsedExpense[]) => Promise<void>;
  onCancel: () => void;
  isSaving?: boolean;
}

export function ConfirmationCard({
  transactions,
  parsedData,
  receiptImageUrl,
  currency = "INR",
  onConfirm,
  onCancel,
  isSaving = false,
}: ConfirmationCardProps) {
  const cardId = useId();
  const { data: categories = [] } = useCategories();
  const { data: friends = [] } = useFriends();

  const initialItems: ParsedExpense[] =
    transactions && transactions.length > 0
      ? transactions
      : parsedData
      ? [parsedData]
      : [];

  const [items, setItems] = useState<ParsedExpense[]>(initialItems);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [showReceiptPreview, setShowReceiptPreview] = useState(false);

  React.useEffect(() => {
    if (transactions && transactions.length > 0) {
      setItems(transactions);
    } else if (parsedData) {
      setItems([parsedData]);
    }
  }, [transactions, parsedData]);

  const handleUpdateItem = (
    index: number,
    field: keyof ParsedExpense,
    value: ParsedExpense[keyof ParsedExpense]
  ) => {
    setItems((prev) => {
      const next = [...prev];
      const current = { ...next[index], [field]: value };

      if (field === "totalAmount") {
        const friendTotal = (current.splits || []).reduce(
          (acc, s) => acc + s.amount,
          0
        );
        current.userShare =
          current.type === "income" || current.nature === "transfer"
            ? Number(value) || 0
            : Math.max(
                0,
                Number(((Number(value) || 0) - friendTotal).toFixed(2))
              );
      }

      if (field === "type" && value === "income") {
        current.nature = "income";
        current.splits = [];
        current.userShare = current.totalAmount;
      }

      next[index] = current;
      return next;
    });
  };

  const handleSetEntryMode = (
    index: number,
    mode: "spend" | "transfer" | "income"
  ) => {
    setItems((prev) => {
      const next = [...prev];
      const current = { ...next[index] };
      if (mode === "income") {
        current.type = "income";
        current.nature = "income";
        current.splits = [];
        current.userShare = current.totalAmount;
      } else if (mode === "transfer") {
        current.type = "expense";
        current.nature = "transfer";
        current.splits = [];
        current.userShare = current.totalAmount;
      } else {
        current.type = "expense";
        current.nature = "spend";
        const friendTotal = (current.splits || []).reduce(
          (acc, s) => acc + (s.amount || 0),
          0
        );
        current.userShare = Math.max(
          0,
          Number((current.totalAmount - friendTotal).toFixed(2))
        );
      }
      next[index] = current;
      return next;
    });
  };

  const handleUpdateSplits = (index: number, newSplits: ParsedSplit[]) => {
    setItems((prev) => {
      const next = [...prev];
      const current = { ...next[index], splits: newSplits };
      const friendTotal = newSplits.reduce((acc, s) => acc + (s.amount || 0), 0);
      current.userShare = Math.max(
        0,
        Number((current.totalAmount - friendTotal).toFixed(2))
      );
      next[index] = current;
      return next;
    });
  };

  const handleSplitEqually = (index: number) => {
    setItems((prev) => {
      const next = [...prev];
      const current = { ...next[index] };
      if (!current.splits || current.splits.length === 0) return prev;
      const peopleCount = current.splits.length + 1;
      const perPerson = Number((current.totalAmount / peopleCount).toFixed(2));
      current.splits = current.splits.map((s) => ({ ...s, amount: perPerson }));
      const splitsSum = perPerson * current.splits.length;
      current.userShare = Math.max(
        0,
        Number((current.totalAmount - splitsSum).toFixed(2))
      );
      next[index] = current;
      return next;
    });
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      if (next.length === 0) {
        onCancel();
      }
      return next;
    });
    if (editingIndex === index) {
      setEditingIndex(null);
    }
  };

  const handleConfirmAll = async () => {
    if (items.length === 0) return;
    await onConfirm(items);
  };

  const totalAmount = items.reduce((acc, it) => acc + (it.totalAmount || 0), 0);
  const totalUserShare = items.reduce((acc, it) => acc + (it.userShare || 0), 0);
  const totalItemsCount = items.length;

  if (items.length === 0) {
    return null;
  }

  const quickCategoryPills = categories.slice(0, 5).map((c) => c.name);
  const hasInvalidAmount = items.some((it) => !it.totalAmount || it.totalAmount <= 0);
  const hasOverAllocatedSplits = items.some((it) => {
    const splitSum = (it.splits || []).reduce((acc, s) => acc + (s.amount || 0), 0);
    return splitSum > (it.totalAmount || 0);
  });

  return (
    <div className="w-full max-w-lg rounded-2xl border border-border bg-surface card-shadow overflow-hidden text-foreground">
      {/* Header bar */}
      <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-border bg-surface-subtle/70">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft text-accent shrink-0">
            <ReceiptText className="h-3.5 w-3.5" />
          </div>
          <span className="text-xs sm:text-sm font-semibold text-foreground truncate">
            {totalItemsCount === 1
              ? "Review & Confirm Entry"
              : `Review & Confirm ${totalItemsCount} Entries`}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {receiptImageUrl && (
            <button
              type="button"
              onClick={() => setShowReceiptPreview((prev) => !prev)}
              aria-expanded={showReceiptPreview}
              className="inline-flex items-center gap-1 font-mono text-xs text-accent px-2.5 py-1 border border-accent/30 rounded-full bg-accent-soft/60 hover:bg-accent-soft transition-colors cursor-pointer"
            >
              <ImageIcon className="h-3 w-3" />
              <span>{showReceiptPreview ? "Hide receipt" : "Receipt"}</span>
            </button>
          )}
          <span className="font-mono text-xs text-foreground-muted px-2.5 py-0.5 border border-border rounded-full bg-surface">
            {totalItemsCount} {totalItemsCount === 1 ? "item" : "items"}
          </span>
        </div>
      </div>

      <div className="p-3.5 sm:p-4 space-y-3.5">
        {receiptImageUrl && showReceiptPreview && (
          <div className="rounded-xl border border-border bg-surface-subtle/50 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={receiptImageUrl}
              alt="Scanned receipt reference"
              className="max-h-56 w-full object-contain rounded-lg"
            />
          </div>
        )}
        {/* Itemized Rows List */}
        <div className="divide-y divide-border max-h-[460px] overflow-y-auto">
          {items.map((item, idx) => {
            const isEditing = editingIndex === idx;
            const isIncome = item.type === "income";
            const descId = `${cardId}-desc-${idx}`;
            const amtId = `${cardId}-amt-${idx}`;
            const catId = `${cardId}-cat-${idx}`;
            const dateId = `${cardId}-date-${idx}`;

            const categoryOptions = categories.some((c) => c.name === item.category)
              ? categories
              : [
                  ...(item.category
                    ? [{ id: `parsed-${idx}`, name: item.category }]
                    : []),
                  ...categories,
                ];

            return (
              <div
                key={idx}
                className={`relative py-3 px-3 transition-colors rounded-xl ${
                  isEditing ? "bg-surface-subtle/60" : "hover:bg-surface-subtle/35"
                }`}
              >
                {/* Semantic left rule */}
                <div
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full"
                  style={{
                    backgroundColor: isIncome
                      ? "var(--positive)"
                      : "var(--negative)",
                  }}
                />

                {isEditing ? (
                  <div className="space-y-3 pl-2.5">
                    {/* Quick Spend / Savings Transfer / Income Selector */}
                    <div
                      role="group"
                      aria-label="Transaction nature"
                      className="grid grid-cols-3 rounded-xl border border-border bg-surface p-1 text-xs font-mono gap-1"
                    >
                      <button
                        type="button"
                        onClick={() => handleSetEntryMode(idx, "spend")}
                        className={`flex items-center justify-center gap-1 min-h-[38px] rounded-lg transition-colors cursor-pointer ${
                          !isIncome && item.nature !== "transfer"
                            ? "bg-negative text-white font-semibold"
                            : "text-foreground-muted hover:text-foreground"
                        }`}
                      >
                        <ArrowDownRight className="h-3.5 w-3.5 shrink-0" />
                        <span>Spend</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetEntryMode(idx, "transfer")}
                        className={`flex items-center justify-center gap-1 min-h-[38px] rounded-lg transition-colors cursor-pointer ${
                          !isIncome && item.nature === "transfer"
                            ? "bg-accent text-accent-foreground font-semibold"
                            : "text-foreground-muted hover:text-foreground"
                        }`}
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" />
                        <span>Transfer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetEntryMode(idx, "income")}
                        className={`flex items-center justify-center gap-1 min-h-[38px] rounded-lg transition-colors cursor-pointer ${
                          isIncome
                            ? "bg-positive text-white font-semibold"
                            : "text-foreground-muted hover:text-foreground"
                        }`}
                      >
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                        <span>Income</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px] gap-2.5">
                      <div className="space-y-1">
                        <label
                          htmlFor={descId}
                          className="block text-xs font-medium text-foreground-muted"
                        >
                          Description
                        </label>
                        <input
                          id={descId}
                          type="text"
                          autoComplete="off"
                          value={item.description}
                          onChange={(e) =>
                            handleUpdateItem(idx, "description", e.target.value)
                          }
                          placeholder="e.g. Groceries"
                          className="h-10 w-full text-sm sm:text-xs rounded-xl border border-border bg-surface px-3 text-foreground placeholder:text-foreground-muted focus:border-accent focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={amtId}
                          className="block text-xs font-medium text-foreground-muted"
                        >
                          Amount
                        </label>
                        <input
                          id={amtId}
                          type="number"
                          step="any"
                          min="0"
                          value={item.totalAmount || ""}
                          onChange={(e) =>
                            handleUpdateItem(
                              idx,
                              "totalAmount",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="h-10 w-full text-right text-sm sm:text-xs font-mono font-bold rounded-xl border border-border bg-surface px-3 text-foreground focus:border-accent focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Quick Category Pills */}
                    {quickCategoryPills.length > 0 && (
                      <div
                        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
                        aria-label="Quick category shortcuts"
                      >
                        {quickCategoryPills.map((catName) => (
                          <button
                            key={catName}
                            type="button"
                            onClick={() =>
                              handleUpdateItem(idx, "category", catName)
                            }
                            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-mono border whitespace-nowrap transition-colors cursor-pointer ${
                              item.category === catName
                                ? "border-accent bg-accent-soft text-accent font-semibold"
                                : "border-border bg-surface text-foreground-muted hover:text-foreground"
                            }`}
                          >
                            {catName}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2.5 items-end">
                      <div className="space-y-1">
                        <label
                          htmlFor={catId}
                          className="block text-xs font-medium text-foreground-muted"
                        >
                          Category
                        </label>
                        <select
                          id={catId}
                          value={item.category}
                          onChange={(e) =>
                            handleUpdateItem(idx, "category", e.target.value)
                          }
                          className="h-10 w-full text-sm sm:text-xs rounded-xl border border-border bg-surface px-2.5 text-foreground focus:border-accent focus:outline-none"
                        >
                          {categoryOptions.map((c) => (
                            <option key={c.id || c.name} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={dateId}
                          className="block text-xs font-medium text-foreground-muted"
                        >
                          Date
                        </label>
                        <input
                          id={dateId}
                          type="date"
                          value={item.date}
                          onChange={(e) =>
                            handleUpdateItem(idx, "date", e.target.value)
                          }
                          className="h-10 w-full text-sm sm:text-xs font-mono rounded-xl border border-border bg-surface px-2.5 text-foreground focus:border-accent focus:outline-none"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => setEditingIndex(null)}
                        className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Done</span>
                      </button>
                    </div>

                    {/* Inline Friend Split Editor */}
                    {!isIncome && item.nature !== "transfer" && (
                      <SplitEditor
                        splits={item.splits || []}
                        onChange={(newSplits) =>
                          handleUpdateSplits(idx, newSplits)
                        }
                        totalAmount={item.totalAmount}
                        friends={friends}
                      />
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 pl-2.5">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-foreground truncate">
                          {item.description || "Expense"}
                        </span>
                        <span className="text-xs font-mono text-foreground-muted px-2 py-0.5 border border-border rounded-md bg-surface-subtle">
                          {item.category}
                        </span>
                        {!isIncome && item.nature === "transfer" && (
                          <span className="text-xs font-mono font-semibold text-accent px-2 py-0.5 border border-accent/30 rounded-md bg-accent-soft/60">
                            Transfer
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono text-foreground-muted pt-0.5">
                        {item.date}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <div className="text-right mr-1">
                        <span
                          className={`font-mono text-sm font-bold tabular-nums ${
                            isIncome ? "text-positive" : "text-foreground"
                          }`}
                        >
                          {isIncome ? "+" : "−"}
                          {formatCurrency(item.totalAmount, currency)}
                        </span>
                        {item.splits && item.splits.length > 0 && (
                          <div className="text-xs font-mono text-foreground-muted">
                            Your share: {formatCurrency(item.userShare, currency)}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setEditingIndex(idx)}
                        className="h-11 w-11 sm:h-9 sm:w-9 flex items-center justify-center rounded-xl text-foreground-muted hover:text-foreground hover:bg-surface-subtle transition-colors cursor-pointer"
                        title="Edit transaction"
                        aria-label={`Edit ${item.description || "transaction"}`}
                      >
                        <Edit2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="h-11 w-11 sm:h-9 sm:w-9 flex items-center justify-center rounded-xl text-foreground-muted hover:text-negative hover:bg-negative-soft transition-colors cursor-pointer"
                        title="Remove transaction"
                        aria-label={`Remove ${item.description || "transaction"}`}
                      >
                        <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {!isEditing && item.splits && item.splits.length > 0 && (
                  <div className="mt-2.5 pl-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                    <div className="flex flex-wrap gap-1.5">
                      {item.splits.map((s, sIdx) => {
                        const isIOweThem = s.direction === "i_owe_them";
                        return (
                          <span
                            key={sIdx}
                            className={`font-semibold px-2.5 py-1 rounded-lg border ${
                              isIOweThem
                                ? "text-negative bg-negative-soft border-negative/25"
                                : "text-positive bg-positive-soft border-positive/25"
                            }`}
                          >
                            {isIOweThem
                              ? `You owe ${s.friendName} ${formatCurrency(
                                  s.amount,
                                  currency
                                )}`
                              : `${s.friendName} owes you ${formatCurrency(
                                  s.amount,
                                  currency
                                )}`}
                          </span>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSplitEqually(idx)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border border-border bg-surface-subtle hover:bg-surface-hover text-xs font-mono font-medium text-accent transition-colors cursor-pointer"
                    >
                      Split equally
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Subtotal Line */}
        <div className="border-t border-border pt-3 flex items-center justify-between text-xs">
          <div>
            <span className="font-mono text-xs uppercase tracking-wider text-foreground-muted">
              Total ({totalItemsCount} {totalItemsCount === 1 ? "item" : "items"})
            </span>
            {totalUserShare !== totalAmount && (
              <p className="text-xs font-mono text-foreground-muted pt-0.5">
                Your share:{" "}
                <strong className="text-foreground">
                  {formatCurrency(totalUserShare, currency)}
                </strong>
              </p>
            )}
          </div>
          <div className="text-right">
            <span className="font-mono text-lg font-bold text-foreground tabular-nums">
              {formatCurrency(totalAmount, currency)}
            </span>
          </div>
        </div>

        {hasInvalidAmount && (
          <p className="text-xs font-mono text-negative" role="alert">
            Each entry must have an amount greater than 0 before saving.
          </p>
        )}

        {hasOverAllocatedSplits && (
          <p className="text-xs font-mono text-negative" role="alert">
            Friend split amounts cannot exceed an entry&apos;s total bill amount.
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            className="flex-1 flex items-center justify-center gap-2 min-h-[44px] h-11 rounded-xl bg-primary hover:bg-primary/90 text-xs sm:text-sm font-semibold text-primary-foreground tab-card-3d disabled:opacity-50 cursor-pointer"
            onClick={handleConfirmAll}
            disabled={
              isSaving ||
              hasInvalidAmount ||
              hasOverAllocatedSplits ||
              totalAmount <= 0
            }
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            <span>
              Save {totalItemsCount === 1 ? "Transaction" : `All (${totalItemsCount})`}
            </span>
          </button>

          <button
            type="button"
            className="min-h-[44px] h-11 px-4 rounded-xl border border-border bg-surface-subtle hover:bg-surface-hover text-xs sm:text-sm font-medium text-foreground-muted hover:text-foreground transition-colors flex items-center gap-1.5 cursor-pointer"
            onClick={onCancel}
            disabled={isSaving}
          >
            <X className="h-4 w-4" />
            <span>Discard</span>
          </button>
        </div>
      </div>
    </div>
  );
}
