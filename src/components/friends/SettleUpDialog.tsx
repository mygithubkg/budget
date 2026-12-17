"use client";

import React, { useEffect, useId, useState } from "react";
import { Friend } from "@/types";
import { useSettleUp } from "@/hooks/useFriends";
import { formatCurrency } from "@/lib/currency";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Check, HandCoins, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface SettleUpDialogProps {
  friend: Friend | null;
  currency: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SettleUpDialog({
  friend,
  currency,
  open,
  onOpenChange,
}: SettleUpDialogProps) {
  const amountId = useId();
  const noteId = useId();
  const settleUpMutation = useSettleUp();

  const [settleAmount, setSettleAmount] = useState("");
  const [settleNote, setSettleNote] = useState("Settled up");

  useEffect(() => {
    if (open && friend) {
      setSettleAmount(
        friend.balance !== 0 ? Math.abs(friend.balance).toString() : ""
      );
      setSettleNote("Settled up");
    }
  }, [open, friend]);

  if (!friend) return null;

  const absBalance = Math.abs(friend.balance);
  const parsedAmt = parseFloat(settleAmount);
  const isPositiveNum = !isNaN(parsedAmt) && parsedAmt > 0;
  const exceedsBalance =
    absBalance > 0 && isPositiveNum && parsedAmt > absBalance + 0.001;
  const isSettledAlready = friend.balance === 0;
  const remainingAfter = Math.max(0, absBalance - (isPositiveNum ? parsedAmt : 0));

  const directionSubtitle =
    friend.balance > 0
      ? `Record payment received from ${friend.name} to you.`
      : friend.balance < 0
      ? `Record payment sent from you to ${friend.name}.`
      : `All balances with ${friend.name} are currently settled.`;

  const handleConfirmSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSettledAlready) return;

    if (!isPositiveNum) {
      toast.error("Please enter a valid positive amount");
      return;
    }

    if (exceedsBalance) {
      toast.error("Settlement amount cannot exceed the current balance");
      return;
    }

    try {
      await settleUpMutation.mutateAsync({
        friendId: friend.id,
        amount: parsedAmt,
        note: settleNote.trim() || "Settled up",
      });

      toast.success(
        `Settlement of ${formatCurrency(parsedAmt, currency)} saved for ${
          friend.name
        }`
      );
      onOpenChange(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to save settlement";
      toast.error(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-surface border-border rounded-2xl p-6">
        <DialogHeader className="border-b border-border pb-3 text-left">
          <div className="flex items-center gap-2.5 pr-6">
            <div className="h-9 w-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <HandCoins className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                Settle with {friend.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-foreground-muted mt-0.5">
                {directionSubtitle}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="rounded-xl bg-surface-subtle/60 border border-border p-3.5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-foreground-muted">
              Current Balance
            </p>
            <p
              className={`text-base sm:text-lg font-bold font-mono mt-0.5 tabular-nums ${
                friend.balance > 0
                  ? "text-positive"
                  : friend.balance < 0
                  ? "text-negative"
                  : "text-foreground"
              }`}
            >
              {friend.balance > 0
                ? `+${formatCurrency(friend.balance, currency)} (Owes you)`
                : friend.balance < 0
                ? `−${formatCurrency(absBalance, currency)} (You owe)`
                : "All settled"}
            </p>
          </div>

          {!isSettledAlready && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSettleAmount((absBalance / 2).toFixed(2))}
                className="min-h-[36px] text-xs font-mono font-semibold text-foreground-muted hover:text-foreground px-3 py-1 rounded-lg border border-border bg-surface cursor-pointer transition-colors"
              >
                50%
              </button>
              <button
                type="button"
                onClick={() => setSettleAmount(absBalance.toString())}
                className="min-h-[36px] text-xs font-mono font-semibold text-accent px-3 py-1 rounded-lg border border-accent/30 bg-accent-soft cursor-pointer transition-colors"
              >
                Full
              </button>
            </div>
          )}
        </div>

        <form onSubmit={handleConfirmSettle} className="space-y-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor={amountId}
              className="block text-xs font-mono uppercase text-foreground-muted"
            >
              Amount ({currency})
            </label>
            <input
              id={amountId}
              type="number"
              step="any"
              min="0.01"
              required
              disabled={isSettledAlready}
              value={settleAmount}
              onChange={(e) => setSettleAmount(e.target.value)}
              className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-base sm:text-sm font-mono font-bold text-foreground focus:border-accent focus:outline-none disabled:opacity-50"
            />
          </div>

          {exceedsBalance ? (
            <p className="text-xs font-mono text-negative" role="alert">
              Exceeds current balance of {formatCurrency(absBalance, currency)}.
              Enter {formatCurrency(absBalance, currency)} or less.
            </p>
          ) : (
            !isSettledAlready &&
            isPositiveNum && (
              <p className="text-xs font-mono text-foreground-muted">
                After payment:{" "}
                <strong className="text-foreground">
                  {remainingAfter <= 0.005
                    ? "All settled (0)"
                    : `${formatCurrency(remainingAfter, currency)} ${
                        friend.balance > 0 ? "still owed to you" : "you still owe"
                      }`}
                </strong>
              </p>
            )
          )}

          <div className="space-y-1.5">
            <label
              htmlFor={noteId}
              className="block text-xs font-mono uppercase text-foreground-muted"
            >
              Note
            </label>
            <input
              id={noteId}
              type="text"
              autoComplete="off"
              disabled={isSettledAlready}
              value={settleNote}
              onChange={(e) => setSettleNote(e.target.value)}
              placeholder="e.g. Paid via UPI / Cash"
              className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-base sm:text-sm text-foreground placeholder:text-foreground-muted focus:border-accent focus:outline-none disabled:opacity-50"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={
                settleUpMutation.isPending ||
                isSettledAlready ||
                !isPositiveNum ||
                exceedsBalance
              }
              className="flex-1 min-h-[44px] h-11 rounded-xl bg-primary hover:bg-primary/90 text-xs sm:text-sm font-semibold text-primary-foreground flex items-center justify-center gap-1.5 transition-colors tab-card-3d disabled:opacity-50 cursor-pointer"
            >
              {settleUpMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              <span>Save Settlement</span>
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
