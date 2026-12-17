"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  Download,
  ListOrdered,
  MessageSquare,
  Plus,
  Settings,
  UploadCloud,
  Users,
  LayoutDashboard,
} from "lucide-react";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { UserAvatar } from "@/components/layout/UserAvatar";

interface MobileHeaderProps {
  titleOverride?: string;
  onOpenManualAdd?: () => void;
}

export function MobileHeader({ titleOverride, onOpenManualAdd }: MobileHeaderProps) {
  const pathname = usePathname();

  let pageTitle = "Dashboard";
  let PageIcon = LayoutDashboard;

  if (titleOverride) {
    pageTitle = titleOverride;
    PageIcon = BookOpen;
  } else if (pathname.includes("/dashboard/entries")) {
    pageTitle = "Transactions";
    PageIcon = ListOrdered;
  } else if (pathname.includes("/dashboard/export")) {
    pageTitle = "Export";
    PageIcon = Download;
  } else if (pathname.includes("/friends")) {
    pageTitle = "Friends";
    PageIcon = Users;
  } else if (pathname.includes("/analysis")) {
    pageTitle = "Analytics";
    PageIcon = Activity;
  } else if (pathname.includes("/chat")) {
    pageTitle = "AI Chat";
    PageIcon = MessageSquare;
  } else if (pathname.includes("/import")) {
    pageTitle = "Import";
    PageIcon = UploadCloud;
  } else if (pathname.includes("/settings")) {
    pageTitle = "Settings";
    PageIcon = Settings;
  }

  return (
    <header className="fixed top-0 inset-x-0 z-30 h-14 bg-surface/95 backdrop-blur-xl border-b border-border px-3.5 flex items-center justify-between sm:hidden transition-colors">
      {/* Top Left: Active Page Indicator */}
      <div className="flex items-center gap-2 min-w-0">
        <Link
          href="/dashboard"
          className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shrink-0 active:scale-95 transition-transform"
          aria-label="FinChat Home"
        >
          <BookOpen className="h-4 w-4" strokeWidth={2} />
        </Link>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-subtle border border-border min-w-0">
          <PageIcon className="h-3.5 w-3.5 text-accent shrink-0" />
          <h1 className="text-xs font-semibold tracking-tight text-foreground truncate">
            {pageTitle}
          </h1>
        </div>
      </div>

      {/* Top Right: [+] -> [Notifications] -> [User Avatar -> /settings] */}
      <div className="flex items-center gap-1.5 shrink-0">
        {onOpenManualAdd && (
          <button
            type="button"
            onClick={onOpenManualAdd}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface hover:bg-surface-subtle text-foreground active:scale-95 transition-all cursor-pointer"
            aria-label="Add expense or income"
            title="Add Expense or Income"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}

        <NotificationBell />

        <Link
          href="/settings"
          className="rounded-xl active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Open Settings & Profile"
          title="Account & Settings"
        >
          <UserAvatar size="md" />
        </Link>
      </div>
    </header>
  );
}

export default MobileHeader;
