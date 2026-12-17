"use client";

import React, { useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { formatCurrency } from "@/lib/currency";
import { format } from "date-fns";
import {
  Receipt,
  CheckCircle2,
  ArrowDownLeft,
  ArrowUpRight,
  Printer,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

export const dynamic = "force-dynamic";

export interface StatementPayload {
  owner: string;
  friend: string;
  currency: string;
  balance: number;
  upiId?: string;
  generatedAt: string;
  entries: {
    id?: string;
    note: string;
    amount: number;
    type: "owe" | "borrow" | "settle";
    direction?: "they_owe_me" | "i_owe_them";
    date: string;
  }[];
}

function safeBase64Decode<T>(rawInput: string): T | null {
  if (!rawInput) return null;
  let cleanInput = rawInput.trim();
  try {
    if (cleanInput.includes("%")) {
      try {
        cleanInput = decodeURIComponent(cleanInput);
      } catch {}
    }
    if (cleanInput.startsWith("{") || cleanInput.startsWith("[")) {
      return JSON.parse(cleanInput) as T;
    }
    let base64 = cleanInput.replace(/ /g, "+").replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4 !== 0) {
      base64 += "=";
    }
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (m) => m.charCodeAt(0));
    const jsonStr = new TextDecoder().decode(bytes);
    return JSON.parse(jsonStr) as T;
  } catch (e1) {
    try {
      let base64 = cleanInput.replace(/ /g, "+").replace(/-/g, "+").replace(/_/g, "/");
      while (base64.length % 4 !== 0) {
        base64 += "=";
      }
      const jsonStr = decodeURIComponent(escape(atob(base64)));
      return JSON.parse(jsonStr) as T;
    } catch (e2) {
      try {
        const decodedUri = decodeURIComponent(rawInput);
        return JSON.parse(decodedUri) as T;
      } catch (e3) {
        console.error("Failed to decode statement payload:", e3);
        return null;
      }
    }
  }
}

function StatementContent() {
  const searchParams = useSearchParams();
  const rawId = searchParams.get("id");
  const rawData = searchParams.get("d");
  const [statement, setStatement] = React.useState<StatementPayload | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [copied, setCopied] = React.useState(false);

  // Suppress third-party browser extension errors (e.g. crypto wallets, injection scripts)
  React.useEffect(() => {
    const handleExtensionError = (event: ErrorEvent) => {
      const msg = event.message || "";
      const fn = event.filename || "";
      if (
        msg.includes("location") ||
        msg.includes("Crypto") ||
        msg.includes("Injection") ||
        msg.includes("injected") ||
        msg.includes("runInjection") ||
        fn.includes("extension") ||
        fn.includes("chrome-extension") ||
        fn.includes("moz-extension")
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    const handleRejection = (event: PromiseRejectionEvent) => {
      const reason = String(event.reason || "");
      if (
        reason.includes("Injection") ||
        reason.includes("injected") ||
        reason.includes("extension")
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    window.addEventListener("error", handleExtensionError, true);
    window.addEventListener("unhandledrejection", handleRejection, true);
    return () => {
      window.removeEventListener("error", handleExtensionError, true);
      window.removeEventListener("unhandledrejection", handleRejection, true);
    };
  }, []);

  // Fetch or decode statement
  React.useEffect(() => {
    let isMounted = true;

    async function loadStatement() {
      setIsLoading(true);

      // Priority 1: Short ID from server/Firestore
      if (rawId) {
        try {
          const res = await fetch(`/api/statement?id=${encodeURIComponent(rawId)}`);
          if (res.ok) {
            const data = await res.json();
            if (isMounted) {
              setStatement(data);
              setIsLoading(false);
              return;
            }
          }
        } catch (e) {
          console.error("Failed to fetch statement by id:", e);
        }
      }

      // Priority 2: Base64 payload in 'd' parameter
      if (rawData) {
        const decoded = safeBase64Decode<StatementPayload>(rawData);
        if (isMounted) {
          setStatement(decoded);
          setIsLoading(false);
          return;
        }
      }

      if (isMounted) {
        setStatement(null);
        setIsLoading(false);
      }
    }

    loadStatement();

    return () => {
      isMounted = false;
    };
  }, [rawId, rawData]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-surface border border-border p-8 text-center space-y-4 card-shadow animate-pulse">
          <div className="h-12 w-12 rounded-full bg-accent-soft mx-auto" />
          <div className="h-5 w-48 bg-surface-subtle rounded mx-auto" />
          <div className="h-3 w-32 bg-surface-subtle rounded mx-auto" />
        </div>
      </div>
    );
  }

  if (!statement) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background text-foreground">
        <div className="max-w-md w-full rounded-2xl bg-surface border border-border p-8 text-center space-y-4 card-shadow">
          <div className="h-14 w-14 rounded-2xl bg-negative-soft text-negative mx-auto flex items-center justify-center">
            <Receipt className="h-7 w-7" />
          </div>
          <h1 className="text-lg font-semibold">Invalid or Expired Summary</h1>
          <p className="text-xs text-foreground-muted leading-relaxed">
            This shared expense link appears to be expired or incomplete. Please request a fresh link from the sender.
          </p>
        </div>
      </div>
    );
  }

  const { owner, friend, currency, balance, upiId, generatedAt, entries = [] } = statement;

  const friendOwes = balance > 0;
  const isSettled = balance === 0;

  const handleCopyLink = () => {
    if (typeof window !== "undefined" && navigator?.clipboard) {
      navigator.clipboard.writeText(window.location?.href || window.location?.toString() || "");
      setCopied(true);
      toast.success("Statement link copied to clipboard");
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined" && window.print) {
      window.print();
    }
  };

  const formattedGeneratedDate = generatedAt
    ? format(new Date(generatedAt), "MMM dd, yyyy • h:mm a")
    : format(new Date(), "MMM dd, yyyy");

  return (
    <div className="relative z-10 min-h-screen bg-transparent text-foreground font-sans antialiased py-6 sm:py-12 px-3.5 sm:px-6 selection:bg-accent/20">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Brand / Top Nav */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-xs font-mono font-bold text-xs">
              FC
            </div>
            <div>
              <span className="font-semibold text-sm tracking-tight text-foreground">FinChat</span>
              <span className="text-[10px] text-foreground-muted ml-1.5 font-mono uppercase tracking-wider">
                Shared Summary
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="h-9 px-3 rounded-xl bg-surface hover:bg-surface-subtle border border-border text-xs text-foreground-muted hover:text-foreground flex items-center gap-1.5 transition-all print:hidden cursor-pointer"
              title="Print / Save PDF"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="h-9 px-3.5 rounded-xl bg-primary hover:bg-primary/90 text-xs font-semibold text-primary-foreground flex items-center gap-1.5 transition-all print:hidden cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? "Copied" : "Copy Link"}</span>
            </button>
          </div>
        </div>

        {/* Hero Card */}
        <div className="relative overflow-hidden rounded-2xl bg-surface border border-border p-6 sm:p-8 card-shadow space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-foreground-muted">
                Shared Expense Summary
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-foreground tracking-tight mt-1">
                {friend} &amp; {owner}
              </h1>
              <p className="text-xs text-foreground-muted mt-1 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-positive" />
                <span>Generated by {owner} on {formattedGeneratedDate}</span>
              </p>
            </div>

            <div className="flex-shrink-0">
              {isSettled ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-positive-soft border border-positive/25 text-positive text-xs font-semibold font-mono uppercase tracking-wider">
                  <CheckCircle2 className="h-4 w-4" />
                  All Settled
                </span>
              ) : friendOwes ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-soft border border-warning/25 text-warning text-xs font-semibold font-mono uppercase tracking-wider">
                  <ArrowDownLeft className="h-4 w-4" />
                  Payment Due
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-negative-soft border border-negative/25 text-negative text-xs font-semibold font-mono uppercase tracking-wider">
                  <ArrowUpRight className="h-4 w-4" />
                  Owed to {friend}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-foreground-muted">
              {isSettled
                ? "No pending balance between you two."
                : friendOwes
                ? `${friend} owes ${owner}:`
                : `${owner} owes ${friend}:`}
            </p>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-4xl sm:text-5xl font-bold font-mono tracking-tight tabular-nums ${
                  isSettled
                    ? "text-foreground-muted"
                    : friendOwes
                    ? "text-positive"
                    : "text-negative"
                }`}
              >
                {formatCurrency(Math.abs(balance), currency)}
              </span>
            </div>
          </div>

          {upiId && friendOwes && balance > 0 && (
            <div className="rounded-xl bg-surface-subtle border border-border p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="space-y-0.5 text-center sm:text-left">
                <p className="text-xs font-semibold text-foreground flex items-center gap-1.5 justify-center sm:justify-start">
                  <Sparkles className="h-3.5 w-3.5 text-accent" />
                  Direct UPI Payment
                </p>
                <p className="text-[11px] font-mono text-foreground-muted">
                  UPI ID: <span className="font-semibold text-foreground">{upiId}</span>
                </p>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(upiId);
                    toast.success("UPI ID copied");
                  }}
                  className="h-9 px-3 rounded-xl border border-border bg-surface hover:bg-surface-hover text-xs font-mono text-foreground cursor-pointer"
                >
                  Copy UPI
                </button>
                <a
                  href={`upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
                    owner
                  )}&am=${Math.abs(balance)}&cu=INR`}
                  className="flex-1 sm:flex-initial h-9 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs flex items-center justify-center gap-1.5 transition-all"
                >
                  <span>Pay via UPI</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Itemized Transaction History */}
        <div className="rounded-2xl bg-surface border border-border p-5 sm:p-6 card-shadow space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3 px-1">
            <h2 className="text-xs font-semibold text-foreground uppercase tracking-wider font-mono">
              Shared Activity ({entries.length})
            </h2>
            <span className="text-[11px] text-foreground-muted font-mono">
              Chronological history
            </span>
          </div>

          {entries.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Receipt className="h-7 w-7 text-foreground-subtle mx-auto opacity-60" />
              <p className="text-xs font-semibold text-foreground">No individual items attached</p>
              <p className="text-[11px] text-foreground-muted max-w-xs mx-auto">
                This link is a balance summary. Re-share from Friends to include full line items.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {entries.map((entry, idx) => {
                const isSettle = entry.type === "settle";
                const isDebit = entry.type === "borrow" || entry.direction === "i_owe_them";
                const isCredit = !isSettle && !isDebit;

                let entryDate = "Recent";
                if (entry.date) {
                  try {
                    const parsed = new Date(entry.date);
                    if (!isNaN(parsed.getTime())) {
                      entryDate = format(parsed, "MMM dd, yyyy");
                    }
                  } catch {}
                }

                return (
                  <div
                    key={entry.id || idx}
                    className="py-3.5 px-1 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-full border ${
                            isSettle
                              ? "bg-info-soft text-info border-info/25"
                              : isCredit
                              ? "bg-positive-soft text-positive border-positive/25"
                              : "bg-negative-soft text-negative border-negative/25"
                          }`}
                        >
                          {isSettle ? "Settled" : isCredit ? `${friend}'s Share` : `${owner}'s Share`}
                        </span>
                        <p className="text-xs sm:text-sm font-medium text-foreground truncate">
                          {entry.note || (isSettle ? "Settled Balance" : "Shared Expense")}
                        </p>
                      </div>
                      <p className="text-[11px] text-foreground-muted font-mono mt-1">
                        {entryDate}
                      </p>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <span
                        className={`font-mono font-bold text-sm sm:text-base tabular-nums ${
                          isSettle
                            ? "text-info"
                            : isCredit
                            ? "text-positive"
                            : "text-negative"
                        }`}
                      >
                        {isSettle ? "✓ " : isCredit ? "+" : "−"}
                        {formatCurrency(entry.amount, currency)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="text-center py-4 space-y-1 text-foreground-muted text-xs">
          <p>
            Powered by{" "}
            <a href="/" className="text-accent hover:underline font-semibold">
              FinChat
            </a>{" "}
            · Personal Finance &amp; Shared Expenses
          </p>
        </div>
      </div>
    </div>
  );
}

export default function StatementPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-foreground-muted font-mono text-xs">
          Loading summary...
        </div>
      }
    >
      <StatementContent />
    </Suspense>
  );
}
