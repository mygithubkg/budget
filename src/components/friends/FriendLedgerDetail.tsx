"use client";

import React from "react";
import Link from "next/link";
import { Friend } from "@/types";
import { useFriendLedger } from "@/hooks/useFriends";
import { formatCurrency } from "@/lib/currency";
import { format } from "date-fns";
import {
  Calendar,
  History,
  Share2,
  Sparkles,
  UserCheck,
} from "lucide-react";

interface FriendLedgerDetailProps {
  friend: Friend;
  currency: string;
  onSettle: () => void;
  onShare: () => void;
  inSheet?: boolean;
}

export function FriendLedgerDetail({
  friend,
  currency,
  onSettle,
  onShare,
  inSheet = false,
}: FriendLedgerDetailProps) {
  const { data: ledger = [], isLoading } = useFriendLedger(friend.id);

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
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-foreground truncate">
              {friend.name}
            </h2>
            <p className="text-xs text-foreground-muted truncate">
              Shared transactions &amp; payment history
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href={`/chat?prefill=${encodeURIComponent(
              `Split expense with ${friend.name} `
            )}`}
            className="min-h-[40px] px-3 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span>Split</span>
          </Link>

          <button
            type="button"
            onClick={onShare}
            className="min-h-[40px] px-3 rounded-xl border border-border bg-surface-subtle hover:bg-surface-hover text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5 text-accent" />
            <span>Share Summary</span>
          </button>

          {friend.balance !== 0 && (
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

              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 py-3 px-2 text-xs hover:bg-surface-subtle/60 transition-colors rounded-xl"
                >
                  <div className="min-w-0">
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
                    <div className="flex items-center gap-1.5 text-xs font-mono text-foreground-muted pt-1">
                      <Calendar className="h-3 w-3 shrink-0" />
                      <span>{formattedDate}</span>
                    </div>
                  </div>

                  <div className="text-right font-mono font-bold text-sm tabular-nums shrink-0">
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
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
