"use client";

import React, { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Plus, Trash2, Loader2, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useCategories } from "@/hooks/useCategories";
import { useFriends } from "@/hooks/useFriends";
import { useAddTransaction } from "@/hooks/useTransactions";
import { useAuth } from "@/contexts/AuthContext";
import { formatCurrency } from "@/lib/currency";
import { toast } from "sonner";
import { SplitDirection } from "@/types";

interface AddTransactionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const QUICK_AMOUNTS = [100, 500, 1000, 2500];

export function AddTransactionSheet({
  open,
  onOpenChange,
}: AddTransactionSheetProps) {
  const { userProfile } = useAuth();
  const { data: categories = [] } = useCategories();
  const { data: friends = [] } = useFriends();
  const addTransactionMutation = useAddTransaction();

  const [type, setType] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState<string>("");
  const [userShare, setUserShare] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [date, setDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [splits, setSplits] = useState<
    { friendName: string; amount: number; direction?: SplitDirection }[]
  >([]);

  const [newSplitFriend, setNewSplitFriend] = useState("");
  const [newSplitAmount, setNewSplitAmount] = useState("");
  const [newSplitDirection, setNewSplitDirection] = useState<SplitDirection>("they_owe_me");

  const handleAddSplit = () => {
    if (!newSplitFriend.trim()) {
      toast.error("Friend name is required");
      return;
    }
    const splitVal = parseFloat(newSplitAmount);
    if (isNaN(splitVal) || splitVal <= 0) {
      toast.error("Enter a valid split amount");
      return;
    }

    const updatedSplits = [
      ...splits,
      { friendName: newSplitFriend.trim(), amount: splitVal, direction: newSplitDirection },
    ];
    setSplits(updatedSplits);
    setNewSplitFriend("");
    setNewSplitAmount("");
    setNewSplitDirection("they_owe_me");

    const totalVal = parseFloat(amount) || 0;
    const currentFriendTotal = updatedSplits.reduce((acc, s) => acc + s.amount, 0);
    setUserShare(Math.max(0, totalVal - currentFriendTotal).toString());
  };

  const handleSplitEqually = () => {
    const totalVal = parseFloat(amount) || 0;
    if (totalVal <= 0 || splits.length === 0) return;
    const peopleCount = splits.length + 1;
    const perPerson = Number((totalVal / peopleCount).toFixed(2));
    const nextSplits = splits.map((s) => ({ ...s, amount: perPerson }));
    setSplits(nextSplits);
    const remaining = Math.max(0, Number((totalVal - perPerson * nextSplits.length).toFixed(2)));
    setUserShare(remaining.toString());
  };

  const handleRemoveSplit = (idx: number) => {
    const removedAmount = splits[idx].amount;
    setSplits((prev) => prev.filter((_, i) => i !== idx));
    const currentMyShare = parseFloat(userShare) || 0;
    setUserShare((currentMyShare + removedAmount).toString());
  };

  const handleAmountChange = (val: string) => {
    setAmount(val);
    const num = parseFloat(val) || 0;
    const friendsTotal = splits.reduce((acc, s) => acc + s.amount, 0);
    setUserShare(Math.max(0, num - friendsTotal).toString());
  };

  const handleAddQuickAmount = (delta: number) => {
    const current = parseFloat(amount) || 0;
    handleAmountChange(String(current + delta));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalAmount = parseFloat(amount);
    if (isNaN(totalAmount) || totalAmount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }
    if (!description.trim()) {
      toast.error("Please enter a description");
      return;
    }
    if (!category) {
      toast.error("Please select a category");
      return;
    }

    const calculatedUserShare = parseFloat(userShare) || totalAmount;

    try {
      await addTransactionMutation.mutateAsync({
        type,
        amount: totalAmount,
        userShare: calculatedUserShare,
        description: description.trim(),
        category,
        date: new Date(date),
        rawInput: `Manual: ${description.trim()} (${type})`,
        source: "manual",
        splits: splits.map((s) => ({
          friendId:
            friends.find((f) => f.name.toLowerCase() === s.friendName.toLowerCase())?.id || "",
          friendName: s.friendName,
          amount: s.amount,
          direction: s.direction || "they_owe_me",
        })),
      });

      toast.success(
        `Saved ${formatCurrency(totalAmount, userProfile?.currency)}`
      );
      setAmount("");
      setUserShare("");
      setDescription("");
      setCategory("");
      setSplits([]);
      onOpenChange(false);
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to save transaction");
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-lg overflow-y-auto bg-surface border-l border-border text-foreground p-6">
        <SheetHeader className="pb-4 border-b border-border">
          <SheetTitle className="font-display text-xl font-medium text-foreground">
            Add Transaction
          </SheetTitle>
          <SheetDescription className="text-xs text-foreground-muted">
            Save an expense or income directly to your transactions.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          {/* 3D Expense / Income Toggle */}
          <div className="grid grid-cols-2 rounded-xl border border-border bg-surface-subtle p-1 text-xs font-mono gap-1">
            <button
              type="button"
              onClick={() => setType("expense")}
              className={`flex items-center justify-center gap-1.5 h-10 rounded-lg transition-all cursor-pointer ${
                type === "expense"
                  ? "bg-negative text-white font-semibold shadow-xs"
                  : "text-foreground-muted hover:text-foreground"
              }`}
            >
              <ArrowDownRight className="h-3.5 w-3.5" />
              <span>Expense</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setType("income");
                setSplits([]);
              }}
              className={`flex items-center justify-center gap-1.5 h-10 rounded-lg transition-all cursor-pointer ${
                type === "income"
                  ? "bg-positive text-white font-semibold shadow-xs"
                  : "text-foreground-muted hover:text-foreground"
              }`}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>Income</span>
            </button>
          </div>

          {/* Amount + Quick Add Chips */}
          <div className="space-y-2">
            <label className="block text-[11px] font-mono uppercase text-foreground-muted tracking-wider">
              Amount ({userProfile?.currency || "INR"})
            </label>
            <input
              type="number"
              step="any"
              placeholder="0.00"
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
              className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-base font-mono font-bold text-foreground focus:border-accent focus:outline-none"
              required
            />
            <div className="flex items-center gap-1.5 flex-wrap">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleAddQuickAmount(val)}
                  className="px-2.5 py-1 rounded-lg border border-border bg-surface-subtle/60 hover:bg-surface-subtle text-[11px] font-mono text-foreground-muted hover:text-foreground transition-colors cursor-pointer"
                >
                  +{val}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-mono uppercase text-foreground-muted tracking-wider">
              Description
            </label>
            <input
              placeholder="e.g. Dinner, Groceries, Monthly Salary"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-sm text-foreground focus:border-accent focus:outline-none"
            />
          </div>

          {/* Category + Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-mono uppercase text-foreground-muted tracking-wider">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3 text-xs text-foreground focus:border-accent focus:outline-none"
                required
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id || cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-mono uppercase text-foreground-muted tracking-wider">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3 text-xs font-mono text-foreground focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {/* Splits section (Expenses only) */}
          {type === "expense" && (
            <div className="rounded-xl border border-border bg-surface-subtle/50 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-semibold uppercase text-foreground tracking-wider">
                  Split with Friends (Optional)
                </span>
                <div className="flex items-center gap-2">
                  {splits.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSplitEqually}
                      className="text-[10px] font-mono font-semibold text-accent hover:underline cursor-pointer"
                    >
                      Split equally
                    </button>
                  )}
                  <span className="text-[11px] font-mono text-foreground-muted">
                    Your share: {formatCurrency(parseFloat(userShare) || 0, userProfile?.currency)}
                  </span>
                </div>
              </div>

              {splits.length > 0 && (
                <div className="space-y-1.5 divide-y divide-border">
                  {splits.map((s, idx) => {
                    const isIOweThem = s.direction === "i_owe_them";
                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between pt-1.5 text-xs font-mono"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-foreground">{s.friendName}</span>
                          <span
                            className={`text-[10px] uppercase px-1.5 py-0.5 rounded-md border font-semibold ${
                              isIOweThem
                                ? "border-negative/30 bg-negative-soft text-negative"
                                : "border-positive/30 bg-positive-soft text-positive"
                            }`}
                          >
                            {isIOweThem ? "You owe" : "Owes you"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono font-bold ${
                              isIOweThem ? "text-negative" : "text-positive"
                            }`}
                          >
                            {formatCurrency(s.amount, userProfile?.currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSplit(idx)}
                            className="text-foreground-muted hover:text-negative cursor-pointer"
                            aria-label={`Remove ${s.friendName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap sm:flex-nowrap gap-1.5 pt-1">
                <input
                  placeholder="Friend name"
                  value={newSplitFriend}
                  onChange={(e) => setNewSplitFriend(e.target.value)}
                  className="h-9 text-xs flex-1 min-w-[100px] rounded-xl border border-border bg-surface px-2.5 text-foreground focus:outline-none"
                />
                <input
                  type="number"
                  placeholder="Amount"
                  value={newSplitAmount}
                  onChange={(e) => setNewSplitAmount(e.target.value)}
                  className="h-9 text-xs w-20 rounded-xl border border-border bg-surface px-2.5 font-mono text-foreground focus:outline-none"
                />
                <select
                  value={newSplitDirection}
                  onChange={(e) => setNewSplitDirection(e.target.value as SplitDirection)}
                  className="h-9 text-[10px] font-mono uppercase font-semibold rounded-xl border border-border bg-surface px-2 text-foreground focus:outline-none"
                >
                  <option value="they_owe_me">Owes you</option>
                  <option value="i_owe_them">You owe</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddSplit}
                  className="h-9 px-3 rounded-xl border border-border bg-surface hover:bg-surface-hover text-foreground flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="Add friend split"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* 3D Submit */}
          <button
            type="submit"
            disabled={addTransactionMutation.isPending}
            className={`w-full h-11 rounded-xl font-semibold text-xs text-white flex items-center justify-center gap-2 transition-all tab-card-3d disabled:opacity-50 cursor-pointer ${
              type === "income"
                ? "bg-positive hover:bg-positive/90"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            }`}
          >
            {addTransactionMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Save {type === "income" ? "Income" : "Expense"}</span>
          </button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
