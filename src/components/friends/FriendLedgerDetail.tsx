"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { Friend, FriendLedgerEntry } from "@/types";
import {
  useDeleteFriend,
  useDeleteSettlement,
  useFriendLedger,
  useRenameFriend,
} from "@/hooks/useFriends";
import { formatCurrency } from "@/lib/currency";
import { format } from "date-fns";
import {
  ArrowUpRight,
  Calendar,
  Check,
  History,
  Pencil,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";

interface FriendLedgerDetailProps {
  friend: Friend;
  currency: string;
  onSettle: () => void;
  onShare: () => void;
  onQuickLog: () => void;
  onFriendDeleted?: () => void;
  inSheet?: boolean;
}

export function FriendLedgerDetail({
  friend,
  currency,
  onSettle,
  onShare,
  onQuickLog,
  onFriendDeleted,
  inSheet = false,
}: FriendLedgerDetailProps) {
  const renameInputId = useId();
  const { data: ledger = [], isLoading } = useFriendLedger(friend.id);
  const deleteSettlementMutation = useDeleteSettlement();
  const renameFriendMutation = useRenameFriend();
  const deleteFriendMutation = useDeleteFriend();

  const [isRenaming, setIsRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(friend.name);
  const [confirmDeleteFriend, setConfirmDeleteFriend] = useState(false);
  const [confirmReverseId, setConfirmReverseId] = useState<string | null>(null);

  const isSettled = Math.abs(friend.balance) <= 0.005;

  const handleSaveRename = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === friend.name) {
      setIsRenaming(false);
      return;
    }
    try {
      await renameFriendMutation.mutateAsync({
        friendId: friend.id,
        newName: trimmed,
      });
      toast.success(`Renamed friend to ${trimmed}`);
      setIsRenaming(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not rename friend";
      toast.error(msg);
    }
  };

  const handleDeleteFriend = async () => {
    try {
      await deleteFriendMutation.mutateAsync({ friendId: friend.id });
      toast.success(`Removed ${friend.name} from friends`);
      setConfirmDeleteFriend(false);
      onFriendDeleted?.();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not remove friend";
      toast.error(msg);
    }
  };

  const handleReverseSettlement = async (entry: FriendLedgerEntry) => {
    try {
      await deleteSettlementMutation.mutateAsync({
        friendId: friend.id,
        entry,
      });
      toast.success("Settlement reversed and balance restored");
      setConfirmReverseId(null);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Could not reverse settlement";
      toast.error(msg);
    }
  };

  return (
    <div className="flex-1 flex flex-col space-y-4 min-h-0">
      {/* Friend Header & Actions */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between border-b border-border pb-4 gap-3 ${
          inSheet ? "pr-10" : ""
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 w-11 rounded-xl border border-border bg-surface-subtle flex items-center justify-center font-mono text-sm font-bold text-foreground shrink-0">
            {friend.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            {isRenaming ? (
              <form
                onSubmit={handleSaveRename}
                className="flex items-center gap-1.5"
              >
                <label htmlFor={renameInputId} className="sr-only">
                  Friend name
                </label>
                <input
                  id={renameInputId}
                  type="text"
                  autoComplete="off"
                  autoFocus
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="h-9 rounded-lg border border-border bg-surface-subtle/60 px-2.5 text-sm font-semibold text-foreground focus:border-accent focus:outline-none w-36 sm:w-44"
                />
                <button
                  type="submit"
                  disabled={renameFriendMutation.isPending}
                  aria-label="Save friend name"
                  className="h-9 w-9 flex items-center justify-center rounded-lg bg-primary text-primary-foreground cursor-pointer disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsRenaming(false);
                    setNameDraft(friend.name);
                  }}
                  aria-label="Cancel rename"
                  className="h-9 w-9 flex items-center justify-center rounded-lg border border-border bg-surface text-foreground-muted hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-semibold text-foreground truncate">
                  {friend.name}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(friend.name);
                    setIsRenaming(true);
                  }}
                  aria-label={`Rename ${friend.name}`}
                  title="Rename friend"
                  className="h-7 w-7 flex items-center justify-center rounded-lg text-foreground-muted hover:text-foreground hover:bg-surface-subtle transition-colors cursor-pointer shrink-0"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                {isSettled && !confirmDeleteFriend && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteFriend(true)}
                    aria-label={`Remove ${friend.name}`}
                    title="Remove settled friend"
                    className="h-7 w-7 flex items-center justify-center rounded-lg text-foreground-muted hover:text-negative hover:bg-negative-soft transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}

            {confirmDeleteFriend ? (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs font-mono text-negative">
                  Remove {friend.name}?
                </span>
                <button
                  type="button"
                  onClick={handleDeleteFriend}
                  disabled={deleteFriendMutation.isPending}
                  className="px-2 py-0.5 rounded-md bg-negative text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteFriend(false)}
                  className="px-2 py-0.5 rounded-md border border-border text-xs text-foreground-muted cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <p className="text-xs text-foreground-muted truncate">
                Shared transactions &amp; payment history
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onQuickLog}
            className="min-h-[40px] px-3 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-accent" />
            <span>Log Split / IOU</span>
          </button>

          <button
            type="button"
            onClick={onShare}
            className="min-h-[40px] px-3 rounded-xl border border-border bg-surface-subtle hover:bg-surface-hover text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5 text-accent" />
            <span>Share Summary</span>
          </button>

          {!isSettled && (
            <button
              type="button"
              onClick={onSettle}
              className="min-h-[40px] px-4 rounded-xl bg-primary hover:bg-primary/90 text-xs font-semibold text-primary-foreground transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>Settle Up</span>
            </button>
          )}
        </div>
      </div>

      {/* Balance Summary Card */}
      <div className="rounded-xl border border-border bg-surface-subtle/60 p-4 flex items-center justify-between gap-3">
        <div>
          <span className="text-foreground-muted font-mono text-xs uppercase tracking-wider">
            Current Balance
          </span>
          <p
            className={`font-mono font-bold text-xl mt-0.5 tabular-nums ${
              friend.balance > 0
                ? "text-positive"
                : friend.balance < 0
                ? "text-negative"
                : "text-foreground"
            }`}
          >
            {friend.balance > 0 ? "+" : friend.balance < 0 ? "−" : ""}
            {formatCurrency(Math.abs(friend.balance), currency)}
            <span className="text-xs font-sans font-normal text-foreground-muted ml-2">
              {friend.balance > 0
                ? "(Owes you)"
                : friend.balance < 0
                ? "(You owe)"
                : "(All settled)"}
            </span>
          </p>
        </div>

        <div className="text-right shrink-0">
          <span className="text-foreground-muted font-mono text-xs px-2.5 py-1 rounded-full border border-border bg-surface">
            {ledger.length} {ledger.length === 1 ? "entry" : "entries"}
          </span>
        </div>
      </div>

      {/* Chronological Ledger */}
      <div className="flex-1 flex flex-col min-h-0 space-y-2">
        <div className="flex items-center justify-between text-xs font-mono text-foreground-muted uppercase tracking-wider px-1 border-b border-border pb-2">
          <span>Activity</span>
          <span>Amount</span>
        </div>

        <div
          className={`overflow-y-auto space-y-1 pr-1 divide-y divide-border ${
            inSheet ? "max-h-[45dvh]" : "max-h-[380px]"
          }`}
        >
          {isLoading ? (
            <div
              className="space-y-2 py-4"
              role="status"
              aria-label="Loading friend activity"
            >
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-12 bg-surface-subtle border border-border rounded-xl animate-pulse motion-reduce:animate-none"
                />
              ))}
            </div>
          ) : ledger.length === 0 ? (
            <div className="py-10 text-center text-xs text-foreground-muted">
              <History className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p>No shared transactions yet with {friend.name}.</p>
            </div>
          ) : (
            ledger.map((entry) => {
              const isSettle = entry.type === "settle";
              const isBorrow =
                entry.type === "borrow" || entry.direction === "i_owe_them";
              const entryDate =
                entry.date instanceof Date
                  ? entry.date
                  : new Date(entry.date as unknown as string);
              const formattedDate = format(entryDate, "dd MMM yyyy, h:mm a");

              const canReverseSettle =
                isSettle &&
                Boolean(entry.id) &&
                (typeof entry.appliedDelta === "number" || !isSettled);
              const isConfirmingReverse =
                Boolean(entry.id) && confirmReverseId === entry.id;

              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 py-3 px-2 text-xs hover:bg-surface-subtle/60 transition-colors rounded-xl"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-semibold text-foreground flex-wrap">
                      {isSettle ? (
                        <span className="font-mono text-info text-xs uppercase border border-info/25 bg-info-soft px-2 py-0.5 rounded-full shrink-0">
                          Settled
                        </span>
                      ) : isBorrow ? (
                        <span className="font-mono text-negative text-xs uppercase border border-negative/25 bg-negative-soft px-2 py-0.5 rounded-full shrink-0">
                          You Owe
                        </span>
                      ) : (
                        <span className="font-mono text-positive text-xs uppercase border border-positive/25 bg-positive-soft px-2 py-0.5 rounded-full shrink-0">
                          Owes You
                        </span>
                      )}
                      <span className="truncate">
                        {entry.note || "Transaction"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-xs font-mono text-foreground-muted pt-1 flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3 shrink-0" />
                        <span>{formattedDate}</span>
                      </span>

                      {entry.transactionId && (
                        <Link
                          href="/dashboard/entries"
                          className="inline-flex items-center gap-0.5 text-accent hover:underline"
                        >
                          <span>Ledger</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right font-mono font-bold text-sm tabular-nums">
                      <span
                        className={
                          isSettle
                            ? "text-info"
                            : isBorrow
                            ? "text-negative"
                            : "text-positive"
                        }
                      >
                        {isSettle ? "" : isBorrow ? "−" : "+"}
                        {formatCurrency(entry.amount, currency)}
                      </span>
                    </div>

                    {canReverseSettle &&
                      (isConfirmingReverse ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleReverseSettlement(entry)}
                            disabled={deleteSettlementMutation.isPending}
                            className="min-h-[32px] px-2 rounded-lg bg-negative text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Undo
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmReverseId(null)}
                            className="min-h-[32px] px-2 rounded-lg border border-border bg-surface text-xs text-foreground-muted cursor-pointer"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmReverseId(entry.id || null)
                          }
                          aria-label={`Reverse settlement of ${formatCurrency(
                            entry.amount,
                            currency
                          )}`}
                          title="Reverse / undo settlement"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-foreground-muted hover:text-negative hover:bg-negative-soft transition-colors cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
