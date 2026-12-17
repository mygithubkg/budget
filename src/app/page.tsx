"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "next-themes";
import {
  BookOpen,
  ArrowRight,
  Sparkles,
  Send,
  Download,
  Key,
  ShieldCheck,
  Users,
  CheckCircle2,
  Lock,
  Loader2,
  Menu,
  X,
  Sun,
  Moon,
  ChevronDown,
  Mic,
  Camera,
} from "lucide-react";

interface DemoPreset {
  id: string;
  label: string;
  prompt: string;
  entries: {
    category: string;
    title: string;
    amount: string;
    tone: "negative" | "positive";
  }[];
  balanceAfter: string;
}

const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "mixed",
    label: "Bills + Split",
    prompt: "Paid 2400 for electricity bill, 600 for groceries, and Sam owes 200 for coffee",
    entries: [
      { category: "Utilities & Bills", title: "Electricity Bill", amount: "−₹2,400.00", tone: "negative" },
      { category: "Groceries", title: "Grocery Run", amount: "−₹600.00", tone: "negative" },
      { category: "Friend Tab · Sam", title: "Coffee Split", amount: "+₹200.00 owed", tone: "positive" },
    ],
    balanceAfter: "₹64,150.00",
  },
  {
    id: "dinner",
    label: "Group Dinner",
    prompt: "Dinner at Indigo 3600 split equally with Maya and Kabir",
    entries: [
      { category: "Food & Dining", title: "Your Share (1/3)", amount: "−₹1,200.00", tone: "negative" },
      { category: "Friend Tab · Maya", title: "Dinner Split", amount: "+₹1,200.00 owed", tone: "positive" },
      { category: "Friend Tab · Kabir", title: "Dinner Split", amount: "+₹1,200.00 owed", tone: "positive" },
    ],
    balanceAfter: "₹65,950.00",
  },
  {
    id: "income",
    label: "Salary + Rent",
    prompt: "Received 95000 monthly salary and paid 22000 apartment rent",
    entries: [
      { category: "Salary / Income", title: "Monthly Salary", amount: "+₹95,000.00", tone: "positive" },
      { category: "Rent & Housing", title: "Apartment Rent", amount: "−₹22,000.00", tone: "negative" },
    ],
    balanceAfter: "₹1,40,150.00",
  },
];

const FAQ_ITEMS = [
  {
    q: "Is my financial data private and encrypted?",
    a: "Yes. Your ledger entries reside in access-controlled user accounts, personal AI keys (Groq, Gemini, Claude) are encrypted server-side with AES-256-GCM, and FinChat contains zero ad trackers or third-party data sharing.",
  },
  {
    q: "Can I export my ledger statements anytime?",
    a: "Yes. Generate client-side CSV, Excel (.xlsx), and formatted PDF passbook statements with custom date ranges directly from Settings.",
  },
  {
    q: "How does Bring Your Own Key (BYOK) work?",
    a: "You can connect your own Groq, Google Gemini, or Anthropic Claude API key in Settings. Requests route securely through the server without exposing credentials to the browser or adding usage markups.",
  },
  {
    q: "Can I log expenses from Telegram or by voice?",
    a: "Yes. Link @FinChatLedgerBot in Settings to log expenses or query balances from Telegram, or use voice dictation and receipt photo capture inside the web register.",
  },
];

export default function LandingPage() {
  const { user, loading } = useAuth();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDemoId, setActiveDemoId] = useState<string>("mixed");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const activeDemo = DEMO_PRESETS.find((d) => d.id === activeDemoId) || DEMO_PRESETS[0];

  useEffect(() => {
    if (!loading && user) {
      if (!user.emailVerified && user.providerData.some((p) => p.providerId === "password")) {
        router.replace("/verify-email");
      } else {
        router.replace("/dashboard");
      }
    }
  }, [user, loading, router]);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const navigateTo = (path: string) => {
    setMobileMenuOpen(false);
    router.push(path);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center gap-2.5 text-xs font-mono text-foreground-muted">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
          <span>Loading FinChat...</span>
        </div>
      </div>
    );
  }

  if (user) {
    return null;
  }

  return (
    <div className="relative min-h-screen bg-transparent text-foreground selection:bg-accent/20">
      {/* 1. STICKY HEADER */}
      <header className="sticky top-0 z-50 border-b border-border bg-surface/85 backdrop-blur-xl transition-colors">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <BookOpen className="h-4 w-4" strokeWidth={2} />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display text-xl font-medium tracking-tight text-foreground">
                FinChat
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-foreground-muted px-2 py-0.5 border border-border rounded-md bg-surface-subtle">
                Finance
              </span>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-xs font-mono uppercase tracking-wider text-foreground-muted">
            <button
              type="button"
              onClick={() => scrollToSection("features")}
              className="hover:text-foreground transition-colors py-2 cursor-pointer"
            >
              Capabilities
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("how-it-works")}
              className="hover:text-foreground transition-colors py-2 cursor-pointer"
            >
              Workflow
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("telegram")}
              className="hover:text-foreground transition-colors py-2 cursor-pointer"
            >
              Telegram
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("byok")}
              className="hover:text-foreground transition-colors py-2 cursor-pointer"
            >
              BYOK
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("faq")}
              className="hover:text-foreground transition-colors py-2 cursor-pointer"
            >
              FAQ
            </button>
          </nav>

          <div className="hidden sm:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-subtle/60 hover:bg-surface-subtle text-foreground-muted hover:text-foreground transition-colors cursor-pointer"
              aria-label="Toggle color theme"
              title="Toggle Light / Dark Mode"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-accent" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigateTo("/login")}
              className="px-3.5 h-10 text-xs font-mono font-medium text-foreground-muted hover:text-foreground transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigateTo("/login?tab=signup")}
              className="px-4 h-10 rounded-xl bg-primary hover:bg-primary/90 text-xs font-semibold text-primary-foreground transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex sm:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-foreground-muted hover:text-foreground"
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-accent" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex h-10 w-10 items-center justify-center text-foreground hover:bg-surface-subtle rounded-xl cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-surface px-4 py-4 space-y-3">
            <nav className="flex flex-col space-y-1 text-xs font-mono uppercase tracking-wider text-foreground-muted">
              <button type="button" onClick={() => scrollToSection("features")} className="py-2.5 text-left hover:text-foreground cursor-pointer">
                Capabilities
              </button>
              <button type="button" onClick={() => scrollToSection("how-it-works")} className="py-2.5 text-left hover:text-foreground cursor-pointer">
                Workflow
              </button>
              <button type="button" onClick={() => scrollToSection("telegram")} className="py-2.5 text-left hover:text-foreground cursor-pointer">
                Telegram Sync
              </button>
              <button type="button" onClick={() => scrollToSection("byok")} className="py-2.5 text-left hover:text-foreground cursor-pointer">
                BYOK Engine
              </button>
              <button type="button" onClick={() => scrollToSection("faq")} className="py-2.5 text-left hover:text-foreground cursor-pointer">
                FAQ
              </button>
            </nav>
            <div className="pt-3 border-t border-border flex flex-col gap-2">
              <button
                type="button"
                onClick={() => navigateTo("/login")}
                className="w-full h-11 text-xs font-mono border border-border rounded-xl bg-surface-subtle text-foreground font-medium cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => navigateTo("/login?tab=signup")}
                className="w-full h-11 text-xs font-semibold bg-primary text-primary-foreground rounded-xl shadow-xs cursor-pointer"
              >
                Get Started Free
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. ASYMMETRIC SWISS BENTO HERO */}
      <section className="relative pt-12 pb-16 md:pt-20 md:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Value Proposition */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-[11px] font-mono text-foreground-muted uppercase tracking-wider shadow-xs">
              <span className="h-2 w-2 rounded-full bg-positive" />
              <span>AI-Powered Expense Tracker</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-medium tracking-tight text-foreground leading-[1.08]">
              The smart expense tracker for people who{" "}
              <span className="italic text-accent">hate spreadsheets.</span>
            </h1>

            <p className="max-w-xl mx-auto lg:mx-0 text-base text-foreground-muted leading-relaxed">
              Skip manual forms and cluttered sheets. Type, speak, or snap a receipt of what you spent, earned, or split with friends — FinChat organizes every transaction automatically.
            </p>

            <div className="pt-1 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
              <button
                type="button"
                onClick={() => navigateTo("/login?tab=signup")}
                className="w-full sm:w-auto px-6 h-12 rounded-xl bg-primary hover:bg-primary/90 text-sm font-semibold text-primary-foreground transition-all shadow-xs flex items-center justify-center gap-2 group cursor-pointer"
              >
                <span>Get Started Free</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("features")}
                className="w-full sm:w-auto px-6 h-12 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-sm font-medium text-foreground transition-colors cursor-pointer"
              >
                See Features
              </button>
            </div>

            <div className="pt-3 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs font-mono text-foreground-muted">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-positive shrink-0" />
                Client-Side Exports
              </span>
              <span className="flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-positive shrink-0" />
                AES-256 BYOK
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-positive shrink-0" />
                Zero Ad Tracking
              </span>
            </div>
          </div>

          {/* Right Column: Interactive Register Folio Card */}
          <div id="demo" className="lg:col-span-5 scroll-mt-24">
            <div className="rounded-2xl border border-border bg-surface card-shadow overflow-hidden">
              {/* Card Titlebar */}
              <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-4 py-3 text-[11px] font-mono text-foreground-muted">
                <span className="font-semibold text-foreground uppercase tracking-wider">
                  LIVE AI DEMO
                </span>
                <span className="text-positive font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-positive-soft border border-positive/20">
                  AUTO-SAVED
                </span>
              </div>

              {/* Interactive Sample Switcher */}
              <div className="px-4 py-2.5 border-b border-border flex items-center gap-2 overflow-x-auto no-scrollbar">
                {DEMO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setActiveDemoId(preset.id)}
                    className={`tab-card-3d px-3 py-1.5 text-[11px] font-mono whitespace-nowrap cursor-pointer ${
                      activeDemoId === preset.id
                        ? "tab-card-3d-active text-foreground font-semibold"
                        : "text-foreground-muted hover:text-foreground"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Simulated Ruled Register Body */}
              <div className="p-5 space-y-4">
                <div className="flex items-start gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center text-[10px] font-mono font-bold shrink-0">
                    YOU
                  </div>
                  <div className="rounded-xl bg-surface-subtle border border-border px-3.5 py-2.5 text-xs text-foreground leading-relaxed">
                    &ldquo;{activeDemo.prompt}&rdquo;
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-accent font-semibold">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{activeDemo.entries.length} Transactions Ready to Save</span>
                  </div>

                  <div className="divide-y divide-border rounded-xl border border-border bg-background/60">
                    {activeDemo.entries.map((entry, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-3.5 py-2.5 text-xs gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-foreground truncate">{entry.title}</div>
                          <div className="text-[10px] font-mono uppercase text-foreground-muted truncate">
                            {entry.category}
                          </div>
                        </div>
                        <span
                          className={`font-mono font-semibold whitespace-nowrap ${
                            entry.tone === "positive" ? "text-positive" : "text-negative"
                          }`}
                        >
                          {entry.amount}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-3 text-xs font-mono">
                    <span className="text-foreground-muted">Running Balance</span>
                    <span className="font-bold text-foreground text-sm">
                      {activeDemo.balanceAfter}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. BENTO CAPABILITIES GRID */}
      <section
        id="features"
        className="py-16 md:py-24 border-t border-border bg-surface-subtle/45 scroll-mt-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="text-[11px] font-mono uppercase text-accent font-semibold tracking-wider">
                Core Capabilities
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
                Simple as texting, clear as a dashboard.
              </h2>
            </div>
            <p className="text-sm text-foreground-muted max-w-sm">
              Every transaction, split, and insight stays in sync across web, mobile app, and Telegram.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-4 sm:gap-5">
            {/* Bento 1: Wide */}
            <div className="md:col-span-3 p-6 rounded-2xl border border-border bg-surface space-y-3 desktop-card-hover">
              <div className="flex items-center justify-between">
                <div className="h-10 w-10 rounded-xl bg-accent-soft border border-accent/20 flex items-center justify-center text-accent">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-foreground-muted">
                  <Mic className="h-3.5 w-3.5" />
                  <Camera className="h-3.5 w-3.5" />
                  <span>Text · Voice · Receipt</span>
                </div>
              </div>
              <h3 className="text-base font-semibold text-foreground">
                Chat, Voice &amp; Receipt Entry
              </h3>
              <p className="text-xs text-foreground-muted leading-relaxed">
                Add several expenses, categories, and friend splits in one message or receipt photo. FinChat separates and saves every item cleanly.
              </p>
            </div>

            {/* Bento 2: Wide */}
            <div className="md:col-span-3 p-6 rounded-2xl border border-border bg-surface space-y-3 desktop-card-hover">
              <div className="h-10 w-10 rounded-xl bg-positive-soft border border-positive/20 flex items-center justify-center text-positive">
                <BookOpen className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-foreground">
                Dashboard &amp; Spending Insights
              </h3>
              <p className="text-xs text-foreground-muted leading-relaxed">
                Track income, expenses, monthly savings rate, category totals, cash forecasts, and market watchlists in one clear dashboard.
              </p>
            </div>

            {/* Bento 3 */}
            <div className="md:col-span-2 p-6 rounded-2xl border border-border bg-surface space-y-3 desktop-card-hover">
              <div className="h-10 w-10 rounded-xl bg-warning-soft border border-warning/20 flex items-center justify-center text-warning">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-foreground">
                Friends &amp; Trip Splits
              </h3>
              <p className="text-xs text-foreground-muted leading-relaxed">
                Automatic split calculation, debt simplification across groups, shareable statements, and one-tap settlements.
              </p>
            </div>

            {/* Bento 4 */}
            <div className="md:col-span-2 p-6 rounded-2xl border border-border bg-surface space-y-3 desktop-card-hover">
              <div className="h-10 w-10 rounded-xl bg-info-soft border border-info/20 flex items-center justify-center text-info">
                <Send className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-foreground">
                Instant Telegram Sync
              </h3>
              <p className="text-xs text-foreground-muted leading-relaxed">
                Message @FinChatLedgerBot while out and about to record expenses or query your balance without opening the web app.
              </p>
            </div>

            {/* Bento 5 */}
            <div className="md:col-span-2 p-6 rounded-2xl border border-border bg-surface space-y-3 desktop-card-hover">
              <div className="h-10 w-10 rounded-xl bg-surface-subtle border border-border flex items-center justify-center text-foreground">
                <Download className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-foreground">
                Smart Import &amp; Client Exports
              </h3>
              <p className="text-xs text-foreground-muted leading-relaxed">
                Import CSV/Excel bank statements with AI duplicate detection, and export clean PDF, Excel, or CSV passbooks anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 3-STEP WORKFLOW */}
      <section id="how-it-works" className="py-16 md:py-24 border-t border-border scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <span className="text-[11px] font-mono uppercase text-accent font-semibold tracking-wider">
              3-Step Workflow
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
              From plain words to reconciled ledger
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: "01",
                title: "Speak, Snap, or Type",
                desc: "Describe expenses, income, or splits naturally via chat, voice dictation, receipt photo, or Telegram.",
              },
              {
                step: "02",
                title: "Structured Extraction",
                desc: "Your configured AI engine separates line items, matches existing categories, and calculates net shares.",
              },
              {
                step: "03",
                title: "Reconciled Passbook",
                desc: "Entries post immediately to your balance register, friend tabs, cash-flow charts, and exportable statements.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="p-6 rounded-2xl border border-border bg-surface space-y-3 desktop-card-hover"
              >
                <span className="inline-block px-2.5 py-1 rounded-lg bg-surface-subtle border border-border text-accent text-xs font-mono font-semibold">
                  STEP {item.step}
                </span>
                <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                <p className="text-xs text-foreground-muted leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. TELEGRAM & BYOK SPOTLIGHTS */}
      <section
        id="telegram"
        className="py-16 md:py-24 border-t border-border bg-surface-subtle/45 scroll-mt-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-8 card-shadow">
            <div className="space-y-4 max-w-md">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase text-accent font-semibold">
                <Send className="h-3.5 w-3.5" />
                <span>Pocket Sync</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
                Log on the move via Telegram
              </h2>
              <p className="text-xs sm:text-sm text-foreground-muted leading-relaxed">
                Stepping out of a cafe or transit gate? Send a quick message to{" "}
                <span className="font-mono text-foreground">@FinChatLedgerBot</span> and watch your web ledger update in real time.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => navigateTo("/login?tab=signup")}
                  className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
                >
                  <span>Connect Telegram Bot</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="w-full max-w-sm rounded-2xl border border-border bg-background p-4 space-y-3 font-mono text-xs">
              <div className="flex items-center gap-2 border-b border-border pb-2.5 text-[11px] text-foreground-muted">
                <span className="h-2 w-2 rounded-full bg-positive" />
                <span className="font-semibold text-foreground">@FinChatLedgerBot</span>
              </div>
              <div className="p-3 rounded-xl bg-surface border border-border text-foreground">
                &ldquo;Spent 120 on metro card&rdquo;
              </div>
              <div className="p-3 rounded-xl bg-positive-soft border border-positive/25 text-foreground space-y-1">
                <div className="font-semibold text-positive text-[11px] uppercase flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Posted to Travel</span>
                </div>
                <div>Amount: −₹120.00</div>
                <div className="text-[10px] text-foreground-muted">Balance: ₹64,030.00</div>
              </div>
            </div>
          </div>

          <div
            id="byok"
            className="rounded-2xl border border-border bg-surface p-6 sm:p-10 text-center space-y-5 scroll-mt-24"
          >
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase text-accent font-semibold">
              <Key className="h-3.5 w-3.5" />
              <span>Zero-Markup AI Engine</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
              Bring Your Own API Key (BYOK)
            </h2>
            <p className="text-xs sm:text-sm text-foreground-muted max-w-xl mx-auto leading-relaxed">
              Plug in your personal Groq, Google Gemini, or Anthropic Claude key. Keys are AES-256-GCM encrypted server-side and never exposed to the browser.
            </p>
            <div className="pt-1 flex flex-wrap justify-center gap-2.5 font-mono text-xs">
              <span className="px-4 py-2 rounded-xl border border-border bg-surface-subtle text-foreground">
                Groq · Llama 3.3 70B
              </span>
              <span className="px-4 py-2 rounded-xl border border-border bg-surface-subtle text-foreground">
                Google Gemini · Flash &amp; Pro
              </span>
              <span className="px-4 py-2 rounded-xl border border-border bg-surface-subtle text-foreground">
                Anthropic Claude · Sonnet &amp; Haiku
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 6. ACCORDION FAQ */}
      <section id="faq" className="py-16 md:py-24 border-t border-border scroll-mt-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <h2 className="font-display text-3xl font-medium tracking-tight text-foreground">
              Frequently Asked Questions
            </h2>
            <p className="text-xs font-mono uppercase text-foreground-muted tracking-wider">
              Privacy, exports &amp; AI key control
            </p>
          </div>

          <div className="divide-y divide-border rounded-2xl border border-border bg-surface overflow-hidden">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-foreground hover:bg-surface-subtle/60 transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-foreground-muted transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-foreground-muted leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. BOTTOM CTA & FOOTER */}
      <section className="py-16 md:py-20 border-t border-border bg-surface-subtle/45 text-center">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 space-y-5">
          <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
            Start tracking smarter today.
          </h2>
          <p className="text-sm text-foreground-muted">
            Clear personal finance totals paired with effortless AI chat tracking.
          </p>
          <div>
            <button
              type="button"
              onClick={() => navigateTo("/login?tab=signup")}
              className="inline-flex items-center gap-2 px-7 h-12 rounded-xl bg-primary hover:bg-primary/90 text-sm font-semibold text-primary-foreground transition-all shadow-xs cursor-pointer"
            >
              <span>Get Started Free</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-surface py-8 text-xs font-mono text-foreground-muted">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-accent" />
            <span className="font-semibold text-foreground">FinChat</span>
            <span>· Smart Expense &amp; Split Tracker</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigateTo("/login")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigateTo("/login?tab=signup")}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Register
            </button>
            <span>&copy; {new Date().getFullYear()} FinChat</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
