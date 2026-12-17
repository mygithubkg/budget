"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  Send,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  Unlink,
  Clock,
  ShieldCheck,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";

interface TelegramLinkStatus {
  isLinked: boolean;
  chatId?: string | number;
  username?: string | null;
  firstName?: string | null;
  linkedAt?: string | null;
}

export function TelegramConnectCard() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isUnlinking, setIsUnlinking] = useState(false);
  const [status, setStatus] = useState<TelegramLinkStatus>({ isLinked: false });

  const [linkCode, setLinkCode] = useState<string | null>(null);
  const [deepLink, setDeepLink] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isCopied, setIsCopied] = useState(false);

  // Fetch linking status
  const fetchStatus = useCallback(async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/telegram/status", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
        if (data.isLinked) {
          // Clear active linking code if already linked
          setLinkCode(null);
          setDeepLink(null);
        }
      }
    } catch (err) {
      console.error("Error fetching Telegram status:", err);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Countdown timer for link code
  useEffect(() => {
    if (!expiresAt) return;

    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.floor((expiresAt.getTime() - Date.now()) / 1000)
      );
      setTimeLeft(remaining);
      if (remaining === 0) {
        setLinkCode(null);
        setDeepLink(null);
        setExpiresAt(null);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  // Poll status while waiting for user to link in Telegram
  useEffect(() => {
    if (!linkCode || status.isLinked) return;

    const pollInterval = setInterval(async () => {
      if (!user) return;
      try {
        const token = await user.getIdToken();
        const res = await fetch("/api/telegram/status", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.isLinked) {
            setStatus(data);
            setLinkCode(null);
            setDeepLink(null);
            setExpiresAt(null);
            toast.success("Telegram connected successfully!");
          }
        }
      } catch (err) {
        // ignore polling errors
      }
    }, 4000);

    return () => clearInterval(pollInterval);
  }, [linkCode, status.isLinked, user]);

  const handleGenerateLinkCode = async () => {
    if (!user) return;
    setIsGenerating(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/telegram/link-code", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to generate link code");
      const data = await res.json();
      setLinkCode(data.code);
      setDeepLink(data.deepLink);
      setExpiresAt(new Date(data.expiresAt));
      setTimeLeft(
        Math.floor((new Date(data.expiresAt).getTime() - Date.now()) / 1000)
      );
      toast.success("Connection link generated!");
    } catch (err: any) {
      toast.error(err.message || "Failed to create link code");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUnlink = async () => {
    if (!user) return;
    setIsUnlinking(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/telegram/unlink", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to unlink Telegram");
      setStatus({ isLinked: false });
      setLinkCode(null);
      setDeepLink(null);
      toast.success("Telegram account disconnected.");
    } catch (err: any) {
      toast.error(err.message || "Failed to disconnect account");
    } finally {
      setIsUnlinking(false);
    }
  };

  const copyCode = () => {
    if (!linkCode) return;
    navigator.clipboard.writeText(linkCode);
    setIsCopied(true);
    toast.success("Code copied to clipboard");
    setTimeout(() => setIsCopied(false), 2500);
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-4 text-foreground">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Send className="h-4 w-4 text-accent" />
          <h2 className="font-display text-lg font-medium text-foreground">
            Telegram Sync
          </h2>
        </div>

        {status.isLinked && (
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-positive px-2.5 py-0.5 border border-positive/30 bg-positive-soft rounded-full">
            <Check className="h-3 w-3" /> Connected
          </span>
        )}
      </div>

      <p className="text-xs text-foreground-muted leading-relaxed">
        Add expenses, split bills with friends, and check your balance directly from Telegram. Everything syncs automatically.
      </p>

      {isLoading ? (
        <div className="flex items-center gap-2 text-xs font-mono text-foreground-muted py-2">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
          <span>Checking connection status...</span>
        </div>
      ) : status.isLinked ? (
        /* Connected State */
        <div className="pt-1 space-y-3">
          <div className="rounded-xl border border-border bg-surface-subtle/60 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-xs font-mono font-bold text-foreground flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-accent" />
                  <span>
                    {status.username ? `@${status.username}` : `Chat ID: ${status.chatId}`}
                  </span>
                </div>
                {status.firstName && (
                  <p className="text-xs text-foreground-muted">
                    Linked to {status.firstName}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1 text-[11px] font-mono text-positive">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Active Sync</span>
              </div>
            </div>

            <p className="text-xs text-foreground-muted pt-2 border-t border-border">
              Send messages directly to the bot on Telegram to add transactions or check balances.
            </p>
          </div>

          <button
            type="button"
            onClick={handleUnlink}
            disabled={isUnlinking}
            className="h-10 px-4 rounded-xl border border-negative/40 bg-surface hover:bg-negative-soft text-xs font-semibold text-negative transition-colors flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
          >
            {isUnlinking ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Unlink className="h-3.5 w-3.5" />
            )}
            <span>Disconnect Telegram</span>
          </button>
        </div>
      ) : (
        /* Disconnected State */
        <div className="pt-1 space-y-3">
          {!linkCode ? (
            <div>
              <button
                type="button"
                onClick={handleGenerateLinkCode}
                disabled={isGenerating}
                className="h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-xs font-semibold text-primary-foreground transition-colors flex items-center gap-2 shadow-xs disabled:opacity-60 cursor-pointer"
              >
                {isGenerating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>Connect Telegram</span>
              </button>
            </div>
          ) : (
            /* Active Linking Code State */
            <div className="rounded-xl border border-accent/35 bg-surface-subtle/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Finish connecting in Telegram:
                </span>
                <div className="flex items-center gap-1 text-[11px] font-mono text-accent">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Expires in {formatSeconds(timeLeft)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {deepLink && (
                  <a
                    href={deepLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-4 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <span>Open in Telegram</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={copyCode}
                  className="h-10 px-3.5 rounded-xl border border-border bg-surface hover:border-accent text-xs font-mono text-foreground transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <span className="font-semibold tracking-widest">{linkCode}</span>
                  {isCopied ? (
                    <Check className="h-3.5 w-3.5 text-positive" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-foreground-muted" />
                  )}
                </button>
              </div>

              <p className="text-xs text-foreground-muted leading-relaxed">
                Tap <strong className="text-foreground">Open in Telegram</strong> to connect automatically, or send{" "}
                <code className="px-1.5 py-0.5 bg-surface border border-border rounded text-foreground font-mono">
                  /start {linkCode}
                </code>{" "}
                to the bot.
              </p>

              <div className="flex items-center gap-2 pt-1 text-[11px] font-mono text-foreground-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                <span>Waiting for Telegram confirmation...</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
