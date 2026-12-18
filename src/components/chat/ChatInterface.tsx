"use client";

import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useId,
} from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useCategories } from "@/hooks/useCategories";
import { useFriends } from "@/hooks/useFriends";
import {
  useTransactions,
  useAddTransaction,
  useDeleteTransaction,
} from "@/hooks/useTransactions";
import { useChatMessages } from "@/hooks/useChatMessages";
import {
  ParsedExpense,
  StatusQueryType,
  StatusQueryFilter,
  StatusQueryResult,
  StatusTransactionSummary,
  StatusFriendDebtSummary,
  Transaction,
} from "@/types";
import { classifyTxNature } from "@/lib/transactions/nature";
import { MessageBubble } from "./MessageBubble";
import { VoiceInputButton } from "./VoiceInputButton";
import Link from "next/link";
import {
  Send,
  Loader2,
  BookOpen,
  Camera,
  FileSpreadsheet,
  ArrowDown,
  Receipt,
  Users,
  Wallet,
  Sparkles,
  Trash2,
  Square,
  WifiOff,
  ArrowUpRight,
} from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { OFF_TOPIC_RESPONSE, ChatApiResponse } from "@/lib/validations";
import {
  isSameDay,
  isSameWeek,
  isSameMonth,
  subWeeks,
  subMonths,
} from "date-fns";
import {
  useSpeechRecognition,
  DEFAULT_SPEECH_LANG,
} from "@/hooks/useSpeechRecognition";
import { compressReceiptImage } from "@/lib/image-compress";
import { toast } from "sonner";

const QUICK_STATUS_PROMPTS = [
  { label: "Balance", query: "What is my current balance?" },
  { label: "This month", query: "How much did I spend this month?" },
  { label: "Recent", query: "Show recent transactions" },
  { label: "Who owes me?", query: "Who owes me money?" },
];

export function ChatInterface() {
  const composerId = useId();
  const receiptInputId = useId();

  const { user, userProfile, getIdToken } = useAuth();
  const { data: categories = [] } = useCategories();
  const { data: friends = [] } = useFriends();
  const { data: allTransactions = [] } = useTransactions();
  const addTransactionMutation = useAddTransaction();
  const deleteTransactionMutation = useDeleteTransaction();
  const {
    messages,
    isLoading: isMessagesLoading,
    addMessage,
    updateMessage,
    clearMessages,
  } = useChatMessages();

  const searchParams = useSearchParams();
  const [inputText, setInputText] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [srAnnouncement, setSrAnnouncement] = useState<string>("");

  const feedContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);
  const feedbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const prefill = searchParams.get("prefill");
    if (prefill) setInputText(prefill);
  }, [searchParams]);

  // Track live network connectivity
  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(window.navigator.onLine);
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // Auto-grow composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [inputText]);

  // Cleanup feedback timer on unmount
  useEffect(() => {
    return () => {
      if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
      abortControllerRef.current?.abort();
    };
  }, []);

  const showVoiceFeedback = useCallback((msg: string) => {
    setVoiceFeedback(msg);
    setSrAnnouncement(msg);
    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current);
    }
    feedbackTimeoutRef.current = setTimeout(() => {
      setVoiceFeedback(null);
    }, 4500);
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);

  const handleFeedScroll = useCallback(() => {
    const el = feedContainerRef.current;
    if (!el) return;
    const distanceFromBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight;
    setIsNearBottom(distanceFromBottom < 96);
  }, []);

  useEffect(() => {
    if (isNearBottom) {
      scrollToBottom("smooth");
    }
  }, [messages, isAiLoading, isNearBottom, scrollToBottom]);

  const insertTemplate = useCallback((template: string) => {
    setInputText(template);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        const len = template.length;
        el.setSelectionRange(len, len);
      }
    });
  }, []);

  /**
   * Status Query Handler
   */
  const handleStatusQuery = async (
    queryType: StatusQueryType,
    queryFilter?: StatusQueryFilter | null
  ): Promise<{ content: string; statusData: StatusQueryResult }> => {
    const currency = userProfile?.currency || "INR";
    const now = new Date();
    const period =
      queryFilter?.period || (queryType === "period_summary" ? "this_month" : "all");
    const categoryFilter = queryFilter?.category || null;

    const periodLabels: Record<string, string> = {
      today: "Today",
      this_week: "This Week",
      last_week: "Last Week",
      this_month: "This Month",
      last_month: "Last Month",
      all: "All Time",
    };

    const matchesPeriod = (txDate: Date) => {
      if (period === "all") return true;
      if (period === "today") return isSameDay(txDate, now);
      if (period === "this_week") return isSameWeek(txDate, now);
      if (period === "last_week") return isSameWeek(txDate, subWeeks(now, 1));
      if (period === "this_month") return isSameMonth(txDate, now);
      if (period === "last_month") return isSameMonth(txDate, subMonths(now, 1));
      return true;
    };

    const scopeTransactions =
      queryType === "period_summary"
        ? allTransactions.filter((t) => {
            const d = t.date instanceof Date ? t.date : new Date(t.date);
            if (!matchesPeriod(d)) return false;
            if (
              categoryFilter &&
              (t.category || "").toLowerCase() !== categoryFilter.toLowerCase()
            ) {
              return false;
            }
            return true;
          })
        : allTransactions;

    let totalIncome = 0;
    let totalExpense = 0;
    let totalTransfers = 0;
    scopeTransactions.forEach((t) => {
      const txNature = classifyTxNature(t);
      if (txNature === "income") {
        totalIncome += t.amount;
      } else if (txNature === "transfer") {
        totalTransfers += t.userShare ?? t.amount;
      } else {
        totalExpense += t.userShare ?? t.amount;
      }
    });
    const currentBalance = totalIncome - totalExpense;

    const recentTxList: StatusTransactionSummary[] = scopeTransactions
      .slice(0, 5)
      .map((t) => ({
        id: t.id,
        description: t.description,
        category: t.category,
        amount: t.amount,
        userShare: t.userShare,
        type: t.type,
        nature: classifyTxNature(t),
        date:
          t.date instanceof Date
            ? t.date.toISOString().split("T")[0]
            : String(t.date).split("T")[0],
      }));

    const outstandingFriends: StatusFriendDebtSummary[] = friends
      .filter((f) => f.balance !== 0)
      .map((f) => ({
        friendId: f.id,
        friendName: f.name,
        balance: f.balance,
      }));

    if (queryType === "period_summary") {
      const periodLabel = periodLabels[period] || "Selected Period";
      const scopePhrase = categoryFilter
        ? `${categoryFilter} (${periodLabel})`
        : periodLabel;
      return {
        content:
          scopeTransactions.length === 0
            ? `No entries found for ${scopePhrase}.`
            : `${scopePhrase} spend: ${formatCurrency(totalExpense, currency)} across ${scopeTransactions.length} ${
                scopeTransactions.length === 1 ? "entry" : "entries"
              }.`,
        statusData: {
          queryType: "period_summary",
          totalIncome,
          totalExpense,
          totalTransfers,
          transactionCount: scopeTransactions.length,
          periodLabel,
          categoryFilter,
          filter: queryFilter || { period, category: categoryFilter },
          transactions: recentTxList,
        },
      };
    }

    if (queryType === "balance") {
      return {
        content: `Current ledger net balance: ${formatCurrency(
          currentBalance,
          currency
        )}.`,
        statusData: {
          queryType: "balance",
          balance: currentBalance,
          totalIncome,
          totalExpense,
          totalTransfers,
        },
      };
    }

    if (queryType === "last_transactions") {
      if (recentTxList.length === 0) {
        return {
          content: "No ledger entries have been recorded yet.",
          statusData: {
            queryType: "last_transactions",
            transactions: [],
          },
        };
      }
      return {
        content: `Showing your ${recentTxList.length} most recent ruled entries:`,
        statusData: {
          queryType: "last_transactions",
          transactions: recentTxList,
        },
      };
    }

    if (queryType === "friend_debts") {
      if (outstandingFriends.length === 0) {
        return {
          content:
            "No outstanding balances with friends. All accounts are settled.",
          statusData: {
            queryType: "friend_debts",
            friendDebts: [],
          },
        };
      }
      return {
        content: `Current friend debt register:`,
        statusData: {
          queryType: "friend_debts",
          friendDebts: outstandingFriends,
        },
      };
    }

    return {
      content: `Ledger account overview:`,
      statusData: {
        queryType: "general_summary",
        balance: currentBalance,
        totalIncome,
        totalExpense,
        totalTransfers,
        transactions: recentTxList.slice(0, 3),
        friendDebts: outstandingFriends.slice(0, 2),
      },
    };
  };

  /**
   * Cancel active AI request
   */
  const handleCancelRequest = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsAiLoading(false);
    setSrAnnouncement("Request cancelled.");
  };

  /**
   * Main Send Message Handler
   */
  const handleSendMessage = async (textToSend?: string) => {
    const candidate = textToSend ?? (inputText.trim() ? inputText : isListening ? liveSpeechText : "");
    const rawText = candidate.trim();
    if (!rawText || isAiLoading || !user) return;

    if (isListening) {
      stopVoice();
    }

    if (!isOnline) {
      toast.error("You appear to be offline. Reconnect to send messages.");
      return;
    }

    if (!textToSend) {
      setInputText("");
      requestAnimationFrame(() => textareaRef.current?.focus());
    }

    setIsNearBottom(true);
    setIsAiLoading(true);
    setSrAnnouncement("Processing your message.");

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await addMessage({
        role: "user",
        content: rawText,
        intent: null,
      });

      const idToken = await getIdToken();
      const todayDate = new Date().toISOString().split("T")[0];
      const categoryNames = categories.map((c) => c.name);
      const friendNames = friends.map((f) => f.name);

      const response = await fetch("/api/chat", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify({
          message: rawText,
          categoryList: categoryNames,
          friendList: friendNames,
          todayDate,
          conversationHistory: messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || "Failed to process entry");
      }

      const result: ChatApiResponse = await response.json();

      if (result.intent === "off_topic") {
        const isServiceError =
          Boolean(result.rateLimitExhausted) ||
          Boolean(result.modelUsed?.startsWith("byok:")) ||
          Boolean(result.replyText && result.replyText !== OFF_TOPIC_RESPONSE);

        if (isServiceError) {
          const msg =
            result.replyText ||
            "AI service is temporarily unavailable. Please try again shortly.";
          await addMessage({
            role: "assistant",
            content: msg,
            status: "error",
            error: msg,
            retryPrompt: rawText,
          });
          setSrAnnouncement(`Error: ${msg}`);
          return;
        }

        await addMessage({
          role: "assistant",
          content: result.replyText || OFF_TOPIC_RESPONSE,
          intent: "off_topic",
          status: "off_topic",
        });
        setSrAnnouncement("FinChat replied with scope information.");
        return;
      }

      if (result.intent === "status_query" && result.queryType) {
        const statusResult = await handleStatusQuery(
          result.queryType,
          result.queryFilter
        );
        await addMessage({
          role: "assistant",
          content: statusResult.content,
          intent: "status_query",
          status: "status_query",
          statusData: statusResult.statusData,
        });
        setSrAnnouncement(statusResult.content);
        return;
      }

      if (result.intent === "log_transaction") {
        const txList =
          result.transactions && result.transactions.length > 0
            ? result.transactions
            : result.transaction
            ? [result.transaction]
            : [];

        if (txList.length === 0) {
          const msg =
            "Could not parse entry details. Please include an amount, item description, and category.";
          await addMessage({
            role: "assistant",
            content: msg,
            status: "error",
            retryPrompt: rawText,
          });
          setSrAnnouncement(msg);
          return;
        }

        const needsClarificationItem = txList.find(
          (t) => t.needsClarification && t.clarificationQuestion
        );

        if (needsClarificationItem) {
          const question =
            needsClarificationItem.clarificationQuestion ||
            "Please clarify the exact amount or split for this entry.";
          await addMessage({
            role: "assistant",
            content: question,
            intent: "log_transaction",
            status: "clarification",
          });
          setSrAnnouncement(question);
          return;
        }

        const promptText =
          txList.length > 1
            ? `Extracted ${txList.length} ruled entries for confirmation:`
            : "Extracted entry for confirmation:";

        await addMessage({
          role: "assistant",
          content: promptText,
          intent: "log_transaction",
          status: "pending_confirmation",
          parsedTransactions: txList,
          parsedData: txList[0],
          modelUsed: result.modelUsed || undefined,
        });
        setSrAnnouncement("Entry ready for review and confirmation.");
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      console.error(err);
      const errMsg =
        err instanceof Error
          ? err.message
          : "Could not process entry. Please verify details and try again.";
      await addMessage({
        role: "assistant",
        content: errMsg,
        status: "error",
        error: errMsg,
        retryPrompt: rawText,
      });
      setSrAnnouncement(`Error: ${errMsg}`);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsAiLoading(false);
    }
  };

  /**
   * Handle Receipt Photo Capture and Scanning
   */
  const handleReceiptCapture = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    e.target.value = "";

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      setIsNearBottom(true);
      setIsAiLoading(true);
      setSrAnnouncement("Scanning receipt photo.");
      toast.info("Compressing receipt image...");
      const [compressedDataUrl, previewThumbnailUrl] = await Promise.all([
        compressReceiptImage(file, 1600, 0.8),
        compressReceiptImage(file, 480, 0.65),
      ]);

      await addMessage({
        role: "user",
        content: "Receipt photo scanned",
        imageUrl: previewThumbnailUrl,
        entrySource: "receipt",
      });

      const token = await getIdToken();
      if (!token) throw new Error("Authentication required");

      const response = await fetch("/api/chat/receipt", {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          image: compressedDataUrl,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to parse receipt");
      }

      const txList: ParsedExpense[] = data.transactions || [];

      if (txList.length === 0) {
        const msg =
          "No clear expense items could be extracted from this photo. Please try a clearer picture or enter details manually.";
        await addMessage({
          role: "assistant",
          content: msg,
          status: "error",
          entrySource: "receipt",
          receiptError: true,
        });
        setSrAnnouncement(msg);
        return;
      }

      const headerText = data.merchant
        ? `Extracted ${txList.length} line items from ${data.merchant}:`
        : `Extracted ${txList.length} line items from receipt:`;

      await addMessage({
        role: "assistant",
        content: headerText,
        intent: "log_transaction",
        status: "pending_confirmation",
        entrySource: "receipt",
        parsedTransactions: txList,
        parsedData: txList[0],
        modelUsed: data.modelUsed || undefined,
      });
      setSrAnnouncement("Receipt items ready for review.");
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      console.error("Receipt capture error:", err);
      const errMsg =
        err instanceof Error
          ? err.message
          : "Could not process receipt photo. Please try again.";
      toast.error(errMsg);
      await addMessage({
        role: "assistant",
        content: errMsg,
        status: "error",
        error: errMsg,
        entrySource: "receipt",
        receiptError: true,
      });
      setSrAnnouncement(`Receipt scan error: ${errMsg}`);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsAiLoading(false);
    }
  };

  /**
   * Undo a just-saved transaction batch
   */
  const handleUndoConfirmed = async (
    messageId: string,
    createdTransactions: Transaction[]
  ) => {
    try {
      for (const tx of createdTransactions) {
        if (tx.id) {
          await deleteTransactionMutation.mutateAsync(tx);
        }
      }
      await updateMessage(messageId, {
        status: "cancelled",
        content: "Entry undone and removed from ledger.",
        parsedData: null,
        parsedTransactions: null,
      });
      setSrAnnouncement("Saved entry undone and removed from ledger.");
      toast.info("Entry removed from ledger");
    } catch (err) {
      console.error("Undo error:", err);
      toast.error("Could not undo entry. You can delete it from the Ledger.");
    }
  };

  /**
   * Confirm and Stamp Transactions
   */
  const handleConfirmTransaction = async (
    messageId: string,
    finalList: ParsedExpense[]
  ) => {
    if (!finalList || finalList.length === 0) return;
    setIsSaving(true);

    try {
      const sourceMsg = messages.find((m) => m.id === messageId);
      const isFromReceipt =
        sourceMsg?.entrySource === "receipt" ||
        Boolean(sourceMsg?.content?.toLowerCase().includes("receipt"));

      const currency = userProfile?.currency || "INR";
      const groupId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `grp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const createdTransactions: Transaction[] = [];

      for (const item of finalList) {
        const itemNature =
          item.nature || (item.type === "income" ? "income" : "spend");
        const splitsWithIds = (item.splits || []).map((s) => {
          const found = friends.find(
            (f) => f.name.toLowerCase() === s.friendName.toLowerCase()
          );
          return {
            friendId: found?.id,
            friendName: s.friendName,
            amount: s.amount,
            direction: s.direction || "they_owe_me",
          };
        });

        const txDate = new Date(item.date);
        const created = await addTransactionMutation.mutateAsync({
          groupId,
          type: item.type,
          nature: itemNature,
          amount: item.totalAmount,
          userShare: item.userShare,
          description: item.description,
          category: item.category,
          date: txDate,
          rawInput: item.description,
          source: isFromReceipt ? "receipt" : "chat",
          splits: splitsWithIds,
        });

        createdTransactions.push({
          id: created.id,
          groupId,
          type: created.type,
          nature: itemNature,
          amount: created.amount,
          userShare: created.userShare,
          description: created.description,
          category: created.category,
          date: txDate,
          createdAt: new Date(),
          rawInput: created.rawInput,
          source: created.source,
          splits: created.splits,
        });
      }

      const totalAmount = finalList.reduce(
        (acc, t) => acc + (t.totalAmount || 0),
        0
      );
      let summaryText = "";

      if (finalList.length === 1) {
        const item = finalList[0];
        summaryText = `Recorded ${formatCurrency(
          item.totalAmount,
          currency
        )} under ${item.category}.`;

        if (item.splits && item.splits.length > 0) {
          const splitNotices = item.splits.map((s) =>
            s.direction === "i_owe_them"
              ? `You owe ${s.friendName} ${formatCurrency(s.amount, currency)}`
              : `${s.friendName} owes you ${formatCurrency(s.amount, currency)}`
          );
          summaryText += ` (${splitNotices.join(", ")})`;
        }
      } else {
        summaryText = `Recorded ${finalList.length} entries totaling ${formatCurrency(
          totalAmount,
          currency
        )}.`;
      }

      await updateMessage(messageId, {
        status: "confirmed",
        content: summaryText,
        parsedTransactions: finalList,
        parsedData: finalList[0],
        groupId,
      });

      setSrAnnouncement(summaryText);

      toast.success(
        finalList.length === 1
          ? "Entry stamped into register"
          : `${finalList.length} entries stamped into register`,
        {
          duration: 8000,
          action: {
            label: "Undo",
            onClick: () =>
              void handleUndoConfirmed(messageId, createdTransactions),
          },
        }
      );
    } catch (err: unknown) {
      console.error(err);
      const errMsg =
        err instanceof Error
          ? err.message
          : "Failed to commit entry to register.";
      toast.error(errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelConfirmation = async (messageId: string) => {
    try {
      await updateMessage(messageId, {
        status: "cancelled",
        content: "Entry discarded.",
        parsedData: null,
      });
      setSrAnnouncement("Entry discarded.");
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearSession = async () => {
    if (isClearing || isAiLoading || isSaving) return;
    try {
      setIsClearing(true);
      setConfirmClearOpen(false);
      await clearMessages();
      setSrAnnouncement("Chat session cleared.");
      toast.info("Chat session cleared");
    } catch (err) {
      console.error("Failed to clear chat:", err);
      toast.error("Could not clear chat session.");
    } finally {
      setIsClearing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Web Speech API Voice Recognition
  const {
    isSupported: isSpeechSupported,
    isListening,
    transcript: voiceTranscript,
    interimTranscript: voiceInterim,
    start: startVoice,
    stop: stopVoice,
  } = useSpeechRecognition({
    lang: DEFAULT_SPEECH_LANG,
    onFinalTranscript: (finalText) => {
      setSrAnnouncement(`Recorded: ${finalText}`);
      handleSendMessage(finalText);
    },
    onError: (errMsg) => {
      showVoiceFeedback(errMsg);
    },
  });

  const handleToggleVoice = () => {
    if (isListening) {
      stopVoice();
      setSrAnnouncement("Stopped listening.");
    } else {
      setVoiceFeedback(null);
      setSrAnnouncement("Listening… speak now.");
      startVoice();
    }
  };

  const liveSpeechText = voiceInterim || voiceTranscript || "";

  // Derive fallback retry prompts for error messages from the nearest prior user text
  const getFallbackRetryPrompt = (index: number): string | undefined => {
    for (let i = index - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role === "user" && m.content && !m.imageUrl) {
        return m.content;
      }
      if (m.role === "user" && m.imageUrl) {
        return undefined;
      }
    }
    return undefined;
  };

  return (
    <div className="relative flex h-full w-full flex-col bg-transparent overflow-hidden select-text">
      {/* Desktop Header (MobileHeader handles <640px chrome without duplicating 56px) */}
      <header className="hidden sm:flex h-14 items-center justify-between border-b border-border bg-surface/90 backdrop-blur-xl px-6 shrink-0 transition-colors">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs shrink-0">
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-foreground leading-tight truncate">
              AI Chat
            </h1>
            <p className="text-xs font-mono text-foreground-muted truncate">
              Log expenses, splits &amp; receipts · Auto-clears after 2h
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-full border ${
              isOnline
                ? "border-border bg-surface-subtle text-foreground-muted"
                : "border-negative/30 bg-negative-soft text-negative"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isOnline ? "bg-positive" : "bg-negative"
              }`}
            />
            {isOnline ? "Ready" : "Offline"}
          </span>

          <Link
            href="/dashboard/entries"
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface hover:bg-surface-subtle px-3 h-9 text-xs font-medium text-foreground transition-colors"
          >
            <span>Ledger</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-foreground-muted" />
          </Link>

          {messages.length > 0 &&
            (confirmClearOpen ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleClearSession}
                  disabled={isClearing || isAiLoading || isSaving}
                  className="inline-flex items-center gap-1 rounded-xl border border-negative/40 bg-negative-soft px-3 h-9 text-xs font-semibold text-negative hover:bg-negative hover:text-white transition-colors cursor-pointer"
                >
                  <span>Confirm clear</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(false)}
                  className="inline-flex items-center rounded-xl border border-border bg-surface hover:bg-surface-subtle px-2.5 h-9 text-xs font-medium text-foreground-muted cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                disabled={isClearing || isAiLoading || isSaving}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle px-3 h-9 text-xs font-medium text-foreground-muted hover:text-negative transition-colors disabled:opacity-40 cursor-pointer"
                title="Clear current chat session"
                aria-label="Clear current chat session"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            ))}
        </div>
      </header>

      {/* Offline Banner (Mobile & Desktop) */}
      {!isOnline && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 border-b border-negative/30 bg-negative-soft px-4 py-2 text-xs font-mono text-negative shrink-0"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>You are offline. Reconnect to send new messages.</span>
        </div>
      )}

      {/* Centered Ledger Feed */}
      <div
        ref={feedContainerRef}
        onScroll={handleFeedScroll}
        role="log"
        aria-label="Conversation transcript"
        tabIndex={0}
        className="relative flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-6 overscroll-contain touch-pan-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <div className="mx-auto max-w-[700px] space-y-3">
          {/* Mobile Session Utility Bar when messages exist */}
          {messages.length > 0 && (
            <div className="flex sm:hidden items-center justify-between px-1 pb-1 text-xs font-mono text-foreground-muted gap-2">
              <span>Auto-clears after 2h</span>
              {confirmClearOpen ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleClearSession}
                    disabled={isClearing || isAiLoading || isSaving}
                    className="inline-flex items-center text-xs font-mono font-semibold text-negative py-1 px-2.5 rounded-lg border border-negative/40 bg-negative-soft cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearOpen(false)}
                    className="inline-flex items-center text-xs font-mono text-foreground-muted py-1 px-2 rounded-lg border border-border bg-surface cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  disabled={isClearing || isAiLoading || isSaving}
                  className="inline-flex items-center gap-1 text-xs font-mono text-foreground-muted hover:text-negative py-1 px-2 rounded-lg border border-border bg-surface cursor-pointer disabled:opacity-40"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear chat</span>
                </button>
              )}
            </div>
          )}

          {/* Loading Skeleton */}
          {isMessagesLoading && (
            <div
              className="space-y-4 py-4"
              aria-label="Loading conversation"
              role="status"
            >
              <div className="flex justify-end">
                <div className="h-16 w-2/3 sm:w-1/2 rounded-2xl border border-border bg-surface-subtle/60 animate-pulse motion-reduce:animate-none" />
              </div>
              <div className="flex justify-start">
                <div className="h-28 w-full max-w-md rounded-2xl border border-border bg-surface-subtle/60 animate-pulse motion-reduce:animate-none" />
              </div>
              <div className="flex justify-start">
                <div className="h-14 w-3/4 max-w-sm rounded-2xl border border-border bg-surface-subtle/60 animate-pulse motion-reduce:animate-none" />
              </div>
            </div>
          )}

          {/* Empty State */}
          {!isMessagesLoading && messages.length === 0 && (
            <div className="py-6 sm:py-10 px-1 space-y-6">
              <div className="text-center space-y-2.5">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface text-accent card-shadow">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
                  What would you like to log or check?
                </h2>
                <p className="text-sm text-foreground-muted max-w-md mx-auto leading-relaxed">
                  Type, speak, or scan a receipt. Chats auto-clear after 2 hours; confirmed entries stay permanently in your ledger.
                </p>
              </div>

              {/* 2x2 Action & Template Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-xl mx-auto">
                <button
                  type="button"
                  onClick={() => insertTemplate("Spent 250 on ")}
                  className="group flex items-start gap-3 rounded-2xl border border-border bg-surface hover:bg-surface-subtle hover:border-border-strong p-3.5 text-left transition-colors active:scale-[0.99] cursor-pointer card-shadow"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-foreground">
                      Log an expense
                    </div>
                    <p className="text-xs text-foreground-muted mt-0.5">
                      e.g. &ldquo;Spent 250 on coffee&rdquo;
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => insertTemplate("Dinner 1200 split with ")}
                  className="group flex items-start gap-3 rounded-2xl border border-border bg-surface hover:bg-surface-subtle hover:border-border-strong p-3.5 text-left transition-colors active:scale-[0.99] cursor-pointer card-shadow"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-positive-soft text-positive">
                    <Users className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-foreground">
                      Split with a friend
                    </div>
                    <p className="text-xs text-foreground-muted mt-0.5">
                      e.g. &ldquo;Dinner 1200 split with Alex&rdquo;
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => receiptInputRef.current?.click()}
                  className="group flex items-start gap-3 rounded-2xl border border-border bg-surface hover:bg-surface-subtle hover:border-border-strong p-3.5 text-left transition-colors active:scale-[0.99] cursor-pointer card-shadow"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info">
                    <Receipt className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-foreground">
                      Scan a receipt
                    </div>
                    <p className="text-xs text-foreground-muted mt-0.5">
                      Extract line items from a photo
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleSendMessage("What is my current balance?")
                  }
                  className="group flex items-start gap-3 rounded-2xl border border-border bg-surface hover:bg-surface-subtle hover:border-border-strong p-3.5 text-left transition-colors active:scale-[0.99] cursor-pointer card-shadow"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-foreground">
                      Check my balance
                    </div>
                    <p className="text-xs text-foreground-muted mt-0.5">
                      Instant income, spend &amp; net view
                    </p>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Active Messages */}
          {messages.map((msg, idx) => {
            const priorUserImg =
              msg.status === "pending_confirmation" &&
              (msg.entrySource === "receipt" ||
                msg.content?.toLowerCase().includes("receipt"))
                ? [...messages.slice(0, idx)]
                    .reverse()
                    .find((m) => m.role === "user" && Boolean(m.imageUrl))
                    ?.imageUrl
                : undefined;

            return (
              <MessageBubble
                key={msg.id}
                message={msg}
                currency={userProfile?.currency}
                receiptImageUrl={priorUserImg}
                retryPrompt={
                  msg.status === "error"
                    ? msg.retryPrompt || getFallbackRetryPrompt(idx)
                    : undefined
                }
                onConfirm={handleConfirmTransaction}
                onCancel={handleCancelConfirmation}
                onRetry={(text) => handleSendMessage(text)}
                onRetakeReceipt={() => receiptInputRef.current?.click()}
                onEditPrompt={(text) => insertTemplate(text)}
                onQuickPrompt={(text, autoSubmit) =>
                  autoSubmit ? handleSendMessage(text) : insertTemplate(text)
                }
                isSaving={isSaving}
              />
            );
          })}

          {/* AI Thinking + Cancel */}
          {isAiLoading && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface/80 px-3.5 py-2.5 my-2 max-w-xs">
              <div className="flex items-center gap-2 text-foreground-muted font-mono text-xs">
                <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none text-accent shrink-0" />
                <span>Understanding entry...</span>
              </div>
              <button
                type="button"
                onClick={handleCancelRequest}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-subtle hover:bg-surface-hover px-2 py-1 text-xs font-mono text-foreground transition-colors cursor-pointer"
                aria-label="Cancel request"
              >
                <Square className="h-2.5 w-2.5 fill-current" />
                <span>Stop</span>
              </button>
            </div>
          )}

          {/* Floating Jump to Latest Pill inside scroll viewport */}
          {!isNearBottom && messages.length > 0 && (
            <div className="pointer-events-none sticky bottom-2 z-10 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setIsNearBottom(true);
                  scrollToBottom("smooth");
                }}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/95 backdrop-blur-md px-3.5 py-2 text-xs font-mono font-semibold text-foreground shadow-md hover:bg-surface-subtle transition-colors cursor-pointer"
              >
                <ArrowDown className="h-3.5 w-3.5 text-accent" />
                <span>Jump to latest</span>
              </button>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Bar pinned to bottom */}
      <div className="sticky bottom-0 z-20 border-t border-border bg-surface/95 backdrop-blur-xl p-2.5 sm:p-4 pb-safe shrink-0 space-y-2 transition-colors">
        <div className="mx-auto max-w-[700px]">
          <div className="sr-only" aria-live="polite" role="status">
            {srAnnouncement}
          </div>
          {voiceFeedback && (
            <div className="mb-1.5 flex items-center justify-between rounded-xl border border-negative/30 bg-negative-soft px-3 py-2 text-xs font-mono text-negative">
              <span>{voiceFeedback}</span>
              <button
                type="button"
                onClick={() => setVoiceFeedback(null)}
                className="min-h-[32px] min-w-[32px] flex items-center justify-center text-negative hover:text-negative/80 ml-2 font-semibold cursor-pointer"
                aria-label="Dismiss voice feedback"
              >
                ✕
              </button>
            </div>
          )}
        </div>

        {/* Quick-status rail for returning / active sessions */}
        {messages.length > 0 &&
          !inputText.trim() &&
          !isListening &&
          !isAiLoading && (
            <div
              className="mx-auto max-w-[700px] flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
              aria-label="Quick ledger queries"
            >
              {QUICK_STATUS_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleSendMessage(item.query)}
                  className="min-h-[36px] px-3 py-1 rounded-full border border-border bg-surface-subtle/70 hover:bg-surface-subtle hover:border-border-strong text-xs font-mono text-foreground whitespace-nowrap transition-colors shrink-0 cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

        {/* Composer Form: 2-row on <640px for full-width typing, 1-row on sm:+ */}
        <div className="mx-auto flex max-w-[700px] flex-col sm:flex-row sm:items-end gap-2">
          <div className="relative flex-1 min-w-0 w-full">
            <label htmlFor={composerId} className="sr-only">
              Message FinChat AI
            </label>
            {isListening ? (
              <div className="w-full min-h-[44px] max-h-28 py-2.5 px-3.5 rounded-xl border border-accent/40 bg-accent-soft text-sm flex items-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full bg-accent animate-ping motion-reduce:animate-none shrink-0" />
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-accent shrink-0">
                  Listening:
                </span>
                <span className="italic text-foreground truncate">
                  {liveSpeechText || "Speak now..."}
                </span>
              </div>
            ) : (
              <textarea
                id={composerId}
                ref={textareaRef}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Spent 500 on groceries, or 'What is my balance?'"
                className="w-full min-h-[44px] max-h-[120px] py-2.5 px-3.5 rounded-xl border border-border bg-surface-subtle/60 text-base sm:text-sm text-foreground placeholder:text-foreground-muted focus:border-border-strong focus:outline-none resize-none touch-manipulation leading-snug"
                rows={1}
              />
            )}
          </div>

          <input
            id={receiptInputId}
            type="file"
            ref={receiptInputRef}
            onChange={handleReceiptCapture}
            accept="image/*"
            capture="environment"
            aria-label="Upload or capture receipt photo"
            className="hidden"
          />

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => receiptInputRef.current?.click()}
                disabled={isAiLoading}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-subtle/60 hover:bg-surface-subtle hover:border-border-strong active:scale-95 text-foreground-muted hover:text-foreground transition-colors transition-transform disabled:opacity-40 shrink-0 touch-manipulation cursor-pointer"
                title="Scan Receipt Photo"
                aria-label="Scan Receipt Photo"
              >
                <Camera className="h-4 w-4" />
              </button>

              <Link
                href="/import"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-subtle/60 hover:bg-surface-subtle hover:border-border-strong active:scale-95 text-foreground-muted hover:text-foreground transition-colors transition-transform shrink-0 touch-manipulation"
                title="Import Statement (.xlsx, .csv, .docx)"
                aria-label="Import Statement (.xlsx, .csv, .docx)"
              >
                <FileSpreadsheet className="h-4 w-4" />
              </Link>

              <VoiceInputButton
                isSupported={isSpeechSupported}
                isListening={isListening}
                onToggle={handleToggleVoice}
                disabled={isAiLoading}
              />
            </div>

            <button
              type="button"
              onClick={() => handleSendMessage()}
              disabled={
                (!inputText.trim() && !(isListening && liveSpeechText.trim())) ||
                isAiLoading ||
                !isOnline
              }
              className="flex h-11 min-w-[44px] px-4 sm:w-11 sm:px-0 items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary/90 active:scale-95 text-primary-foreground transition-colors transition-transform disabled:opacity-40 shrink-0 touch-manipulation shadow-xs cursor-pointer"
              title="Send message"
              aria-label="Send message"
            >
              {isAiLoading ? (
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span className="text-xs font-semibold sm:hidden">Send</span>
                </>
              )}
            </button>
          </div>
        </div>

        <p className="mx-auto max-w-[700px] text-center text-xs font-mono text-foreground-muted hidden sm:block">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
