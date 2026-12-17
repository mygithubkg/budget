"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "next-themes";
import { SUPPORTED_CURRENCIES } from "@/lib/constants";
import { AVATAR_OPTIONS, getInitials } from "@/lib/avatars";
import { UserAvatar } from "@/components/layout/UserAvatar";
import Link from "next/link";
import {
  Coins,
  Palette,
  User,
  ShieldCheck,
  LogOut,
  Loader2,
  Smartphone,
  Sparkles,
  Send,
  Download,
  HelpCircle,
  Sliders,
  UploadCloud,
  FileSpreadsheet,
  ArrowRight,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { PWAInstallButton } from "@/components/pwa/InstallPrompt";
import { TelegramConnectCard } from "@/components/telegram/TelegramConnectCard";
import { ExportTransactionsCard } from "@/components/export/ExportTransactionsCard";
import { AIProviderCard } from "@/components/settings/AIProviderCard";
import { FAQSection } from "@/components/settings/FAQSection";

type SettingsTab = "general" | "ai" | "telegram" | "export" | "faq";

interface TabDefinition {
  id: SettingsTab;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ElementType;
}

const SETTINGS_TABS: TabDefinition[] = [
  {
    id: "general",
    label: "Account & Profile",
    shortLabel: "Account",
    description: "Profile photo, avatar selection, currency, theme, and app installation.",
    icon: Sliders,
  },
  {
    id: "ai",
    label: "AI Engine (BYOK)",
    shortLabel: "AI Engine",
    description: "Bring your own API key (Groq, Gemini, Claude) with AES-256 server encryption.",
    icon: Sparkles,
  },
  {
    id: "telegram",
    label: "Telegram Sync",
    shortLabel: "Telegram",
    description: "Link your Telegram account to add expenses and check balances on the move.",
    icon: Send,
  },
  {
    id: "export",
    label: "Import & Export",
    shortLabel: "Data",
    description: "Import bank statements and download CSV, Excel (.xlsx), or PDF reports.",
    icon: Download,
  },
  {
    id: "faq",
    label: "Help & FAQ",
    shortLabel: "FAQ",
    description: "Common questions, privacy guarantees, and setup guides.",
    icon: HelpCircle,
  },
];

function SettingsContent() {
  const { user, userProfile, updateCurrency, updateAvatar, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialTab = (searchParams.get("tab") as SettingsTab) || "general";
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    SETTINGS_TABS.some((t) => t.id === initialTab) ? initialTab : "general"
  );

  const [currency, setCurrency] = useState(userProfile?.currency || "INR");
  const [isUpdatingCurrency, setIsUpdatingCurrency] = useState(false);
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get("tab") as SettingsTab;
    if (tabParam && SETTINGS_TABS.some((t) => t.id === tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  useEffect(() => {
    if (userProfile?.currency) {
      setCurrency(userProfile.currency);
    }
  }, [userProfile?.currency]);

  const handleTabChange = (tabId: SettingsTab) => {
    setActiveTab(tabId);
    router.replace(`/settings?tab=${tabId}`, { scroll: false });
  };

  const handleCurrencyChange = async (newVal: string) => {
    setCurrency(newVal);
    setIsUpdatingCurrency(true);
    try {
      await updateCurrency(newVal);
      toast.success(`Currency updated to ${newVal}`);
    } catch {
      toast.error("Failed to update currency preference");
    } finally {
      setIsUpdatingCurrency(false);
    }
  };

  const handleSelectAvatar = async (nextAvatarId: string | null) => {
    setIsUpdatingAvatar(true);
    try {
      await updateAvatar(nextAvatarId);
      toast.success("Profile avatar updated");
    } catch {
      toast.error("Could not save avatar");
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  const initials = getInitials(
    userProfile?.displayName || user?.displayName,
    userProfile?.email || user?.email
  );
  const hasProfilePhoto = Boolean(user?.photoURL || userProfile?.photoURL);
  const activeAvatarId = userProfile?.avatarId ?? (hasProfilePhoto ? "photo" : "initials");

  const currentTabInfo = SETTINGS_TABS.find((t) => t.id === activeTab) || SETTINGS_TABS[0];

  return (
    <div className="flex-1 space-y-5 px-3.5 py-4 sm:p-6 lg:p-8 max-w-4xl mx-auto text-foreground">
      {/* Sub-navigation Tabs */}
      <div className="bg-surface-subtle p-1 rounded-xl border border-border">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {SETTINGS_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-mono whitespace-nowrap transition-all select-none shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-surface text-foreground font-semibold shadow-xs"
                    : "text-foreground-muted hover:text-foreground"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? "text-accent" : ""}`} />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section Context Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-2xl border border-border bg-surface text-xs">
        <div className="flex items-center gap-2 font-mono">
          <span className="h-2 w-2 rounded-full bg-positive shrink-0" />
          <span className="font-semibold text-foreground uppercase tracking-wider">
            {currentTabInfo.label}
          </span>
        </div>
        <span className="text-[11px] text-foreground-muted">
          {currentTabInfo.description}
        </span>
      </div>

      {/* Active Tab Content */}
      <div className="space-y-5">
        {activeTab === "general" && (
          <div className="space-y-5">
            {/* Profile & Avatar Selector Card */}
            <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-5">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <User className="h-4 w-4 text-accent" />
                <h2 className="text-sm sm:text-base font-semibold text-foreground">
                  Profile &amp; Avatar
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <UserAvatar size="lg" />

                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-foreground text-sm sm:text-base truncate">
                      {userProfile?.displayName || "Account Holder"}
                    </h3>
                    <span className="text-[10px] font-mono uppercase text-foreground-muted px-2 py-0.5 border border-border rounded-full bg-surface-subtle">
                      Personal Account
                    </span>
                  </div>
                  <p className="text-xs font-mono text-foreground-muted truncate">
                    {userProfile?.email}
                  </p>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-positive pt-0.5">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Signed in &amp; Verified</span>
                  </div>
                </div>
              </div>

              {/* Avatar Selection Grid */}
              <div className="pt-2 border-t border-border space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground">
                    Choose Display Icon
                  </span>
                  {isUpdatingAvatar && (
                    <span className="text-[11px] font-mono text-accent flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" /> Saving...
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-7 gap-2.5">
                  {/* Option: Profile Photo (when available) */}
                  {hasProfilePhoto && (
                    <button
                      type="button"
                      disabled={isUpdatingAvatar}
                      onClick={() => handleSelectAvatar(null)}
                      className={`relative flex flex-col items-center gap-1.5 p-2.5 rounded-xl border text-[11px] transition-all cursor-pointer ${
                        activeAvatarId === "photo"
                          ? "border-accent bg-accent-soft/40 text-foreground font-semibold ring-1 ring-accent"
                          : "border-border bg-surface-subtle/50 text-foreground-muted hover:text-foreground"
                      }`}
                    >
                      <div className="h-9 w-9 rounded-xl overflow-hidden border border-border">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={user?.photoURL || userProfile?.photoURL || ""}
                          alt="Profile photo"
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <span className="truncate w-full text-center">Photo</span>
                      {activeAvatarId === "photo" && (
                        <Check className="h-3 w-3 text-accent absolute top-1.5 right-1.5" />
                      )}
                    </button>
                  )}

                  {/* Option: Default 2-Letter Initials */}
                  <button
                    type="button"
                    disabled={isUpdatingAvatar}
                    onClick={() => handleSelectAvatar("initials")}
                    className={`relative flex flex-col items-center gap-1.5 p-2.5 rounded-xl border text-[11px] transition-all cursor-pointer ${
                      activeAvatarId === "initials"
                        ? "border-accent bg-accent-soft/40 text-foreground font-semibold ring-1 ring-accent"
                        : "border-border bg-surface-subtle/50 text-foreground-muted hover:text-foreground"
                    }`}
                  >
                    <div className="h-9 w-9 rounded-xl border border-border bg-surface flex items-center justify-center font-mono text-xs font-bold text-foreground">
                      {initials}
                    </div>
                    <span className="truncate w-full text-center">Initials</span>
                    {activeAvatarId === "initials" && (
                      <Check className="h-3 w-3 text-accent absolute top-1.5 right-1.5" />
                    )}
                  </button>

                  {/* 5 Curated Avatars */}
                  {AVATAR_OPTIONS.map((opt) => {
                    const AvatarIcon = opt.icon;
                    const selected = activeAvatarId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isUpdatingAvatar}
                        onClick={() => handleSelectAvatar(opt.id)}
                        className={`relative flex flex-col items-center gap-1.5 p-2.5 rounded-xl border text-[11px] transition-all cursor-pointer ${
                          selected
                            ? "border-accent bg-accent-soft/40 text-foreground font-semibold ring-1 ring-accent"
                            : "border-border bg-surface-subtle/50 text-foreground-muted hover:text-foreground"
                        }`}
                      >
                        <div
                          className={`h-9 w-9 rounded-xl border flex items-center justify-center ${opt.bgClass} ${opt.textClass} ${opt.borderClass}`}
                        >
                          <AvatarIcon className="h-4 w-4" strokeWidth={2} />
                        </div>
                        <span className="truncate w-full text-center">{opt.label}</span>
                        {selected && (
                          <Check className="h-3 w-3 text-accent absolute top-1.5 right-1.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Currency Preferences */}
            <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-4">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <Coins className="h-4 w-4 text-accent" />
                <h2 className="text-sm sm:text-base font-semibold text-foreground">
                  Default Currency
                </h2>
              </div>

              <p className="text-xs text-foreground-muted">
                Currency symbol and formatting used across balances, charts, and exports.
              </p>

              <div className="max-w-xs">
                <select
                  value={currency}
                  onChange={(e) => handleCurrencyChange(e.target.value)}
                  disabled={isUpdatingCurrency}
                  className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-xs font-mono text-foreground focus:border-border-strong focus:outline-none"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.symbol} — {c.name} ({c.code})
                    </option>
                  ))}
                </select>
                {isUpdatingCurrency && (
                  <p className="text-[11px] font-mono text-accent flex items-center gap-1.5 pt-2">
                    <Loader2 className="h-3 w-3 animate-spin" /> Saving...
                  </p>
                )}
              </div>
            </div>

            {/* Appearance Theme */}
            <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-4">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <Palette className="h-4 w-4 text-accent" />
                <h2 className="text-sm sm:text-base font-semibold text-foreground">
                  Appearance Theme
                </h2>
              </div>

              <p className="text-xs text-foreground-muted">
                Switch between Light Mode, Dark Mode, or follow your device setting.
              </p>

              <div className="grid grid-cols-3 gap-3 max-w-md font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`flex flex-col items-center justify-between rounded-xl border p-3.5 text-xs transition-all cursor-pointer ${
                    theme === "light"
                      ? "border-accent bg-surface-subtle text-foreground font-semibold ring-1 ring-accent"
                      : "border-border bg-surface text-foreground-muted hover:text-foreground"
                  }`}
                >
                  <div className="h-6 w-6 rounded-lg bg-[#F3EFE6] border border-[#DFD7C8] mb-2" />
                  <span>Light Mode</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`flex flex-col items-center justify-between rounded-xl border p-3.5 text-xs transition-all cursor-pointer ${
                    theme === "dark"
                      ? "border-accent bg-surface-subtle text-foreground font-semibold ring-1 ring-accent"
                      : "border-border bg-surface text-foreground-muted hover:text-foreground"
                  }`}
                >
                  <div className="h-6 w-6 rounded-lg bg-[#151924] border border-[#283044] mb-2" />
                  <span>Dark Mode</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme("system")}
                  className={`flex flex-col items-center justify-between rounded-xl border p-3.5 text-xs transition-all cursor-pointer ${
                    theme === "system"
                      ? "border-accent bg-surface-subtle text-foreground font-semibold ring-1 ring-accent"
                      : "border-border bg-surface text-foreground-muted hover:text-foreground"
                  }`}
                >
                  <div className="h-6 w-6 rounded-lg bg-gradient-to-r from-[#F3EFE6] to-[#151924] border border-border mb-2" />
                  <span>System Auto</span>
                </button>
              </div>
            </div>

            {/* PWA Card */}
            <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-4">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <Smartphone className="h-4 w-4 text-accent" />
                <h2 className="text-sm sm:text-base font-semibold text-foreground">
                  Install App
                </h2>
              </div>

              <p className="text-xs text-foreground-muted">
                Install FinChat on your phone or desktop for quick access and offline support.
              </p>

              <div className="flex items-center gap-3">
                <PWAInstallButton />
              </div>
            </div>

            {/* Sign Out Card */}
            <div className="rounded-2xl border border-negative/25 bg-surface p-5 sm:p-6 card-shadow space-y-4">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <LogOut className="h-4 w-4 text-negative" />
                <h2 className="text-sm sm:text-base font-semibold text-negative">
                  Session
                </h2>
              </div>

              <p className="text-xs text-foreground-muted">
                Sign out of your account on this device.
              </p>

              <button
                type="button"
                onClick={logout}
                className="h-10 px-4 rounded-xl border border-negative/30 bg-negative-soft hover:bg-negative/20 text-xs font-mono font-semibold text-negative transition-colors flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === "ai" && <AIProviderCard />}

        {activeTab === "telegram" && <TelegramConnectCard />}

        {activeTab === "export" && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <UploadCloud className="h-4 w-4 text-accent" />
                  <h2 className="text-sm sm:text-base font-semibold text-foreground">
                    Import Bank Statements (.xlsx, .csv, .docx)
                  </h2>
                </div>
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-mono text-[10px] font-semibold text-accent uppercase">
                  AI Assisted
                </span>
              </div>

              <p className="text-xs text-foreground-muted leading-relaxed">
                Upload spreadsheets or personal notes. FinChat categorizes transactions, checks for duplicates, and lets you review before saving.
              </p>

              <div>
                <Link
                  href="/import"
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 h-10 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Open Import Tool</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <ExportTransactionsCard />
          </div>
        )}

        {activeTab === "faq" && <FAQSection />}
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 p-8 flex items-center justify-center text-xs font-mono text-foreground-muted">
          <Loader2 className="h-4 w-4 animate-spin text-accent mr-2" />
          Loading Settings...
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
