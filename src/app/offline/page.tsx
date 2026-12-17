"use client";

import React from "react";
import { WifiOff, RefreshCw, BookOpen } from "lucide-react";
import Link from "next/link";

export default function OfflinePage() {
  const handleRetry = () => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center p-4 sm:p-6 text-foreground">
      <div className="max-w-md w-full bg-surface border border-border card-shadow rounded-2xl p-6 sm:p-8 text-center relative overflow-hidden">
        <div className="w-14 h-14 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center mx-auto mb-5 text-foreground-muted">
          <WifiOff className="w-7 h-7" />
        </div>

        <div className="flex items-center justify-center gap-2 mb-2">
          <BookOpen className="w-4 h-4 text-accent" />
          <span className="font-mono text-[11px] uppercase tracking-widest text-foreground-muted">
            FinChat Offline
          </span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-medium text-foreground mb-3">
          You&apos;re Offline
        </h1>

        <p className="text-sm text-foreground-muted leading-relaxed mb-6">
          Your recent transactions remain available — new entries will sync automatically once your connection returns.
        </p>

        <div className="h-px bg-border my-6" />

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRetry}
            className="w-full sm:w-auto h-11 inline-flex items-center justify-center gap-2 px-5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Check Connection</span>
          </button>
          <Link
            href="/chat"
            className="w-full sm:w-auto h-11 inline-flex items-center justify-center px-5 bg-surface-subtle hover:bg-surface-hover text-foreground border border-border rounded-xl text-xs font-medium transition-colors"
          >
            Open AI Chat
          </Link>
        </div>
      </div>
    </main>
  );
}
