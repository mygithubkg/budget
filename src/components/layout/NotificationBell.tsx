"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { Bell, CheckCircle2, TrendingUp, Users, ChevronRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useFriends } from "@/hooks/useFriends";
import { useTransactions } from "@/hooks/useTransactions";
import { formatCurrency } from "@/lib/currency";
import { isSameMonth } from "date-fns";

interface AppNotification {
  id: string;
  title: string;
  description: string;
  href: string;
  tone: "warning" | "info" | "positive";
  icon: "friends" | "spending";
}

function toDate(value: unknown): Date {
  if (value instanceof Date) return value;
  if (value && typeof (value as { toDate?: () => Date }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate();
  }
  return new Date(value as string | number);
}

export function NotificationBell() {
  const { userProfile } = useAuth();
  const { data: friends = [] } = useFriends();
  const { data: transactions = [] } = useTransactions();
  const [open, setOpen] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const currency = userProfile?.currency || "INR";

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const notifications = useMemo<AppNotification[]>(() => {
    const list: AppNotification[] = [];
    const now = new Date();

    // 1. Check unsettled friend balances
    const owedToYou = friends.filter((f) => f.balance > 0);
    const youOwe = friends.filter((f) => f.balance < 0);

    if (owedToYou.length > 0) {
      const total = owedToYou.reduce((sum, f) => sum + f.balance, 0);
      list.push({
        id: `owed-${owedToYou.length}-${Math.round(total)}`,
        title: `${owedToYou.length} ${owedToYou.length === 1 ? "friend owes" : "friends owe"} you`,
        description: `Total pending: ${formatCurrency(total, currency)}`,
        href: "/dashboard/friends",
        tone: "positive",
        icon: "friends",
      });
    }

    if (youOwe.length > 0) {
      const total = youOwe.reduce((sum, f) => sum + Math.abs(f.balance), 0);
      list.push({
        id: `owe-${youOwe.length}-${Math.round(total)}`,
        title: `Settlement reminder`,
        description: `You owe ${formatCurrency(total, currency)} across ${youOwe.length} ${youOwe.length === 1 ? "friend" : "friends"}`,
        href: "/dashboard/friends",
        tone: "warning",
        icon: "friends",
      });
    }

    // 2. Check monthly spending ratio alert
    const monthTx = transactions.filter((t) => isSameMonth(toDate(t.date), now));
    const monthIncome = monthTx
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);
    const monthSpend = monthTx
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + (t.userShare ?? t.amount), 0);

    if (monthIncome > 0) {
      const pct = Math.round((monthSpend / monthIncome) * 100);
      if (pct >= 85) {
        list.push({
          id: `budget-${pct}`,
          title: `High monthly spending (${pct}%)`,
          description: `You've spent ${formatCurrency(monthSpend, currency)} of ${formatCurrency(monthIncome, currency)} earned.`,
          href: "/dashboard?tab=trends",
          tone: "warning",
          icon: "spending",
        });
      }
    }

    return list.filter((n) => !dismissedIds.includes(n.id));
  }, [friends, transactions, currency, dismissedIds]);

  const hasUnread = notifications.length > 0;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-border bg-surface hover:bg-surface-subtle text-foreground-muted hover:text-foreground active:scale-95 transition-all cursor-pointer"
        aria-label={hasUnread ? `${notifications.length} notifications` : "Notifications"}
        aria-expanded={open}
        title="Notifications"
      >
        <Bell className="h-4 w-4" />
        {hasUnread && (
          <span
            aria-hidden="true"
            className="absolute top-2 right-2 h-2 w-2 rounded-full bg-accent ring-2 ring-surface"
          />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Application notifications"
          className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl border border-border bg-surface shadow-xl z-50 overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface-subtle/60">
            <span className="text-xs font-semibold text-foreground">
              Notifications
            </span>
            {hasUnread && (
              <button
                type="button"
                onClick={() => setDismissedIds(notifications.map((n) => n.id))}
                className="text-[11px] font-mono text-accent hover:underline cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <CheckCircle2 className="h-6 w-6 text-positive mx-auto" />
              <p className="text-xs font-medium text-foreground">
                No new notifications
              </p>
              <p className="text-[11px] text-foreground-muted">
                You&apos;re all caught up on bills and friend splits.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border max-h-72 overflow-y-auto">
              {notifications.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 hover:bg-surface-subtle/60 transition-colors"
                >
                  <div
                    className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-lg shrink-0 ${
                      item.tone === "positive"
                        ? "bg-positive-soft text-positive"
                        : item.tone === "warning"
                          ? "bg-warning-soft text-warning"
                          : "bg-info-soft text-info"
                    }`}
                  >
                    {item.icon === "friends" ? (
                      <Users className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingUp className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-foreground-muted mt-0.5 leading-snug">
                      {item.description}
                    </p>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-foreground-subtle shrink-0 mt-1" />
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
