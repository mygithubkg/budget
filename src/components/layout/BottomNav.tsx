"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  TrendingUp,
  MessageSquare,
  Users,
  Settings,
  type LucideIcon,
} from "lucide-react";

interface NavTabItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

export function BottomNav() {
  const pathname = usePathname();

  const tabs: NavTabItem[] = [
    {
      href: "/dashboard",
      label: "Home",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      href: "/analysis",
      label: "Analytics",
      icon: TrendingUp,
    },
    {
      href: "/chat",
      label: "AI Chat",
      icon: MessageSquare,
    },
    {
      href: "/dashboard/friends",
      label: "Friends",
      icon: Users,
    },
    {
      href: "/settings",
      label: "Settings",
      icon: Settings,
    },
  ];

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 sm:hidden">
      <nav
        aria-label="Mobile Navigation"
        className="h-16 bg-surface/95 backdrop-blur-xl border-t border-border px-2 flex items-center justify-around pb-safe transition-colors"
      >
        {tabs.map((tab) => {
          const isActive = tab.exact
            ? pathname === tab.href
            : pathname.startsWith(tab.href);
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className="flex flex-col items-center justify-center flex-1 min-h-[44px] py-1 px-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl group active:scale-95 transition-transform"
            >
              <div
                className={cn(
                  "flex items-center justify-center h-7 w-11 rounded-full transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground-muted group-hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" strokeWidth={isActive ? 2.2 : 1.75} />
              </div>
              <span
                className={cn(
                  "text-[10px] tracking-wide mt-0.5 truncate transition-colors",
                  isActive
                    ? "text-foreground font-semibold"
                    : "text-foreground-muted font-medium"
                )}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export default BottomNav;
