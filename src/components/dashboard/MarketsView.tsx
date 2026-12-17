"use client";

import React, { useMemo } from "react";
import { useMarkets } from "@/hooks/useMarkets";
import { MarketQuote, MarketNewsArticle } from "@/types/markets";
import {
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  ExternalLink,
  Clock,
  Landmark,
  Coins,
  Newspaper,
  Info,
  Globe2,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

function formatMarketValue(val: number, currency: string = "USD"): string {
  if (typeof val !== "number" || isNaN(val)) return "—";

  if (currency === "INR") {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

function formatChange(change: number, changePercent: number, currency: string = "USD") {
  const isPositive = change >= 0;
  const sign = isPositive ? "+" : "−";
  const absChange = Math.abs(change);
  const absPercent = Math.abs(changePercent);

  const formattedAbs =
    currency === "INR"
      ? new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(absChange)
      : new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(absChange);

  return {
    isPositive,
    sign,
    text: `${sign}${formattedAbs} (${sign}${absPercent.toFixed(2)}%)`,
  };
}

function getMarketSessions() {
  const now = new Date();
  const utcDay = now.getUTCDay();
  const isWeekend = utcDay === 0 || utcDay === 6;

  const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60;
  const isIndiaOpen = !isWeekend && utcHours >= 3.75 && utcHours <= 10.0;
  const isUsOpen = !isWeekend && utcHours >= 13.5 && utcHours <= 20.0;

  return { isIndiaOpen, isUsOpen };
}

interface QuoteCardProps {
  quote: MarketQuote;
  icon?: React.ReactNode;
}

function QuoteCard({ quote, icon }: QuoteCardProps) {
  const { isPositive, sign } = formatChange(quote.change, quote.changePercent, quote.currency);
  const currencySymbol = quote.currency === "INR" ? "₹" : "$";

  return (
    <div className="relative rounded-2xl border border-border bg-surface p-4 sm:p-5 card-shadow desktop-card-hover overflow-hidden">
      <div
        className="absolute left-0 top-0 bottom-0 w-[3px]"
        style={{
          backgroundColor: isPositive ? "var(--positive)" : "var(--negative)",
        }}
      />

      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          {icon}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground leading-tight truncate">
              {quote.name}
            </h3>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="font-mono text-[10px] text-foreground-muted uppercase px-1.5 py-0.5 rounded border border-border bg-surface-subtle">
                {quote.symbol}
              </span>
              {quote.unit && (
                <span className="font-mono text-[10px] text-foreground-muted">
                  {quote.unit}
                </span>
              )}
            </div>
          </div>
        </div>

        <div
          className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono font-semibold border shrink-0 ${
            isPositive
              ? "text-positive bg-positive-soft border-positive/25"
              : "text-negative bg-negative-soft border-negative/25"
          }`}
        >
          {isPositive ? (
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <ArrowDownRight className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>
            {sign}
            {Math.abs(quote.changePercent).toFixed(2)}%
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="font-mono text-2xl font-bold tracking-tight text-foreground tabular-nums">
          {formatMarketValue(quote.value, quote.currency)}
        </span>

        <span
          className={`font-mono text-xs font-semibold tabular-nums ${
            isPositive ? "text-positive" : "text-negative"
          }`}
        >
          {sign}
          {currencySymbol}
          {Math.abs(quote.change).toFixed(2)}
        </span>
      </div>

      {(quote.high !== undefined || quote.low !== undefined) && (
        <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between text-[11px] font-mono text-foreground-muted tabular-nums">
          <span>
            L: {quote.low !== undefined ? formatMarketValue(quote.low, quote.currency) : "—"}
          </span>
          <span>
            H: {quote.high !== undefined ? formatMarketValue(quote.high, quote.currency) : "—"}
          </span>
        </div>
      )}
    </div>
  );
}

function NewsCard({ article }: { article: MarketNewsArticle }) {
  const timeAgo = useMemo(() => {
    try {
      return formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true });
    } catch {
      return "recently";
    }
  }, [article.publishedAt]);

  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 sm:p-5 card-shadow desktop-card-hover"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent bg-accent-soft border border-accent/25 px-2 py-0.5 rounded-md">
            {article.source}
          </span>
          <div className="flex items-center gap-1 text-[11px] font-mono text-foreground-muted">
            <Clock className="h-3 w-3" />
            <span>{timeAgo}</span>
          </div>
        </div>

        <h4 className="text-sm font-semibold text-foreground group-hover:text-accent transition-colors leading-snug line-clamp-2">
          {article.headline}
        </h4>

        {article.snippet && (
          <p className="mt-2 text-xs text-foreground-muted line-clamp-3 leading-relaxed">
            {article.snippet}
          </p>
        )}
      </div>

      <div className="mt-4 pt-2.5 border-t border-border flex items-center justify-between text-xs font-mono font-medium text-foreground-muted group-hover:text-foreground transition-colors">
        <span>Read coverage</span>
        <ExternalLink className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
    </a>
  );
}

export function MarketsView() {
  const { marketData, marketNews, isLoading, isRefreshing, refresh } = useMarkets();
  const sessions = useMemo(() => getMarketSessions(), []);

  const handleManualRefresh = async () => {
    try {
      await refresh();
      toast.success("Market quotes refreshed");
    } catch {
      toast.error("Failed to refresh market quotes");
    }
  };

  const updatedTimeAgo = useMemo(() => {
    const timestamp = marketData?.updatedAtMs || Date.now();
    try {
      return formatDistanceToNow(new Date(timestamp), { addSuffix: true });
    } catch {
      return "just now";
    }
  }, [marketData?.updatedAtMs]);

  if (isLoading && !marketData) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-16 bg-surface border border-border rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="h-36 bg-surface border border-border rounded-2xl" />
          <div className="h-36 bg-surface border border-border rounded-2xl" />
          <div className="h-36 bg-surface border border-border rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="h-36 bg-surface border border-border rounded-2xl" />
          <div className="h-36 bg-surface border border-border rounded-2xl" />
          <div className="h-36 bg-surface border border-border rounded-2xl" />
        </div>
      </div>
    );
  }

  const indices = marketData?.indices;
  const commodities = marketData?.commodities;
  const articles = marketNews?.articles || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface p-4 sm:p-5 rounded-2xl border border-border card-shadow">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-accent" />
            <h2 className="text-sm sm:text-base font-semibold text-foreground">
              Global Markets &amp; Commodities
            </h2>
          </div>
          <p className="text-xs text-foreground-muted">
            Major equity benchmarks and commodity futures refreshed during active sessions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold border ${
                sessions.isIndiaOpen
                  ? "bg-positive-soft text-positive border-positive/25"
                  : "bg-surface-subtle text-foreground-muted border-border"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  sessions.isIndiaOpen ? "bg-positive" : "bg-foreground-subtle"
                }`}
              />
              NSE/BSE {sessions.isIndiaOpen ? "Open" : "Closed"}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold border ${
                sessions.isUsOpen
                  ? "bg-positive-soft text-positive border-positive/25"
                  : "bg-surface-subtle text-foreground-muted border-border"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  sessions.isUsOpen ? "bg-positive" : "bg-foreground-subtle"
                }`}
              />
              US {sessions.isUsOpen ? "Open" : "Closed"}
            </span>
          </div>

          <div className="flex items-center gap-2 pl-2 border-l border-border">
            <span className="text-[11px] font-mono text-foreground-muted">
              {updatedTimeAgo}
            </span>
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="h-9 w-9 flex items-center justify-center rounded-xl border border-border bg-surface-subtle hover:bg-surface-hover text-foreground-muted hover:text-foreground transition-colors disabled:opacity-50 cursor-pointer"
              title="Refresh quotes"
              aria-label="Refresh quotes"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-accent" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3 px-1">
          <Landmark className="h-4 w-4 text-accent" />
          <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-foreground-muted">
            Key Equity Indices
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {indices?.nifty50 && (
            <QuoteCard
              quote={indices.nifty50}
              icon={<div className="h-2.5 w-2.5 rounded-full bg-[#D9483B] shrink-0" />}
            />
          )}
          {indices?.sensex && (
            <QuoteCard
              quote={indices.sensex}
              icon={<div className="h-2.5 w-2.5 rounded-full bg-[#15803D] shrink-0" />}
            />
          )}
          {indices?.nasdaq && (
            <QuoteCard
              quote={indices.nasdaq}
              icon={<div className="h-2.5 w-2.5 rounded-full bg-[#2563EB] shrink-0" />}
            />
          )}
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3 px-1">
          <Coins className="h-4 w-4 text-accent" />
          <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-foreground-muted">
            Commodity Futures
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {commodities?.gold && (
            <QuoteCard
              quote={commodities.gold}
              icon={<div className="h-2.5 w-2.5 rounded-full bg-[#B45309] shrink-0" />}
            />
          )}
          {commodities?.silver && (
            <QuoteCard
              quote={commodities.silver}
              icon={<div className="h-2.5 w-2.5 rounded-full bg-[#475569] shrink-0" />}
            />
          )}
          {commodities?.crudeOil && (
            <QuoteCard
              quote={commodities.crudeOil}
              icon={<div className="h-2.5 w-2.5 rounded-full bg-[#7C3AED] shrink-0" />}
            />
          )}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-accent" />
            <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-foreground-muted">
              Top Finance Stories
            </h3>
          </div>
          <span className="text-[11px] font-mono text-foreground-subtle">
            Marketaux
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {articles.map((article) => (
            <NewsCard key={article.id} article={article} />
          ))}
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-surface-subtle/60 p-4 text-[11px] font-mono text-foreground-muted">
        <Info className="h-4 w-4 shrink-0 text-foreground-subtle mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-foreground font-semibold">Informational Notice:</strong> Quotes are delayed by at least 15 minutes and aggregated from public endpoints for personal budgeting context only, not financial advice.
        </p>
      </div>
    </div>
  );
}
