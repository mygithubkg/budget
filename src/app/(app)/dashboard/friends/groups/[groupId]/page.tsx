"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  useGroupDetails,
  useAddGroupTransaction,
  useAddGroupSettlement,
  useAddGhostMember,
} from "@/hooks/useGroups";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { EmptyState } from "@/components/dashboard/EmptyState";
import {
  Compass,
  ArrowLeft,
  Plus,
  Share2,
  Sparkles,
  Check,
  Send,
  Loader2,
  X,
  HandCoins,
  ArrowRight,
  Receipt,
  UserPlus,
  Copy,
  Layers,
  ArrowDownRight,
  ArrowUpRight,
} from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { format } from "date-fns";
import { toast } from "sonner";

export const dynamic = "force-dynamic";

export default function GroupDetailsPage() {
  const params = useParams();
  const groupId = params.groupId as string;

  const { user, userProfile, getIdToken } = useAuth();
  const { data, isLoading, refetch } = useGroupDetails(groupId);

  const addTransactionMutation = useAddGroupTransaction(groupId);
  const addSettlementMutation = useAddGroupSettlement(groupId);
  const addGhostMutation = useAddGhostMember(groupId);

  const currency = userProfile?.currency || "INR";

  const [activeTab, setActiveTab] = useState<"ledger" | "ai" | "balances">("ledger");

  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [addGhostModalOpen, setAddGhostModalOpen] = useState(false);
  const [addExpenseModalOpen, setAddExpenseModalOpen] = useState(false);
  const [settleModalOpen, setSettleModalOpen] = useState(false);

  const [ghostName, setGhostName] = useState("");

  const [expenseDesc, setExpenseDesc] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("General");
  const [expensePaidBy, setExpensePaidBy] = useState("");

  const [settleFrom, setSettleFrom] = useState("");
  const [settleTo, setSettleTo] = useState("");
  const [settleAmount, setSettleAmount] = useState("");

  const [aiMessage, setAiMessage] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [pendingAiTransaction, setPendingAiTransaction] = useState<any | null>(null);

  const group = data?.group;
  const members = data?.members || [];
  const transactions = data?.transactions || [];
  const settlements = data?.settlements || [];
  const balances = data?.balances || [];
  const simplifiedDebts = data?.simplifiedDebts || [];

  const currentUserBalance = balances.find((b) => b.memberRef === user?.uid)?.netBalance || 0;
  const totalGroupSpend = transactions.reduce((acc, t) => acc + (t.totalAmount || 0), 0);

  const handleCopyInviteLink = () => {
    if (!group?.inviteCode) return;
    const inviteUrl = `${window.location.origin}/dashboard/friends/groups/join/${group.inviteCode}`;
    navigator.clipboard.writeText(inviteUrl);
    toast.success("Invite link copied to clipboard");
  };

  const handleAddGhost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ghostName.trim()) return;
    try {
      await addGhostMutation.mutateAsync({ name: ghostName.trim() });
      toast.success(`Added ${ghostName} to group`);
      setGhostName("");
      setAddGhostModalOpen(false);
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to add member");
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(expenseAmount);
    if (!expenseDesc.trim() || isNaN(amt) || amt <= 0) {
      toast.error("Please enter a valid description and positive amount");
      return;
    }

    const payer = expensePaidBy || user?.uid || members[0]?.id;

    try {
      await addTransactionMutation.mutateAsync({
        description: expenseDesc.trim(),
        category: expenseCategory.trim() || "General",
        totalAmount: amt,
        paidBy: payer,
        date: new Date().toISOString(),
        source: "manual",
      });

      toast.success("Group expense saved");
      setExpenseDesc("");
      setExpenseAmount("");
      setAddExpenseModalOpen(false);
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to save expense");
    }
  };

  const handleRecordSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(settleAmount);
    if (!settleFrom || !settleTo || isNaN(amt) || amt <= 0) {
      toast.error("Please select sender, receiver, and positive amount");
      return;
    }

    try {
      await addSettlementMutation.mutateAsync({
        fromMemberRef: settleFrom,
        toMemberRef: settleTo,
        amount: amt,
      });

      toast.success("Settlement saved");
      setSettleModalOpen(false);
      setSettleAmount("");
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to save settlement");
    }
  };

  const handleQuickSettleClick = (payment: any) => {
    setSettleFrom(payment.fromMemberRef);
    setSettleTo(payment.toMemberRef);
    setSettleAmount(payment.amount.toString());
    setSettleModalOpen(true);
  };

  const handleAiGroupSend = async (customText?: string) => {
    const textToSend = customText || aiMessage;
    if (!textToSend.trim() || isAiLoading) return;

    try {
      setIsAiLoading(true);
      const token = await getIdToken();
      const res = await fetch(`/api/groups/${groupId}/ai-log`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: textToSend }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to parse group expense");

      setPendingAiTransaction(json.parsed);
      setAiMessage("");
    } catch (err: any) {
      toast.error(err.message || "Could not parse group expense");
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleConfirmAiTransaction = async () => {
    if (!pendingAiTransaction) return;

    try {
      await addTransactionMutation.mutateAsync({
        description: pendingAiTransaction.description,
        category: pendingAiTransaction.category,
        totalAmount: pendingAiTransaction.totalAmount,
        paidBy: pendingAiTransaction.paidBy,
        splits: pendingAiTransaction.splits,
        date: pendingAiTransaction.date,
        source: "chat",
      });

      toast.success("Group expense saved");
      setPendingAiTransaction(null);
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to save group expense");
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-xs font-mono text-foreground-muted animate-pulse">
        Loading group details...
      </div>
    );
  }

  if (!group) {
    return (
      <div className="p-8 max-w-lg mx-auto text-center space-y-4">
        <p className="text-xs font-mono text-negative">Group not found or access denied.</p>
        <Link
          href="/dashboard/friends?tab=groups"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-accent hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Groups</span>
        </Link>
      </div>
    );
  }

  const groupTabCards = [
    {
      id: "ledger" as const,
      label: "Expenses",
      subtitle: `${transactions.length} shared items`,
      icon: Layers,
      iconBg: "bg-slate-900/10 dark:bg-slate-200/15 text-foreground",
    },
    {
      id: "ai" as const,
      label: "AI Quick Add",
      subtitle: "Type splits in plain words",
      icon: Sparkles,
      iconBg: "bg-accent-soft text-accent",
    },
    {
      id: "balances" as const,
      label: `Who Owes Whom (${simplifiedDebts.length})`,
      subtitle: "Balances & settlements",
      icon: HandCoins,
      iconBg: "bg-positive-soft text-positive",
    },
  ];

  return (
    <div className="flex-1 space-y-5 px-3.5 py-4 sm:p-6 lg:p-8 max-w-6xl mx-auto text-foreground">
      {/* Header & Breadcrumb */}
      <div className="border-b border-border pb-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/dashboard/friends?tab=groups"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-foreground-muted hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Groups</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAddGhostModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle px-3 h-9 text-xs font-medium text-foreground cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5 text-accent" />
              <span>Add Member</span>
            </button>

            <button
              type="button"
              onClick={() => setInviteModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary/90 px-3.5 h-9 text-xs font-semibold text-primary-foreground cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Invite</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-info-soft text-info border border-info/25 shrink-0">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
                {group.name}
              </h1>
              <p className="text-xs text-foreground-muted">
                {members.length} members · Created {format(new Date(group.createdAt as any), "MMMM yyyy")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {members.map((m) => (
              <span
                key={m.id}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-[11px] font-mono text-foreground"
              >
                <span>{m.name}</span>
                {m.isGhost && (
                  <span className="text-[9px] uppercase px-1 rounded bg-surface-subtle text-foreground-muted">
                    guest
                  </span>
                )}
                {m.id === user?.uid && (
                  <span className="text-[9px] uppercase px-1 rounded bg-accent-soft text-accent font-semibold">
                    you
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard
          title="Total Group Spend"
          value={formatCurrency(totalGroupSpend, currency)}
          icon={Receipt}
          subtitle={`${transactions.length} shared expenses`}
          type="expense"
        />
        <StatsCard
          title="Your Group Balance"
          value={`${currentUserBalance >= 0 ? "+" : "−"}${formatCurrency(Math.abs(currentUserBalance), currency)}`}
          icon={currentUserBalance >= 0 ? ArrowUpRight : ArrowDownRight}
          subtitle={
            currentUserBalance > 0
              ? "Owed to you"
              : currentUserBalance < 0
              ? "You owe the group"
              : "You are settled up"
          }
          type={currentUserBalance > 0 ? "income" : currentUserBalance < 0 ? "expense" : "neutral"}
        />
        <StatsCard
          title="Pending Settlements"
          value={`${simplifiedDebts.length}`}
          icon={HandCoins}
          subtitle="Payments needed to settle"
          type="neutral"
        />
      </div>

      {/* 3D Sub-Tab Selector Cards */}
      <div className="flex flex-col sm:flex-row sm:items-stretch justify-between gap-3">
        <div
          role="tablist"
          aria-label="Group Sections"
          className="grid grid-cols-3 gap-2.5 sm:gap-3 flex-1"
        >
          {groupTabCards.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`group text-left rounded-2xl border p-3 sm:p-4 cursor-pointer ${
                  isActive
                    ? "bg-surface border-accent/70 tab-card-3d-active"
                    : "bg-surface/90 border-border hover:bg-surface tab-card-3d"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-xl border border-border/60 shrink-0 ${tab.iconBg}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isActive ? "bg-accent" : "bg-border opacity-40"
                    }`}
                  />
                </div>
                <div className="mt-2">
                  <div className="text-xs sm:text-sm font-semibold text-foreground leading-tight truncate">
                    {tab.label}
                  </div>
                  <div className="text-[10px] sm:text-[11px] text-foreground-muted mt-0.5 truncate">
                    {tab.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {activeTab === "ledger" && (
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setAddExpenseModalOpen(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary/90 px-4 h-11 text-xs font-semibold text-primary-foreground tab-card-3d cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Expense</span>
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: EXPENSES */}
      {activeTab === "ledger" && (
        <div className="rounded-2xl border border-border bg-surface card-shadow overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between">
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-foreground">
                Group Expenses &amp; Settlements
              </h2>
              <p className="text-xs text-foreground-muted">
                All shared activity for {group.name}
              </p>
            </div>
          </div>

          {transactions.length === 0 && settlements.length === 0 ? (
            <div className="p-4 sm:p-6">
              <EmptyState
                title="No Group Expenses Yet"
                description="Add your first shared expense manually or use AI Quick Add to split with everyone."
                actionText="Add First Expense"
                actionHref=""
                onActionClick={() => setAddExpenseModalOpen(true)}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border text-foreground-muted text-[10px] uppercase bg-surface-subtle/60">
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold">Description</th>
                    <th className="py-3 px-4 font-semibold">Paid By</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {transactions.map((tx) => {
                    const payer = members.find((m) => m.id === tx.paidBy)?.name || "Unknown";
                    const txDate =
                      typeof tx.date === "string"
                        ? new Date(tx.date)
                        : (tx.date as any)?.toDate?.() || new Date();

                    return (
                      <tr key={tx.id} className="desktop-row-hover">
                        <td className="py-3 px-4 text-foreground-muted whitespace-nowrap">
                          {format(txDate, "MMM dd, yyyy")}
                        </td>
                        <td className="py-3 px-4 font-sans font-medium text-foreground">
                          {tx.description}
                          <div className="flex flex-wrap gap-1 mt-1">
                            {tx.splits.map((s, sIdx) => {
                              const sName = members.find((m) => m.id === s.memberRef)?.name || "Member";
                              return (
                                <span
                                  key={sIdx}
                                  className="text-[10px] font-mono px-1.5 py-0.5 border border-border rounded bg-surface-subtle text-foreground-muted"
                                >
                                  {sName}: {formatCurrency(s.amount, currency)}
                                </span>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-foreground font-semibold">{payer}</td>
                        <td className="py-3 px-4">
                          <span className="text-[10px] px-2 py-0.5 rounded-md border border-border bg-surface-subtle text-foreground-muted">
                            {tx.category || "General"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-foreground whitespace-nowrap tabular-nums">
                          {formatCurrency(tx.totalAmount, currency)}
                        </td>
                      </tr>
                    );
                  })}

                  {settlements.map((st) => {
                    const fromName = members.find((m) => m.id === st.fromMemberRef)?.name || "Sender";
                    const toName = members.find((m) => m.id === st.toMemberRef)?.name || "Receiver";
                    const stDate =
                      typeof st.date === "string"
                        ? new Date(st.date)
                        : (st.date as any)?.toDate?.() || new Date();

                    return (
                      <tr key={st.id} className="bg-positive-soft/30 hover:bg-positive-soft/50 transition-colors">
                        <td className="py-3 px-4 text-foreground-muted whitespace-nowrap">
                          {format(stDate, "MMM dd, yyyy")}
                        </td>
                        <td className="py-3 px-4 font-semibold text-foreground font-sans" colSpan={2}>
                          Settlement: {fromName} paid {toName}
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-[10px] px-2 py-0.5 rounded-full border border-positive/25 bg-positive-soft text-positive uppercase">
                            Settled
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-positive whitespace-nowrap tabular-nums">
                          ✓ {formatCurrency(st.amount, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: AI QUICK ADD */}
      {activeTab === "ai" && (
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 card-shadow space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border pb-3">
              <div className="h-9 w-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-foreground">
                  AI Quick Add for {group.name}
                </h3>
                <p className="text-xs text-foreground-muted">
                  Describe any shared expense in plain words — AI detects who paid and calculates splits automatically.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                "I paid 3500 for hotel stay",
                "Sam paid 600 for taxi, split equally",
                "Dinner was 2400 paid by me",
              ].map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleAiGroupSend(chip)}
                  className="rounded-xl border border-border bg-surface-subtle/60 hover:bg-surface-subtle hover:border-border-strong text-xs text-foreground px-3 py-1.5 transition-all cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={aiMessage}
                onChange={(e) => setAiMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAiGroupSend()}
                placeholder="e.g. Maya paid 1200 for groceries..."
                disabled={isAiLoading}
                className="flex-1 h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-sm text-foreground focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleAiGroupSend()}
                disabled={!aiMessage.trim() || isAiLoading}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-40 cursor-pointer"
                aria-label="Send group expense"
              >
                {isAiLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>

            {pendingAiTransaction && (
              <div className="rounded-xl border border-accent/40 bg-accent-soft/30 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="text-xs font-mono font-semibold uppercase text-accent">
                    Confirm Group Expense
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingAiTransaction(null)}
                    className="text-foreground-muted hover:text-foreground cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                  <div>
                    <span className="text-foreground-muted text-[10px] uppercase">Description</span>
                    <p className="font-sans font-semibold text-foreground">{pendingAiTransaction.description}</p>
                  </div>
                  <div>
                    <span className="text-foreground-muted text-[10px] uppercase">Amount</span>
                    <p className="font-bold text-positive">
                      {formatCurrency(pendingAiTransaction.totalAmount, currency)}
                    </p>
                  </div>
                  <div>
                    <span className="text-foreground-muted text-[10px] uppercase">Paid By</span>
                    <p className="font-sans font-semibold text-foreground">
                      {members.find((m) => m.id === pendingAiTransaction.paidBy)?.name || "Member"}
                    </p>
                  </div>
                  <div>
                    <span className="text-foreground-muted text-[10px] uppercase">Category</span>
                    <p className="font-sans font-semibold text-foreground">{pendingAiTransaction.category}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-border">
                  <span className="text-foreground-muted text-[10px] uppercase font-mono block mb-1.5">
                    Split breakdown ({pendingAiTransaction.splits?.length || 0} members)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(pendingAiTransaction.splits || []).map((s: any, idx: number) => {
                      const mName = members.find((m) => m.id === s.memberRef)?.name || "Member";
                      return (
                        <span
                          key={idx}
                          className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-surface border border-border text-foreground"
                        >
                          {mName}: {formatCurrency(s.amount, currency)}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPendingAiTransaction(null)}
                    className="px-3.5 h-9 text-xs font-medium rounded-xl border border-border bg-surface text-foreground-muted hover:text-foreground cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmAiTransaction}
                    className="px-4 h-9 text-xs font-semibold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
                  >
                    Save Expense
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: WHO OWES WHOM */}
      {activeTab === "balances" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-border bg-surface p-5 card-shadow space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-foreground">
                  Member Balances
                </h2>
                <p className="text-xs text-foreground-muted">
                  Total paid compared to each person&apos;s share
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border text-foreground-muted text-[10px] uppercase bg-surface-subtle/60">
                    <th className="py-2.5 px-4 font-semibold">Member</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Paid</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Share</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {balances.map((b) => (
                    <tr key={b.memberRef} className="desktop-row-hover">
                      <td className="py-3 px-4 font-sans font-semibold text-foreground flex items-center gap-1.5">
                        <span>{b.name}</span>
                        {b.isGhost && (
                          <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-surface-subtle text-foreground-muted">
                            guest
                          </span>
                        )}
                        {b.memberRef === user?.uid && (
                          <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-accent-soft text-accent font-semibold">
                            you
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right text-foreground-muted tabular-nums">
                        {formatCurrency(b.totalPaid, currency)}
                      </td>
                      <td className="py-3 px-4 text-right text-foreground-muted tabular-nums">
                        {formatCurrency(b.totalShare, currency)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-bold whitespace-nowrap tabular-nums ${
                          b.netBalance > 0
                            ? "text-positive"
                            : b.netBalance < 0
                            ? "text-negative"
                            : "text-foreground-muted"
                        }`}
                      >
                        {b.netBalance > 0 ? "+" : b.netBalance < 0 ? "−" : ""}
                        {formatCurrency(Math.abs(b.netBalance), currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 card-shadow space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border pb-3">
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-2">
                  <HandCoins className="h-4 w-4 text-accent" />
                  <span>Suggested Settlements</span>
                </h2>
                <p className="text-xs text-foreground-muted">
                  Simplest way to settle everyone up with minimal transfers
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSettleModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary/90 px-3.5 h-9 text-xs font-semibold text-primary-foreground shrink-0 cursor-pointer"
              >
                <span>Record Payment</span>
              </button>
            </div>

            {simplifiedDebts.length === 0 ? (
              <div className="py-8 text-center text-xs font-mono text-positive space-y-1">
                <Check className="h-6 w-6 mx-auto mb-1 text-positive" />
                <p className="font-semibold">All group balances are settled!</p>
                <p className="text-foreground-muted text-[11px]">No pending payments between members.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {simplifiedDebts.map((payment, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-surface-subtle/50"
                  >
                    <div className="flex items-center gap-2 font-mono text-xs min-w-0">
                      <span className="font-semibold text-negative truncate">{payment.fromName}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-foreground-subtle shrink-0" />
                      <span className="font-semibold text-positive truncate">{payment.toName}</span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono font-bold text-xs text-foreground tabular-nums">
                        {formatCurrency(payment.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuickSettleClick(payment)}
                        className="px-3 h-8 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-mono text-[11px] font-semibold cursor-pointer"
                      >
                        Settle
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Invite Link Modal */}
      {inviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Share2 className="h-4 w-4 text-accent" />
                <h3 className="text-base font-semibold text-foreground">
                  Invite to {group.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInviteModalOpen(false)}
                className="text-foreground-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-foreground-muted block mb-1">
                  6-Character Invite Code
                </span>
                <div className="p-3 bg-surface-subtle border border-border rounded-xl text-center">
                  <span className="font-mono text-2xl font-bold tracking-widest text-accent uppercase">
                    {group.inviteCode || "TRIP01"}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-foreground-muted block mb-1">
                  Shareable Link
                </span>
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-border bg-surface-subtle/60 hover:border-accent text-xs font-mono text-foreground transition-colors cursor-pointer"
                >
                  <span className="truncate mr-2">
                    {typeof window !== "undefined"
                      ? `${window.location.origin}/dashboard/friends/groups/join/${group.inviteCode}`
                      : ""}
                  </span>
                  <Copy className="h-4 w-4 shrink-0 text-accent" />
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setInviteModalOpen(false)}
                className="px-4 h-10 rounded-xl bg-primary text-xs font-semibold text-primary-foreground cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Guest Member Modal */}
      {addGhostModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-accent" />
                <h3 className="text-base font-semibold text-foreground">
                  Add Member
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddGhostModalOpen(false)}
                className="text-foreground-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddGhost} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono font-semibold uppercase tracking-wider text-foreground-muted">
                  Member Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Charlie"
                  value={ghostName}
                  onChange={(e) => setGhostName(e.target.value)}
                  className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-sm text-foreground focus:border-accent focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setAddGhostModalOpen(false)}
                  className="px-4 h-10 rounded-xl border border-border text-xs font-medium text-foreground-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addGhostMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-primary text-xs font-semibold text-primary-foreground cursor-pointer"
                >
                  {addGhostMutation.isPending && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Add to Group</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {addExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-accent" />
                <h3 className="text-base font-semibold text-foreground">
                  Add Group Expense
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddExpenseModalOpen(false)}
                className="text-foreground-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase font-semibold text-foreground-muted">
                  Description
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Hotel stay, Groceries"
                  value={expenseDesc}
                  onChange={(e) => setExpenseDesc(e.target.value)}
                  className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-sm text-foreground focus:border-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase font-semibold text-foreground-muted">
                    Amount ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 font-mono text-sm text-foreground focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase font-semibold text-foreground-muted">
                    Category
                  </label>
                  <input
                    type="text"
                    placeholder="Food, Travel, etc."
                    value={expenseCategory}
                    onChange={(e) => setExpenseCategory(e.target.value)}
                    className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-sm text-foreground focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase font-semibold text-foreground-muted">
                  Paid By
                </label>
                <select
                  value={expensePaidBy || user?.uid || members[0]?.id}
                  onChange={(e) => setExpensePaidBy(e.target.value)}
                  className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3 text-sm text-foreground focus:border-accent focus:outline-none"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.id === user?.uid ? "(You)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <p className="text-[11px] text-foreground-muted pt-1">
                Split equally among all {members.length} members.
              </p>

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setAddExpenseModalOpen(false)}
                  className="px-4 h-10 rounded-xl border border-border text-xs font-medium text-foreground-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addTransactionMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-primary text-xs font-semibold text-primary-foreground cursor-pointer"
                >
                  {addTransactionMutation.isPending && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Save Expense</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Settlement Modal */}
      {settleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <HandCoins className="h-4 w-4 text-accent" />
                <h3 className="text-base font-semibold text-foreground">
                  Record Payment
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSettleModalOpen(false)}
                className="text-foreground-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRecordSettlement} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase font-semibold text-foreground-muted">
                    Paid By
                  </label>
                  <select
                    value={settleFrom || members[0]?.id}
                    onChange={(e) => setSettleFrom(e.target.value)}
                    className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3 text-sm text-foreground focus:border-accent focus:outline-none"
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono uppercase font-semibold text-foreground-muted">
                    Paid To
                  </label>
                  <select
                    value={settleTo || members[1]?.id || members[0]?.id}
                    onChange={(e) => setSettleTo(e.target.value)}
                    className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3 text-sm text-foreground focus:border-accent focus:outline-none"
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-mono uppercase font-semibold text-foreground-muted">
                  Amount ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(e.target.value)}
                  className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 font-mono text-sm text-foreground focus:border-accent focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setSettleModalOpen(false)}
                  className="px-4 h-10 rounded-xl border border-border text-xs font-medium text-foreground-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSettlementMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-primary text-xs font-semibold text-primary-foreground cursor-pointer"
                >
                  {addSettlementMutation.isPending && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Save Settlement</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
