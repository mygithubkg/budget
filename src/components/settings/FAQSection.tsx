"use client";

import React, { useMemo, useState } from "react";
import {
  HelpCircle,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Send,
  Download,
  Key,
  Search,
} from "lucide-react";

interface FAQItem {
  q: string;
  a: string;
}

interface FAQCategory {
  id: string;
  title: string;
  icon: React.ElementType;
  items: FAQItem[];
}

const FAQ_DATA: FAQCategory[] = [
  {
    id: "getting-started",
    title: "Getting Started",
    icon: BookOpen,
    items: [
      {
        q: "How do I add an expense or income?",
        a: "Open AI Chat and type or speak naturally — for example, 'Spent 450 on groceries' or 'Received 25000 freelance payout'. You can also tap the '+' button in the top bar anytime to open a quick manual form.",
      },
      {
        q: "How does FinChat pick a category for my transaction?",
        a: "The assistant reads your message and matches it with your categories (or defaults like Food & Dining, Transport, Bills, and Shopping). If you mention a new category, FinChat creates it automatically.",
      },
      {
        q: "Can I add multiple expenses in one message?",
        a: "Yes! FinChat parses multi-item messages in one go — for instance, 'Paid 500 for groceries, 250 for taxi and 1200 for electricity bill' creates separate transactions you can review and save together.",
      },
      {
        q: "How do I split a bill with friends and settle up?",
        a: "Just mention who shared it — like 'Dinner was 900, Rohit owes 300' or 'I owe Sam 500 for tickets'. FinChat tracks running balances on the Friends page where you can check history and mark payments settled in one tap.",
      },
    ],
  },
  {
    id: "telegram",
    title: "Telegram Sync",
    icon: Send,
    items: [
      {
        q: "How do I connect my account to Telegram?",
        a: "Go to Settings > Telegram Sync, tap 'Connect Telegram', then click 'Open in Telegram' (or send '/start <your_code>' to @FinChatLedgerBot). Your account connects in seconds.",
      },
      {
        q: "My connection code expired — what should I do?",
        a: "Linking codes expire after 10 minutes for security. Just tap 'Connect Telegram' again in Settings to generate a fresh code.",
      },
      {
        q: "How do I disconnect Telegram from my account?",
        a: "Tap 'Disconnect Telegram' inside the Telegram Sync card in Settings anytime. The bot stops syncing immediately once disconnected.",
      },
      {
        q: "Can I edit a transaction added from Telegram?",
        a: "Yes! If you want to change any detail after confirming in Telegram, open Transactions from your Dashboard and edit or delete it anytime.",
      },
    ],
  },
  {
    id: "export",
    title: "Exporting Data",
    icon: Download,
    items: [
      {
        q: "How do I download my transactions?",
        a: "Open Dashboard > Transactions > Export (or go to /dashboard/export), pick a date range preset or custom dates, choose CSV, Excel (.xlsx), or PDF, and click Download. Everything is generated privately in your browser.",
      },
      {
        q: "Why is the Download button disabled?",
        a: "Make sure your 'From Date' is not after your 'To Date' and neither date is in the future.",
      },
      {
        q: "Why does it say 'No transactions found' for my date range?",
        a: "No income or expense entries exist between those selected dates. Pick an earlier start date or tap 'All Time' to include older transactions.",
      },
      {
        q: "Can I export future dates?",
        a: "No. Exports include recorded transactions up to today's date.",
      },
    ],
  },
  {
    id: "byok",
    title: "Using Your Own AI Key",
    icon: Key,
    items: [
      {
        q: "What is 'Custom API Key' and why use it?",
        a: "It lets you connect your own API key from Groq, Google Gemini, or Anthropic Claude so you control your own rate limits and preferred AI model.",
      },
      {
        q: "Where do I get an API key for Groq, Gemini, or Claude?",
        a: "You can create free or paid keys from Groq (console.groq.com), Google AI Studio (aistudio.google.com), or Anthropic Console (console.anthropic.com) using the links in the AI Provider section.",
      },
      {
        q: "What happens if my personal key hits a limit or fails?",
        a: "FinChat shows a clear error explaining what happened with your key and lets you switch back cleanly instead of failing silently.",
      },
      {
        q: "How do I switch back to FinChat's default AI?",
        a: "Open AI Provider in Settings, choose 'FinChat Default' (or tap the trash icon next to your saved key), and save.",
      },
    ],
  },
];

export function FAQSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({
    "getting-started-0": true,
  });

  const toggleItem = (key: string) => {
    setOpenItems((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FAQ_DATA;
    return FAQ_DATA.map((cat) => ({
      ...cat,
      items: cat.items.filter(
        (item) =>
          item.q.toLowerCase().includes(q) ||
          item.a.toLowerCase().includes(q) ||
          cat.title.toLowerCase().includes(q)
      ),
    })).filter((cat) => cat.items.length > 0);
  }, [searchQuery]);

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-5 text-foreground">
      {/* Section Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-accent" />
          <h2 className="font-display text-lg font-medium text-foreground">
            Help & Frequently Asked Questions
          </h2>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground-subtle" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search help topics..."
            className="w-full h-9 rounded-xl border border-border bg-surface-subtle/60 pl-8 pr-3 text-xs text-foreground placeholder:text-foreground-subtle focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {filteredCategories.length === 0 ? (
        <div className="py-8 text-center text-xs font-mono text-foreground-muted">
          No matching help articles found.
        </div>
      ) : (
        <div className="space-y-5">
          {filteredCategories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div key={cat.id} className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono uppercase text-foreground-muted">
                  <Icon className="h-3.5 w-3.5 text-accent" />
                  <span className="font-semibold tracking-wider">{cat.title}</span>
                </div>

                <div className="divide-y divide-border border border-border rounded-xl bg-surface-subtle/40 overflow-hidden">
                  {cat.items.map((item, idx) => {
                    const key = `${cat.id}-${idx}`;
                    const isOpen = !!openItems[key] || Boolean(searchQuery.trim());

                    return (
                      <div key={key} className="transition-colors">
                        <button
                          type="button"
                          onClick={() => toggleItem(key)}
                          className="w-full flex items-center justify-between gap-3 p-3.5 text-left hover:bg-surface-subtle transition-colors cursor-pointer"
                        >
                          <span className="text-xs sm:text-sm font-medium text-foreground">
                            {item.q}
                          </span>
                          <div className="text-foreground-muted shrink-0">
                            {isOpen ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </div>
                        </button>

                        {isOpen && (
                          <div className="px-3.5 pb-3.5 pt-2 text-xs text-foreground-muted leading-relaxed bg-surface/60 border-t border-border/60">
                            <p>{item.a}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
