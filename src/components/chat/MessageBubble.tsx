"use client";

import React from "react";
import Link from "next/link";
import { ChatMessage, ParsedExpense } from "@/types";
import { ConfirmationCard } from "./ConfirmationCard";
import { StatusQueryCard } from "./StatusQueryCard";
import { RecapCard } from "./RecapCard";
import { MultiLogStamps, LogStamp } from "./LogStamp";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Pencil,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { format } from "date-fns";

interface MessageBubbleProps {
  message: ChatMessage;
  currency?: string;
  retryPrompt?: string;
  receiptImageUrl?: string;
  onConfirm: (messageId: string, finalList: ParsedExpense[]) => Promise<void>;
  onCancel: (messageId: string) => void;
  onRetry?: (text: string) => void;
  onRetakeReceipt?: () => void;
  onEditPrompt?: (text: string) => void;
  onQuickPrompt?: (text: string, autoSubmit?: boolean) => void;
  isSaving?: boolean;
}

export function MessageBubble({
  message,
  currency = "INR",
  retryPrompt,
  receiptImageUrl,
  onConfirm,
  onCancel,
  onRetry,
  onRetakeReceipt,
  onEditPrompt,
  onQuickPrompt,
  isSaving,
}: MessageBubbleProps) {
  const isUser = message.role === "user";

  const messageDate =
    message.createdAt instanceof Date
      ? message.createdAt
      : typeof message.createdAt === "number"
      ? new Date(message.createdAt)
      : new Date();

  const formattedTime = format(messageDate, "h:mm a");
  const effectiveRetryPrompt = message.retryPrompt || retryPrompt;

  if (isUser) {
    return (
      <div className="flex w-full justify-end my-3">
        <div className="flex max-w-[85%] sm:max-w-md flex-col items-end">
          <div className="rounded-2xl border border-border bg-surface px-4 py-3 card-shadow text-sm text-foreground leading-relaxed w-full">
            <span className="sr-only">You said: </span>
            <div className="flex items-center justify-between gap-4 border-b border-border pb-1.5 mb-2 text-xs font-mono text-foreground-muted uppercase tracking-wider">
              <span>You</span>
              <span>{formattedTime}</span>
            </div>
            {message.imageUrl && (
              <div className="mb-2 overflow-hidden rounded-xl border border-border max-w-[220px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={message.imageUrl}
                  alt="Uploaded receipt preview"
                  className="max-h-44 w-full object-cover"
                />
              </div>
            )}
            <p className="text-foreground break-words whitespace-pre-wrap">
              {message.content}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const hasTransactionsToConfirm =
    (message.parsedTransactions && message.parsedTransactions.length > 0) ||
    Boolean(message.parsedData);

  return (
    <div className="flex w-full justify-start my-3">
      <div className="flex w-full max-w-full flex-col items-start space-y-1.5">
        <span className="sr-only">FinChat assistant said: </span>
        {message.messageType === "recap" ? (
          <RecapCard
            content={message.content}
            recapData={message.recapData}
            currency={currency}
          />
        ) : hasTransactionsToConfirm &&
          message.status === "pending_confirmation" ? (
          <ConfirmationCard
            transactions={message.parsedTransactions || undefined}
            parsedData={message.parsedData || undefined}
            receiptImageUrl={receiptImageUrl}
            currency={currency}
            onConfirm={(finalList) => onConfirm(message.id, finalList)}
            onCancel={() => onCancel(message.id)}
            isSaving={isSaving}
          />
        ) : message.status === "status_query" && message.statusData ? (
          <div className="w-full rounded-2xl border border-border bg-surface p-4 text-sm text-foreground card-shadow space-y-2.5 leading-relaxed">
            {message.content && (
              <p className="font-medium text-foreground whitespace-pre-wrap break-words">
                {message.content}
              </p>
            )}
            <StatusQueryCard statusData={message.statusData} currency={currency} />
          </div>
        ) : message.status === "off_topic" ? (
          <div className="w-full max-w-lg rounded-2xl border border-warning/35 bg-surface p-4 text-sm text-foreground space-y-3 leading-relaxed card-shadow">
            <div className="flex items-center gap-1.5 font-mono uppercase text-xs text-warning font-semibold tracking-wider">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>FinChat Scope</span>
            </div>
            <p className="text-foreground-muted text-xs sm:text-sm">
              {message.content}
            </p>
            {onQuickPrompt && (
              <div className="flex flex-wrap gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => onQuickPrompt("What is my current balance?", true)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl border border-border bg-surface-subtle hover:bg-surface-hover text-xs font-medium text-foreground transition-colors cursor-pointer"
                >
                  Check my balance
                </button>
                <button
                  type="button"
                  onClick={() => onQuickPrompt("Spent 250 on ", false)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl border border-border bg-surface-subtle hover:bg-surface-hover text-xs font-medium text-foreground transition-colors cursor-pointer"
                >
                  Log an expense
                </button>
              </div>
            )}
          </div>
        ) : message.status === "error" ? (
          <div
            role="alert"
            className="w-full max-w-lg rounded-2xl border border-negative/40 bg-negative-soft p-3.5 text-xs sm:text-sm text-negative space-y-2.5"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="break-words">
                {message.content || "Could not process message."}
              </span>
            </div>
            {(effectiveRetryPrompt && (onRetry || onEditPrompt)) ||
            (message.receiptError && (onRetakeReceipt || onEditPrompt)) ? (
              <div className="flex flex-wrap items-center gap-2 pl-6">
                {effectiveRetryPrompt && onRetry && (
                  <button
                    type="button"
                    className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-negative/30 bg-surface px-3 py-1 text-xs font-mono font-semibold text-negative hover:bg-surface-subtle transition-colors cursor-pointer"
                    onClick={() => onRetry(effectiveRetryPrompt)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry</span>
                  </button>
                )}
                {message.receiptError && onRetakeReceipt && (
                  <button
                    type="button"
                    className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-negative/30 bg-surface px-3 py-1 text-xs font-mono font-semibold text-negative hover:bg-surface-subtle transition-colors cursor-pointer"
                    onClick={onRetakeReceipt}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Retake / Upload</span>
                  </button>
                )}
                {onEditPrompt && (
                  <button
                    type="button"
                    className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1 text-xs font-mono font-medium text-foreground hover:bg-surface-subtle transition-colors cursor-pointer"
                    onClick={() =>
                      onEditPrompt(effectiveRetryPrompt || "Spent  on ")
                    }
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>
                      {message.receiptError ? "Enter manually" : "Edit in box"}
                    </span>
                  </button>
                )}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="w-full space-y-2">
            {message.status === "confirmed" && (
              <div className="py-1">
                {message.parsedTransactions &&
                message.parsedTransactions.length > 0 ? (
                  <MultiLogStamps
                    items={message.parsedTransactions.map((t) => ({
                      amount: t.totalAmount,
                      category: t.category,
                      type: t.type,
                    }))}
                    currency={currency}
                  />
                ) : message.parsedData ? (
                  <LogStamp
                    amount={message.parsedData.totalAmount}
                    category={message.parsedData.category}
                    type={message.parsedData.type}
                    currency={currency}
                  />
                ) : null}
              </div>
            )}
            <div className="text-sm text-foreground leading-relaxed pl-1 space-y-2">
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
              {message.status === "clarification" && onQuickPrompt && (
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onQuickPrompt("Split 50/50", true)}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-xs font-mono font-medium text-accent transition-colors cursor-pointer"
                  >
                    Split 50/50
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickPrompt("All mine", true)}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-xs font-mono font-medium text-foreground transition-colors cursor-pointer"
                  >
                    All mine
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickPrompt("Split with ", false)}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl border border-border bg-surface-subtle hover:bg-surface text-xs font-mono font-medium text-foreground-muted hover:text-foreground transition-colors cursor-pointer"
                  >
                    Custom share
                  </button>
                </div>
              )}
              {message.status === "confirmed" && (
                <Link
                  href="/dashboard/entries"
                  className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-accent hover:underline"
                >
                  <span>View in Ledger</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        )}

        <span className="text-xs font-mono text-foreground-muted pl-1">
          {formattedTime}
        </span>
      </div>
    </div>
  );
}
