"use client";

import React from "react";
import Link from "next/link";
import { StatusQueryResult } from "@/types";
import { formatCurrency } from "@/lib/currency";
import { Wallet, Clock, Users, Check, ArrowRight } from "lucide-react";
import { format } from "date-fns";

interface StatusQueryCardProps {
  statusData: StatusQueryResult;
  currency?: string;
}

export function StatusQueryCard({
  statusData,
  currency = "INR",
}: StatusQueryCardProps) {
  const {
    queryType,
    balance,
    totalIncome,
    totalExpense,
    totalTransfers,
    transactionCount,
    periodLabel,
    categoryFilter,
    transactions,
    friendDebts,
  } = statusData;

  return (
    <div className="w-full space-y-3 pt-1 text-foreground">
      {/* 0. Scoped Period / Category Summary */}
      {queryType === "period_summary" && (
        <div className="relative rounded-xl border border-border bg-surface-subtle/60 p-4 pl-5 space-y-2.5">
          <div
            className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full"
            style={{ backgroundColor: "var(--accent)" }}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-foreground-muted">
              <Wallet className="h-3.5 w-3.5 text-accent" />
              <span>{periodLabel || "Selected Period"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {categoryFilter && (
                <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full border border-accent/30 bg-accent-soft/60 text-accent">
                  {categoryFilter}
                </span>
              )}
              {typeof transactionCount === "number" && (
                <span className="font-mono text-xs text-foreground-muted px-2 py-0.5 rounded-full border border-border bg-surface">
                  {transactionCount} {transactionCount === 1 ? "entry" : "entries"}
                </span>
              )}
            </div>
          </div>

          <div className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-negative tabular-nums">
            −{formatCurrency(totalExpense || 0, currency)}
          </div>

          {!categoryFilter && (totalIncome || 0) > 0 && (
            <div className="text-xs font-mono text-foreground-muted">
              Period income:{" "}
              <b className="text-positive">
                +{formatCurrency(totalIncome || 0, currency)}
              </b>
            </div>
          )}

          {(totalTransfers || 0) > 0 && (
            <p className="text-xs font-mono text-foreground-muted">
              Excludes {formatCurrency(totalTransfers || 0, currency)} in
              savings/transfers
            </p>
          )}
        </div>
      )}

      {/* 1. Balance Query View */}
      {(queryType === "balance" || (queryType === "general_summary" && balance !== undefined)) && (
        <div className="relative rounded-xl border border-border bg-surface-subtle/60 p-4 pl-5">
          <div
            className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full"
            style={{
              backgroundColor: (balance || 0) >= 0 ? "var(--positive)" : "var(--negative)",
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-foreground-muted">
              <Wallet className="h-3.5 w-3.5 text-accent" />
              <span>Current Balance</span>
            </div>
            <span
              className={`font-mono text-xs uppercase font-semibold px-2.5 py-0.5 border rounded-full ${
                (balance || 0) >= 0
                  ? "text-positive bg-positive-soft border-positive/25"
                  : "text-negative bg-negative-soft border-negative/25"
              }`}
            >
              {(balance || 0) >= 0 ? "Positive" : "Negative"}
            </span>
          </div>

          <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums">
            {formatCurrency(balance || 0, currency)}
          </div>

          {(totalIncome !== undefined || totalExpense !== undefined) && (
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-2.5 text-xs font-mono">
              <div>
                <span className="text-foreground-muted">Income: </span>
                <b className="text-positive">+{formatCurrency(totalIncome || 0, currency)}</b>
              </div>
              <div className="text-right">
                <span className="text-foreground-muted">Spend: </span>
                <b className="text-negative">−{formatCurrency(totalExpense || 0, currency)}</b>
              </div>
            </div>
          )}

          {(totalTransfers || 0) > 0 && (
            <p className="mt-2 text-xs font-mono text-foreground-muted">
              Excludes {formatCurrency(totalTransfers || 0, currency)} in
              savings/transfers
            </p>
          )}
        </div>
      )}

      {/* 2. Recent Transactions List View */}
      {transactions && transactions.length > 0 && (
        <div className="rounded-xl border border-border bg-surface-subtle/60 p-3.5 space-y-2">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <div className="flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-foreground-muted">
              <Clock className="h-3.5 w-3.5 text-accent" />
              <span>Recent Transactions</span>
            </div>
            <Link
              href="/dashboard/entries"
              className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-accent hover:underline"
            >
              <span>See all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-border">
            {transactions.map((tx, idx) => {
              const isIncome = tx.type === "income";
              const formattedDate = tx.date ? format(new Date(tx.date), "MMM d") : "";
              return (
                <div
                  key={tx.id || idx}
                  className="flex items-center justify-between py-2 text-xs"
                >
                  <div className="truncate flex-1 min-w-0 pr-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-semibold text-foreground truncate">
                        {tx.description || "Transaction"}
                      </span>
                      {tx.nature === "transfer" && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-accent-soft/60 text-accent border border-accent/25 shrink-0">
                          Transfer
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-mono text-foreground-muted">
                      {formattedDate} · {tx.category}
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono font-bold tabular-nums">
                    <span className={isIncome ? "text-positive" : "text-foreground"}>
                      {isIncome ? "+" : "−"}
                      {formatCurrency(tx.userShare || tx.amount, currency)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Friend Debts View */}
      {friendDebts && friendDebts.length > 0 && (
        <div className="rounded-xl border border-border bg-surface-subtle/60 p-3.5 space-y-2">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <div className="flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-foreground-muted">
              <Users className="h-3.5 w-3.5 text-accent" />
              <span>Friends Balance</span>
            </div>
            <Link
              href="/dashboard/friends"
              className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-accent hover:underline"
            >
              <span>Manage</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-border">
            {friendDebts.map((friend) => {
              const friendOwesYou = friend.balance > 0;
              return (
                <div
                  key={friend.friendId}
                  className="flex items-center justify-between py-2 text-xs"
                >
                  <span className="font-semibold text-foreground truncate max-w-[160px]">
                    {friend.friendName}
                  </span>
                  <span
                    className={`font-mono text-xs font-bold tabular-nums ${
                      friendOwesYou ? "text-positive" : "text-negative"
                    }`}
                  >
                    {friendOwesYou
                      ? `+${formatCurrency(friend.balance, currency)}`
                      : `−${formatCurrency(Math.abs(friend.balance), currency)}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Zero Debts Empty State */}
      {queryType === "friend_debts" && (!friendDebts || friendDebts.length === 0) && (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-subtle/60 p-3 text-xs text-foreground-muted font-mono">
          <Check className="h-4 w-4 text-positive shrink-0" />
          <span>All friend balances are settled.</span>
        </div>
      )}
    </div>
  );
}
