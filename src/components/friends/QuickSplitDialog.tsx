"use client";

import React, { useEffect, useId, useState } from "react";
import { Friend, SplitDirection } from "@/types";
import { useCategories } from "@/hooks/useCategories";
import { useAddTransaction } from "@/hooks/useTransactions";
import { useAddFriendIOU, useFriends } from "@/hooks/useFriends";
import { formatCurrency } from "@/lib/currency";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Check, HandCoins, Loader2, Receipt } from "lucide-react";
import { toast } from "sonner";

interface QuickSplitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currency: string;
  defaultFriend?: Friend | null;
}

type EntryMode = "expense" | "iou";

export function QuickSplitDialog({
  open,
  onOpenChange,
  currency,
  defaultFriend = null,
}: QuickSplitDialogProps) {
  const uid = useId();
  const friendInputId = `${uid}-friend`;
  const friendsListId = `${uid}-friends-list`;
  const descId = `${uid}-desc`;
  const totalAmtId = `${uid}-total`;
  const shareAmtId = `${uid}-share`;
  const catId = `${uid}-cat`;
  const dateId = `${uid}-date`;

  const { data: categories = [] } = useCategories();
  const { data: friends = [] } = useFriends();
  const addTransactionMutation = useAddTransaction();
  const addIOUMutation = useAddFriendIOU();

  const [mode, setMode] = useState<EntryMode>("expense");
  const [friendName, setFriendName] = useState("");
  const [description, setDescription] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [otherShare, setOtherShare] = useState("");
  const [splitEqually, setSplitEqually] = useState(true);
  const [paidBy, setPaidBy] = useState<"you" | "friend">("you");
  const [iouDirection, setIouDirection] =
    useState<SplitDirection>("they_owe_me");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);

  useEffect(() => {
    if (open) {
      setFriendName(defaultFriend?.name || "");
      setDescription("");
      setTotalAmount("");
      setOtherShare("");
      setSplitEqually(true);
      setPaidBy("you");
      setIouDirection("they_owe_me");
      setDate(new Date().toISOString().split("T")[0]);
      if (categories.length > 0 && !category) {
        const preferred =
          categories.find((c) => /food|dining|general/i.test(c.name)) ||
          categories[0];
        setCategory(preferred.name);
      }
    }
  }, [open, defaultFriend, categories, category]);

  useEffect(() => {
    if (!splitEqually) return;
    const total = parseFloat(totalAmount);
    if (!isNaN(total) && total > 0) {
      setOtherShare((total / 2).toFixed(2));
    } else {
      setOtherShare("");
    }
  }, [totalAmount, splitEqually]);

  const parsedTotal = parseFloat(totalAmount) || 0;
  const parsedShare = parseFloat(otherShare) || 0;
  const isSubmitting =
    addTransactionMutation.isPending || addIOUMutation.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedFriend = friendName.trim();
    if (!trimmedFriend) {
      toast.error("Please enter a friend's name");
      return;
    }

    if (mode === "iou") {
      if (parsedTotal <= 0) {
        toast.error("Please enter a positive amount");
        return;
      }

      try {
        await addIOUMutation.mutateAsync({
          friendId:
            defaultFriend &&
            defaultFriend.name.toLowerCase() === trimmedFriend.toLowerCase()
              ? defaultFriend.id
              : undefined,
          friendName: trimmedFriend,
          amount: parsedTotal,
          direction: iouDirection,
          note:
            description.trim() ||
            (iouDirection === "they_owe_me"
              ? "Lent cash"
              : "Borrowed cash"),
          date: new Date(date),
        });
        toast.success(
          `Recorded ${formatCurrency(parsedTotal, currency)} IOU with ${trimmedFriend}`
        );
        onOpenChange(false);
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to save IOU";
        toast.error(msg);
      }
      return;
    }

    // Shared Expense Mode
    if (parsedTotal <= 0) {
      toast.error("Please enter a positive total amount");
      return;
    }
    if (parsedShare <= 0 || parsedShare > parsedTotal) {
      toast.error("Split share must be between 0 and the total bill");
      return;
    }

    const matchedFriend = friends.find(
      (f) => f.name.toLowerCase() === trimmedFriend.toLowerCase()
    );

    const direction: SplitDirection =
      paidBy === "you" ? "they_owe_me" : "i_owe_them";
    const userShare =
      paidBy === "you"
        ? Math.max(0, Number((parsedTotal - parsedShare).toFixed(2)))
        : parsedShare;

    try {
      await addTransactionMutation.mutateAsync({
        type: "expense",
        amount: paidBy === "you" ? parsedTotal : parsedShare,
        userShare,
        description: description.trim() || `Split with ${trimmedFriend}`,
        category: category || categories[0]?.name || "Miscellaneous",
        date: new Date(date),
        rawInput: `Friends quick split: ${description.trim() || trimmedFriend}`,
        source: "manual",
        splits: [
          {
            friendId: matchedFriend?.id,
            friendName: trimmedFriend,
            amount: parsedShare,
            direction,
          },
        ],
      });

      toast.success(
        `Shared expense saved with ${trimmedFriend} (${formatCurrency(
          parsedShare,
          currency
        )})`
      );
      onOpenChange(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to save shared expense";
      toast.error(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-surface border-border rounded-2xl p-6 max-h-[90dvh] overflow-y-auto">
        <DialogHeader className="border-b border-border pb-3 text-left">
          <div className="flex items-center gap-2.5 pr-6">
            <div className="h-9 w-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
              {mode === "expense" ? (
                <Receipt className="h-4 w-4" />
              ) : (
                <HandCoins className="h-4 w-4" />
              )}
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                {defaultFriend
                  ? `Log with ${defaultFriend.name}`
                  : "Add Friend / Log Split"}
              </DialogTitle>
              <DialogDescription className="text-xs text-foreground-muted mt-0.5">
                {mode === "expense"
                  ? "Logs your share to spending analytics and updates friend balance."
                  : "Pure cash loan or IOU — updates friend balance without inflating monthly spend."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Mode Selector */}
        <div
          role="group"
          aria-label="Entry type"
          className="grid grid-cols-2 rounded-xl border border-border bg-surface-subtle/60 p-1 text-xs font-mono"
        >
          <button
            type="button"
            onClick={() => setMode("expense")}
            aria-pressed={mode === "expense"}
            className={`min-h-[38px] rounded-lg font-semibold transition-colors cursor-pointer ${
              mode === "expense"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-foreground-muted hover:text-foreground"
            }`}
          >
            Shared Expense
          </button>
          <button
            type="button"
            onClick={() => setMode("iou")}
            aria-pressed={mode === "iou"}
            className={`min-h-[38px] rounded-lg font-semibold transition-colors cursor-pointer ${
              mode === "iou"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-foreground-muted hover:text-foreground"
            }`}
          >
            Direct Loan / IOU
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Friend Name */}
          <div className="space-y-1.5">
            <label
              htmlFor={friendInputId}
              className="block text-xs font-mono uppercase text-foreground-muted"
            >
              Friend Name
            </label>
            <input
              id={friendInputId}
              list={friendsListId}
              type="text"
              autoComplete="off"
              required
              disabled={Boolean(defaultFriend)}
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              placeholder="e.g. Alex"
              className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-base sm:text-sm text-foreground placeholder:text-foreground-muted focus:border-accent focus:outline-none disabled:opacity-70"
            />
            {friends.length > 0 && (
              <datalist id={friendsListId}>
                {friends.map((f) => (
                  <option key={f.id} value={f.name} />
                ))}
              </datalist>
            )}
          </div>

          {mode === "expense" ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor={descId}
                    className="block text-xs font-mono uppercase text-foreground-muted"
                  >
                    Description
                  </label>
                  <input
                    id={descId}
                    type="text"
                    autoComplete="off"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Dinner"
                    className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-base sm:text-sm text-foreground placeholder:text-foreground-muted focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor={totalAmtId}
                    className="block text-xs font-mono uppercase text-foreground-muted"
                  >
                    Total Bill ({currency})
                  </label>
                  <input
                    id={totalAmtId}
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-base sm:text-sm font-mono font-bold text-foreground focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              {/* Who Paid */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaidBy("you")}
                  aria-pressed={paidBy === "you"}
                  className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    paidBy === "you"
                      ? "border-positive/40 bg-positive-soft text-positive"
                      : "border-border bg-surface-subtle/50 text-foreground-muted hover:text-foreground"
                  }`}
                >
                  You paid
                </button>
                <button
                  type="button"
                  onClick={() => setPaidBy("friend")}
                  aria-pressed={paidBy === "friend"}
                  className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    paidBy === "friend"
                      ? "border-negative/40 bg-negative-soft text-negative"
                      : "border-border bg-surface-subtle/50 text-foreground-muted hover:text-foreground"
                  }`}
                >
                  {friendName.trim() || "Friend"} paid
                </button>
              </div>

              {/* Share */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={shareAmtId}
                    className="text-xs font-mono uppercase text-foreground-muted"
                  >
                    {paidBy === "you"
                      ? `${friendName.trim() || "Friend"} owes you`
                      : `You owe ${friendName.trim() || "friend"}`}
                  </label>
                  <button
                    type="button"
                    onClick={() => setSplitEqually((prev) => !prev)}
                    className={`text-xs font-mono px-2 py-0.5 rounded-lg border cursor-pointer ${
                      splitEqually
                        ? "border-accent/40 bg-accent-soft text-accent font-semibold"
                        : "border-border bg-surface text-foreground-muted"
                    }`}
                  >
                    50 / 50
                  </button>
                </div>
                <input
                  id={shareAmtId}
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={otherShare}
                  onChange={(e) => {
                    setSplitEqually(false);
                    setOtherShare(e.target.value);
                  }}
                  placeholder="0"
                  className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-base sm:text-sm font-mono font-bold text-foreground focus:border-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor={catId}
                    className="block text-xs font-mono uppercase text-foreground-muted"
                  >
                    Category
                  </label>
                  <select
                    id={catId}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3 text-sm text-foreground focus:border-accent focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id || c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor={dateId}
                    className="block text-xs font-mono uppercase text-foreground-muted"
                  >
                    Date
                  </label>
                  <input
                    id={dateId}
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3 text-sm font-mono text-foreground focus:border-accent focus:outline-none"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Direct IOU Mode */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIouDirection("they_owe_me")}
                  aria-pressed={iouDirection === "they_owe_me"}
                  className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    iouDirection === "they_owe_me"
                      ? "border-positive/40 bg-positive-soft text-positive"
                      : "border-border bg-surface-subtle/50 text-foreground-muted hover:text-foreground"
                  }`}
                >
                  You lent (Owes you)
                </button>
                <button
                  type="button"
                  onClick={() => setIouDirection("i_owe_them")}
                  aria-pressed={iouDirection === "i_owe_them"}
                  className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    iouDirection === "i_owe_them"
                      ? "border-negative/40 bg-negative-soft text-negative"
                      : "border-border bg-surface-subtle/50 text-foreground-muted hover:text-foreground"
                  }`}
                >
                  You borrowed (You owe)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor={totalAmtId}
                    className="block text-xs font-mono uppercase text-foreground-muted"
                  >
                    Amount ({currency})
                  </label>
                  <input
                    id={totalAmtId}
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-base sm:text-sm font-mono font-bold text-foreground focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor={dateId}
                    className="block text-xs font-mono uppercase text-foreground-muted"
                  >
                    Date
                  </label>
                  <input
                    id={dateId}
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3 text-sm font-mono text-foreground focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={descId}
                  className="block text-xs font-mono uppercase text-foreground-muted"
                >
                  Note
                </label>
                <input
                  id={descId}
                  type="text"
                  autoComplete="off"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Cash loan for cab"
                  className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-base sm:text-sm text-foreground placeholder:text-foreground-muted focus:border-accent focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 min-h-[44px] h-11 rounded-xl bg-primary hover:bg-primary/90 text-xs sm:text-sm font-semibold text-primary-foreground flex items-center justify-center gap-1.5 transition-colors tab-card-3d disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              <span>
                {mode === "expense" ? "Save Shared Expense" : "Save Direct IOU"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="min-h-[44px] h-11 px-4 rounded-xl border border-border bg-surface-subtle text-xs sm:text-sm font-medium text-foreground-muted hover:text-foreground transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
