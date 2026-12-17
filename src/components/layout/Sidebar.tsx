"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/layout/UserAvatar";
import {
  BookOpen,
  LayoutDashboard,
  TrendingUp,
  MessageSquare,
  Users,
  Settings,
  Sun,
  Moon,
  LogOut,
  Plus,
  Sparkles,
  UploadCloud,
} from "lucide-react";

interface SidebarProps {
  onOpenManualAdd?: () => void;
}

export function Sidebar({ onOpenManualAdd }: SidebarProps) {
  const pathname = usePathname();
  const { userProfile, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/chat", label: "AI Chat", icon: MessageSquare, exact: true },
    { href: "/analysis", label: "Analytics", icon: TrendingUp, exact: true },
    { href: "/dashboard/friends", label: "Friends", icon: Users },
    { href: "/import", label: "Import", icon: UploadCloud },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <aside className="hidden sm:flex h-screen sticky top-0 w-[68px] lg:w-[240px] flex-col justify-between border-r border-border bg-surface p-2.5 lg:p-4 shrink-0 select-none transition-all duration-200 z-30">
      {/* Top Section */}
      <div className="space-y-5">
        {/* Brand Header */}
        <Link
          href="/dashboard"
          className="flex items-center justify-center lg:justify-start gap-2.5 px-1.5 py-1.5 rounded-xl hover:bg-surface-subtle transition-colors"
          title="FinChat"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl shrink-0 bg-primary text-primary-foreground shadow-xs">
            <BookOpen className="h-4.5 w-4.5" strokeWidth={2} />
          </div>
          <div className="hidden lg:flex items-center gap-2 overflow-hidden">
            <span className="font-display text-lg font-medium tracking-tight text-foreground">
              FinChat
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-foreground-muted px-1.5 py-0.5 border border-border rounded-md bg-surface-subtle">
              Finance
            </span>
          </div>
        </Link>

        {/* Quick Actions */}
        <div className="space-y-1.5">
          <Link
            href="/chat"
            className="flex items-center justify-center lg:justify-start gap-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 px-2.5 py-2.5 text-xs font-semibold transition-all shadow-xs active:scale-[0.98]"
            title="Log with AI Chat"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span className="hidden lg:inline">Add with AI</span>
          </Link>

          {onOpenManualAdd && (
            <button
              type="button"
              onClick={onOpenManualAdd}
              className="w-full flex items-center justify-center lg:justify-start gap-2 rounded-xl border border-border bg-surface-subtle/60 hover:bg-surface-subtle text-foreground px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer"
              title="Add Expense or Income"
            >
              <Plus className="h-4 w-4 shrink-0 text-foreground-muted" />
              <span className="hidden lg:inline">Add Manually</span>
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav aria-label="Primary Navigation" className="space-y-1">
          <div className="hidden lg:block px-2.5 pb-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-foreground-subtle">
            Menu
          </div>
          {navItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-center lg:justify-start gap-3 rounded-xl px-2.5 py-2.5 text-xs font-medium transition-colors group relative",
                  isActive
                    ? "bg-surface-subtle text-foreground font-semibold border border-border"
                    : "text-foreground-muted hover:bg-surface-subtle/60 hover:text-foreground border border-transparent"
                )}
                title={item.label}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    isActive
                      ? "text-accent"
                      : "text-foreground-muted group-hover:text-foreground"
                  )}
                  strokeWidth={isActive ? 2.2 : 1.8}
                />
                <span className="hidden lg:inline truncate">{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="hidden lg:block ml-auto h-1.5 w-1.5 rounded-full bg-accent"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom: User + Theme Toggle + Sign Out */}
      <div className="space-y-2.5 pt-3 border-t border-border">
        <Link
          href="/settings"
          className="flex items-center justify-center lg:justify-start gap-2.5 p-1.5 rounded-xl hover:bg-surface-subtle transition-colors"
          title="Account & Settings"
        >
          <UserAvatar size="sm" />
          <div className="hidden lg:block overflow-hidden">
            <div className="truncate text-xs font-semibold text-foreground">
              {userProfile?.displayName || "Account Holder"}
            </div>
            <div className="truncate text-[11px] font-mono text-foreground-muted">
              {userProfile?.currency || "INR"} Account
            </div>
          </div>
        </Link>

        <div className="flex items-center justify-center lg:justify-between gap-1.5">
          <button
            type="button"
            className="flex items-center justify-center lg:justify-start gap-2 px-2.5 py-2 rounded-xl text-xs text-foreground-muted hover:text-foreground hover:bg-surface-subtle transition-colors flex-1 cursor-pointer"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            title={
              theme === "dark"
                ? "Switch to Light Mode"
                : "Switch to Dark Mode"
            }
            aria-label="Toggle color theme"
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-4 w-4 text-accent shrink-0" />
                <span className="hidden lg:inline font-mono text-[11px]">Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-foreground shrink-0" />
                <span className="hidden lg:inline font-mono text-[11px]">Dark Mode</span>
              </>
            )}
          </button>

          <button
            type="button"
            className="p-2 rounded-xl text-foreground-muted hover:text-negative hover:bg-negative-soft transition-colors shrink-0 flex items-center justify-center cursor-pointer"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
