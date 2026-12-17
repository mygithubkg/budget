"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { MobileHeader } from "@/components/layout/MobileHeader";
import { BottomNav } from "@/components/layout/BottomNav";
import { AddTransactionSheet } from "@/components/transactions/AddTransactionSheet";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { Loader2, Plus, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [manualAddOpen, setManualAddOpen] = useState(false);

  const isChatPage = pathname === "/chat" || pathname?.startsWith("/chat");

  const getPageMeta = () => {
    if (pathname.startsWith("/analysis")) {
      return {
        title: "Analytics",
        subtitle: "Spending trends, monthly forecasts, and smart insights",
      };
    }
    if (pathname.startsWith("/dashboard/entries")) {
      return {
        title: "All Transactions",
        subtitle: "Search, filter, and review your recent income and expenses",
      };
    }
    if (pathname.startsWith("/dashboard/export")) {
      return {
        title: "Export Data",
        subtitle: "Download your transaction history as CSV, Excel, or PDF",
      };
    }
    if (pathname.startsWith("/dashboard/friends")) {
      return {
        title: "Friends & Shared Bills",
        subtitle: "Track who owes whom and settle shared expenses",
      };
    }
    if (pathname.startsWith("/settings")) {
      return {
        title: "Settings",
        subtitle: "Profile, avatar, currency, AI keys, Telegram & data export",
      };
    }
    if (pathname.startsWith("/import")) {
      return {
        title: "Import Transactions",
        subtitle: "Upload bank statements (.xlsx, .csv) or notes to add entries fast",
      };
    }
    return {
      title: "Dashboard",
      subtitle: "Your balance, monthly summary, and recent transactions",
    };
  };

  const { title: pageTitle, subtitle: pageSubtitle } = getPageMeta();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace("/login");
      } else if (
        !user.emailVerified &&
        user.providerData.some((p) => p.providerId === "password")
      ) {
        router.replace("/verify-email");
      }
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-accent" />
          </div>
          <p className="text-xs font-mono text-foreground-muted">
            Loading FinChat...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div
      className={cn(
        "relative flex w-full bg-transparent",
        isChatPage ? "h-[100dvh] overflow-hidden" : "min-h-screen"
      )}
    >
      {/* Desktop & Tablet Sidebar */}
      <Sidebar onOpenManualAdd={() => setManualAddOpen(true)} />

      {/* Main Content Area */}
      <div
        className={cn(
          "flex flex-1 flex-col min-w-0 overflow-x-hidden",
          isChatPage
            ? "h-[calc(100dvh-4rem)] sm:h-screen overflow-hidden"
            : "pb-20 sm:pb-8"
        )}
      >
        {/* Mobile Header (<640px) */}
        <MobileHeader onOpenManualAdd={() => setManualAddOpen(true)} />

        {/* Desktop Context Top Bar (>=640px) */}
        {!isChatPage && (
          <header className="hidden sm:flex items-center justify-between gap-4 px-6 lg:px-8 pt-6 pb-3 max-w-6xl w-full mx-auto">
            <div className="min-w-0">
              <h1 className="text-xl lg:text-2xl font-semibold tracking-tight text-foreground truncate">
                {pageTitle}
              </h1>
              <p className="text-xs text-foreground-muted mt-0.5 truncate">
                {pageSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/chat"
                className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-all shadow-xs active:scale-[0.98]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Chat</span>
              </Link>
              <button
                type="button"
                onClick={() => setManualAddOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface hover:bg-surface-subtle text-foreground transition-colors cursor-pointer"
                title="Add Expense or Income"
                aria-label="Add expense or income"
              >
                <Plus className="h-4 w-4" />
              </button>
              <NotificationBell />
              <Link
                href="/settings"
                className="rounded-xl active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title="Account & Settings"
                aria-label="Open Settings & Profile"
              >
                <UserAvatar size="md" className="h-10 w-10" />
              </Link>
            </div>
          </header>
        )}

        <main
          className={cn(
            "flex-1 min-w-0 pt-14 sm:pt-0",
            isChatPage && "h-full overflow-hidden flex flex-col"
          )}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav />

      {/* Manual Add Transaction Sheet */}
      <AddTransactionSheet
        open={manualAddOpen}
        onOpenChange={setManualAddOpen}
      />
    </div>
  );
}
