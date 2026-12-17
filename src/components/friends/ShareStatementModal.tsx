"use client";

import React, { useMemo, useState, useEffect, useId } from "react";
import { Friend, FriendLedgerEntry } from "@/types";
import { formatCurrency } from "@/lib/currency";
import { format } from "date-fns";
import {
  Share2,
  Copy,
  Check,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { StatementPayload } from "@/app/statement/page";

interface ShareStatementModalProps {
  friend: Friend;
  ledgerEntries: FriendLedgerEntry[];
  isLoading?: boolean;
  currency: string;
  userName: string;
  upiId?: string;
  open: boolean;
  onClose: () => void;
}

function safeBase64Encode(payload: StatementPayload): string {
  try {
    const jsonStr = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(jsonStr);
    const binString = Array.from(bytes, (byte) =>
      String.fromCharCode(byte)
    ).join("");
    const base64 = btoa(binString);
    return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  } catch {
    try {
      const base64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
      return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    } catch {
      return encodeURIComponent(JSON.stringify(payload));
    }
  }
}

export function ShareStatementModal({
  friend,
  ledgerEntries,
  isLoading = false,
  currency,
  userName,
  upiId,
  open,
  onClose,
}: ShareStatementModalProps) {
  const previewLabelId = useId();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [shortId, setShortId] = useState<string | null>(null);

  const payload: StatementPayload = useMemo(() => {
    return {
      owner: userName || "Account Holder",
      friend: friend.name,
      currency,
      balance: friend.balance,
      upiId: upiId || undefined,
      generatedAt: new Date().toISOString(),
      entries: (ledgerEntries || []).slice(0, 100).map((e) => ({
        id: e.id,
        note:
          e.note || (e.type === "settle" ? "Settlement" : "Shared expense"),
        amount: Number(e.amount) || 0,
        type: e.type,
        direction: e.direction,
        date:
          e.date instanceof Date
            ? e.date.toISOString()
            : String(e.date || new Date().toISOString()),
      })),
    };
  }, [userName, friend.name, friend.balance, currency, upiId, ledgerEntries]);

  useEffect(() => {
    if (!open) {
      setShortId(null);
      return;
    }

    if (isLoading) {
      return;
    }

    let isMounted = true;

    async function createShortLink() {
      try {
        const res = await fetch("/api/statement", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.id) {
            setShortId(data.id);
          }
        }
      } catch (err) {
        console.warn(
          "Failed to generate short ID, falling back to embedded URL:",
          err
        );
      }
    }

    createShortLink();

    return () => {
      isMounted = false;
    };
  }, [open, isLoading, payload]);

  const { shareUrl, shareText } = useMemo(() => {
    if (!open) return { shareUrl: "", shareText: "" };

    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://finchat.app";

    const url = shortId
      ? `${origin}/statement?id=${shortId}`
      : `${origin}/statement?d=${safeBase64Encode(payload)}`;

    const owesYou = friend.balance > 0;
    const isSettled = friend.balance === 0;

    let text = `🧾 *Shared Expense Summary with ${friend.name}*\n`;
    text += `_From: ${userName}_\n\n`;

    if (ledgerEntries.length > 0) {
      text += `*Recent Activity:*\n`;
      ledgerEntries.slice(0, 6).forEach((entry) => {
        const entryDate =
          entry.date instanceof Date
            ? format(entry.date, "MMM dd")
            : "Recent";
        const sign =
          entry.type === "settle" ? "✓" : entry.type === "borrow" ? "−" : "+";
        text += `• ${entry.note || "Expense"} (${entryDate}): ${sign}${formatCurrency(
          entry.amount,
          currency
        )}\n`;
      });
      if (ledgerEntries.length > 6) {
        text += `• ...and ${ledgerEntries.length - 6} more entries\n`;
      }
      text += `\n`;
    }

    if (isSettled) {
      text += `✅ *All accounts are completely settled up!*\n\n`;
    } else if (owesYou) {
      text += `💰 *Amount Due:* ${friend.name} owes *${formatCurrency(
        friend.balance,
        currency
      )}*\n\n`;
    } else {
      text += `💸 *Amount Payable:* ${userName} owes ${
        friend.name
      } *${formatCurrency(Math.abs(friend.balance), currency)}*\n\n`;
    }

    text += `🔗 *View complete statement online:*\n${url}`;

    return { shareUrl: url, shareText: text };
  }, [open, shortId, payload, friend, ledgerEntries, currency, userName]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      toast.success("Statement link copied to clipboard");
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error("Could not access clipboard. Use Preview to copy the URL.");
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedText(true);
      toast.success("Summary text copied to clipboard");
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      toast.error("Could not access clipboard. Select the preview text above.");
    }
  };

  const handleWhatsAppShare = () => {
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
      shareText
    )}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Shared Statement for ${friend.name}`,
          text: shareText,
          url: shareUrl,
        });
      } catch {
        // User dismissed share dialog
      }
    } else {
      await handleCopyLink();
    }
  };

  const hasNativeShare =
    typeof navigator !== "undefined" && Boolean(navigator.share);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent className="w-full max-w-lg rounded-2xl bg-surface border-border p-5 sm:p-6 max-h-[90dvh] flex flex-col gap-4 overflow-hidden">
        <DialogHeader className="border-b border-border pb-3 text-left">
          <div className="flex items-center gap-2.5 pr-6">
            <div className="h-9 w-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <Share2 className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                Share Summary with {friend.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-foreground-muted mt-0.5">
                Includes shared transactions &amp; current balance
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Balance Preview Card */}
        <div className="rounded-xl bg-surface-subtle/60 border border-border p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-foreground-muted uppercase tracking-wider">
              {friend.balance > 0
                ? "Owed to You"
                : friend.balance < 0
                ? "You Owe"
                : "Status"}
            </p>
            <p
              className={`text-xl font-bold font-mono mt-0.5 tabular-nums ${
                friend.balance > 0
                  ? "text-positive"
                  : friend.balance < 0
                  ? "text-negative"
                  : "text-foreground"
              }`}
            >
              {formatCurrency(Math.abs(friend.balance), currency)}
            </p>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded-full border border-border bg-surface text-foreground-muted flex items-center gap-1.5 shrink-0">
            {isLoading ? (
              <>
                <span className="h-2 w-2 rounded-full bg-accent animate-ping motion-reduce:animate-none" />
                <span>Loading...</span>
              </>
            ) : (
              `${ledgerEntries.length} ${
                ledgerEntries.length === 1 ? "item" : "items"
              }`
            )}
          </span>
        </div>

        {/* Message Preview Box */}
        <div className="space-y-1.5 flex-1 min-h-0 flex flex-col">
          <div
            id={previewLabelId}
            className="text-xs font-mono uppercase tracking-wider text-foreground-muted px-1 flex items-center justify-between"
          >
            <span>Message Preview</span>
            {isLoading && (
              <span className="text-xs text-accent font-mono">Syncing...</span>
            )}
          </div>
          <div
            role="region"
            aria-labelledby={previewLabelId}
            className="flex-1 overflow-y-auto rounded-xl bg-surface-subtle/50 border border-border p-3 text-xs font-mono text-foreground whitespace-pre-wrap select-all leading-relaxed max-h-40 sm:max-h-48"
          >
            {isLoading ? (
              <div className="py-6 flex flex-col items-center justify-center gap-2 text-foreground-muted">
                <div className="h-4 w-4 border-2 border-accent border-t-transparent rounded-full animate-spin motion-reduce:animate-none" />
                <span className="text-xs font-mono">
                  Loading shared transactions...
                </span>
              </div>
            ) : (
              shareText
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-1 shrink-0">
          <button
            type="button"
            disabled={isLoading}
            onClick={handleWhatsAppShare}
            className="w-full min-h-[44px] h-11 rounded-xl bg-positive hover:bg-positive/90 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-colors transition-transform cursor-pointer"
          >
            <MessageCircle className="h-4 w-4" />
            <span>
              {isLoading ? "Preparing Summary..." : "Send on WhatsApp"}
            </span>
          </button>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={handleCopyLink}
              className="min-h-[44px] h-10 rounded-xl border border-border bg-surface-subtle hover:bg-surface-hover disabled:opacity-50 text-foreground text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-positive" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedLink ? "Copied" : "Copy Link"}</span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={handleCopyText}
              className="min-h-[44px] h-10 rounded-xl border border-border bg-surface-subtle hover:bg-surface-hover disabled:opacity-50 text-foreground text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedText ? (
                <Check className="h-3.5 w-3.5 text-positive" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedText ? "Copied" : "Copy Text"}</span>
            </button>

            {hasNativeShare ? (
              <button
                type="button"
                disabled={isLoading}
                onClick={handleNativeShare}
                className="col-span-2 sm:col-span-1 min-h-[44px] h-10 rounded-xl border border-border bg-surface-subtle hover:bg-surface-hover disabled:opacity-50 text-foreground text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>More Share</span>
              </button>
            ) : (
              <a
                href={isLoading ? "#" : shareUrl}
                target={isLoading ? "_self" : "_blank"}
                rel="noreferrer"
                className={`col-span-2 sm:col-span-1 min-h-[44px] h-10 rounded-xl border border-border bg-surface-subtle hover:bg-surface-hover text-foreground text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  isLoading ? "opacity-50 pointer-events-none" : ""
                }`}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Preview</span>
              </a>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ShareStatementModal;
