"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useFriends, useFriendLedger } from "@/hooks/useFriends";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { GroupsListView } from "@/components/groups/GroupsListView";
import { ShareStatementModal } from "@/components/friends/ShareStatementModal";
import { FriendLedgerDetail } from "@/components/friends/FriendLedgerDetail";
import { SettleUpDialog } from "@/components/friends/SettleUpDialog";
import { QuickSplitDialog } from "@/components/friends/QuickSplitDialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Users,
  UserCheck,
  ArrowUpRight,
  ArrowDownRight,
  HandCoins,
  ChevronRight,
  Compass,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { Friend } from "@/types";

export const dynamic = "force-dynamic";

type BalanceFilter = "all" | "owed" | "owe" | "settled";
type FriendsTab = "direct" | "groups";

export default function FriendsDebtPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab: FriendsTab =
    searchParams.get("tab") === "groups" ? "groups" : "direct";

  const baseId = useId();
  const searchInputId = `${baseId}-search`;
  const tabDirectId = `${baseId}-tab-direct`;
  const tabGroupsId = `${baseId}-tab-groups`;
  const panelDirectId = `${baseId}-panel-direct`;
  const panelGroupsId = `${baseId}-panel-groups`;

  const tabDirectRef = useRef<HTMLButtonElement>(null);
  const tabGroupsRef = useRef<HTMLButtonElement>(null);

  const { userProfile, user } = useAuth();
  const { data: friends = [], isLoading } = useFriends();

  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [balanceFilter, setBalanceFilter] = useState<BalanceFilter>("all");
  const [settleFriendId, setSettleFriendId] = useState<string | null>(null);
  const [settleModalOpen, setSettleModalOpen] = useState(false);
  const [shareFriendId, setShareFriendId] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [quickSplitFriendId, setQuickSplitFriendId] = useState<string | null>(
    null
  );
  const [quickSplitOpen, setQuickSplitOpen] = useState(false);

  const currency = userProfile?.currency || "INR";

  const sortedFriends = useMemo(() => {
    return [...friends].sort((a, b) => {
      const aUnsettled = a.balance !== 0 ? 1 : 0;
      const bUnsettled = b.balance !== 0 ? 1 : 0;
      if (aUnsettled !== bUnsettled) return bUnsettled - aUnsettled;
      if (Math.abs(b.balance) !== Math.abs(a.balance)) {
        return Math.abs(b.balance) - Math.abs(a.balance);
      }
      return a.name.localeCompare(b.name);
    });
  }, [friends]);

  // Auto-select top friend on desktop (>=1024px) without opening the mobile sheet
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (
      activeTab === "direct" &&
      sortedFriends.length > 0 &&
      !selectedFriendId &&
      window.matchMedia("(min-width: 1024px)").matches
    ) {
      setSelectedFriendId(sortedFriends[0].id);
    }
  }, [activeTab, sortedFriends, selectedFriendId]);

  const selectedFriend = useMemo(
    () => friends.find((f) => f.id === selectedFriendId) || null,
    [friends, selectedFriendId]
  );

  const settleFriend = useMemo(
    () => friends.find((f) => f.id === settleFriendId) || null,
    [friends, settleFriendId]
  );

  const shareFriend = useMemo(
    () => friends.find((f) => f.id === shareFriendId) || null,
    [friends, shareFriendId]
  );

  const quickSplitFriend = useMemo(
    () => friends.find((f) => f.id === quickSplitFriendId) || null,
    [friends, quickSplitFriendId]
  );

  const totalOwedToYou = useMemo(
    () =>
      friends
        .filter((f) => f.balance > 0)
        .reduce((sum, f) => sum + f.balance, 0),
    [friends]
  );

  const totalYouOwe = useMemo(
    () =>
      friends
        .filter((f) => f.balance < 0)
        .reduce((sum, f) => sum + Math.abs(f.balance), 0),
    [friends]
  );

  const netBalance = totalOwedToYou - totalYouOwe;

  const filteredFriends = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedFriends.filter((f) => {
      if (q && !f.name.toLowerCase().includes(q)) return false;
      if (balanceFilter === "owed") return f.balance > 0;
      if (balanceFilter === "owe") return f.balance < 0;
      if (balanceFilter === "settled") return f.balance === 0;
      return true;
    });
  }, [sortedFriends, searchQuery, balanceFilter]);

  const handleSelectFriend = (friendId: string) => {
    setSelectedFriendId(friendId);
    if (
      typeof window !== "undefined" &&
      !window.matchMedia("(min-width: 1024px)").matches
    ) {
      setMobileSheetOpen(true);
    }
  };

  const handleOpenSettle = (friend: Friend) => {
    setSettleFriendId(friend.id);
    setSettleModalOpen(true);
  };

  const handleOpenShare = (friend: Friend) => {
    setShareFriendId(friend.id);
    setShareModalOpen(true);
  };

  const handleOpenQuickSplit = (friend?: Friend | null) => {
    setQuickSplitFriendId(friend?.id || null);
    setQuickSplitOpen(true);
  };

  const handleTabChange = (tabKey: FriendsTab) => {
    router.replace(`/dashboard/friends?tab=${tabKey}`, { scroll: false });
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    current: FriendsTab
  ) => {
    let next: FriendsTab | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      next = current === "direct" ? "groups" : "direct";
    } else if (e.key === "Home") {
      next = "direct";
    } else if (e.key === "End") {
      next = "groups";
    }

    if (next) {
      e.preventDefault();
      handleTabChange(next);
      if (next === "direct") {
        tabDirectRef.current?.focus();
      } else {
        tabGroupsRef.current?.focus();
      }
    }
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 || balanceFilter !== "all";

  return (
    <div className="flex-1 space-y-4 sm:space-y-5 px-3.5 py-4 sm:p-6 lg:p-8 max-w-6xl mx-auto text-foreground">
      {/* Slim Segmented Section Switcher + Secondary AI Split Shortcut */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Friends Sections"
          className="inline-grid grid-cols-2 rounded-2xl border border-border bg-surface p-1 card-shadow w-full sm:w-auto sm:min-w-[320px]"
        >
          <button
            ref={tabDirectRef}
            id={tabDirectId}
            role="tab"
            aria-selected={activeTab === "direct"}
            aria-controls={panelDirectId}
            tabIndex={activeTab === "direct" ? 0 : -1}
            type="button"
            onClick={() => handleTabChange("direct")}
            onKeyDown={(e) => handleTabKeyDown(e, "direct")}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              activeTab === "direct"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-foreground-muted hover:text-foreground hover:bg-surface-subtle/70"
            }`}
          >
            <Users className="h-4 w-4 shrink-0" />
            <span>1:1 Friends ({friends.length})</span>
          </button>

          <button
            ref={tabGroupsRef}
            id={tabGroupsId}
            role="tab"
            aria-selected={activeTab === "groups"}
            aria-controls={panelGroupsId}
            tabIndex={activeTab === "groups" ? 0 : -1}
            type="button"
            onClick={() => handleTabChange("groups")}
            onKeyDown={(e) => handleTabKeyDown(e, "groups")}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              activeTab === "groups"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-foreground-muted hover:text-foreground hover:bg-surface-subtle/70"
            }`}
          >
            <Compass className="h-4 w-4 shrink-0" />
            <span>Trip Groups</span>
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => handleOpenQuickSplit(null)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-foreground px-4 min-h-[44px] h-11 text-xs font-semibold transition-colors card-shadow cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-accent" />
            <span>Add / Split</span>
          </button>

          <Link
            href={`/chat?prefill=${encodeURIComponent(
              "Split dinner 1200 with "
            )}`}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface hover:bg-surface-subtle text-foreground px-4 min-h-[44px] h-11 text-xs font-semibold transition-colors card-shadow shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span>AI Split</span>
          </Link>
        </div>
      </div>

      {/* Tab Panels */}
      {activeTab === "groups" ? (
        <div
          id={panelGroupsId}
          role="tabpanel"
          aria-labelledby={tabGroupsId}
          tabIndex={0}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl"
        >
          <GroupsListView />
        </div>
      ) : (
        <div
          id={panelDirectId}
          role="tabpanel"
          aria-labelledby={tabDirectId}
          tabIndex={0}
          className="space-y-4 sm:space-y-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl"
        >
          {/* Mobile Compact Net Balance Strip (<640px) to keep Friends list above the fold */}
          <div className="sm:hidden rounded-2xl border border-border bg-surface p-4 card-shadow space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-foreground-muted">
                  Net Friends Balance
                </span>
                <p
                  className={`font-mono text-2xl font-bold tracking-tight tabular-nums mt-0.5 ${
                    netBalance > 0
                      ? "text-positive"
                      : netBalance < 0
                      ? "text-negative"
                      : "text-foreground"
                  }`}
                >
                  {netBalance >= 0 ? "+" : "−"}
                  {formatCurrency(Math.abs(netBalance), currency)}
                </p>
              </div>
              <span
                className={`text-xs font-mono font-semibold px-2.5 py-1 rounded-full border ${
                  netBalance > 0
                    ? "border-positive/25 bg-positive-soft text-positive"
                    : netBalance < 0
                    ? "border-negative/25 bg-negative-soft text-negative"
                    : "border-border bg-surface-subtle text-foreground-muted"
                }`}
              >
                {netBalance > 0
                  ? "Owed to you"
                  : netBalance < 0
                  ? "You owe"
                  : "All settled"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-border pt-2.5 text-xs font-mono">
              <div className="flex items-center justify-between rounded-xl bg-surface-subtle/60 px-2.5 py-1.5">
                <span className="text-foreground-muted">Owed</span>
                <strong className="text-positive tabular-nums">
                  +{formatCurrency(totalOwedToYou, currency)}
                </strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-surface-subtle/60 px-2.5 py-1.5">
                <span className="text-foreground-muted">You owe</span>
                <strong className="text-negative tabular-nums">
                  −{formatCurrency(totalYouOwe, currency)}
                </strong>
              </div>
            </div>
          </div>

          {/* Desktop & Tablet 3-Column KPI Grid (>=640px) */}
          <div className="hidden sm:grid sm:grid-cols-3 gap-4">
            <StatsCard
              title="Money Owed to You"
              value={`+${formatCurrency(totalOwedToYou, currency)}`}
              subtitle={`${
                friends.filter((f) => f.balance > 0).length
              } pending`}
              icon={ArrowUpRight}
              type="income"
            />
            <StatsCard
              title="What You Owe"
              value={`−${formatCurrency(totalYouOwe, currency)}`}
              subtitle={`${
                friends.filter((f) => f.balance < 0).length
              } pending`}
              icon={ArrowDownRight}
              type="expense"
            />
            <StatsCard
              title="Friends Balance"
              value={`${netBalance >= 0 ? "+" : "−"}${formatCurrency(
                Math.abs(netBalance),
                currency
              )}`}
              subtitle={
                netBalance > 0
                  ? "Net owed to you"
                  : netBalance < 0
                  ? "Net you owe"
                  : "All settled up"
              }
              icon={HandCoins}
              type={
                netBalance > 0
                  ? "income"
                  : netBalance < 0
                  ? "expense"
                  : "neutral"
              }
            />
          </div>

          {/* Master-Detail Container */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Pane (5 cols on lg): Searchable Friends List */}
            <div className="lg:col-span-5 rounded-2xl border border-border bg-surface p-4 sm:p-5 card-shadow space-y-3.5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-accent" />
                  <h2 className="text-sm font-semibold text-foreground">
                    Your Friends
                  </h2>
                </div>
                <span className="font-mono text-xs text-foreground-muted border border-border px-2.5 py-0.5 rounded-full bg-surface-subtle">
                  {filteredFriends.length} shown
                </span>
              </div>

              {/* Search & Filter Controls */}
              <div className="space-y-2.5">
                <div className="relative">
                  <label htmlFor={searchInputId} className="sr-only">
                    Search friends by name
                  </label>
                  <Search className="h-4 w-4 text-foreground-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id={searchInputId}
                    type="text"
                    autoComplete="off"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search friends..."
                    className="w-full h-10 rounded-xl border border-border bg-surface-subtle/60 pl-9 pr-9 text-base sm:text-xs text-foreground placeholder:text-foreground-muted focus:border-accent focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg text-foreground-muted hover:text-foreground hover:bg-surface-subtle cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div
                  className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
                  role="group"
                  aria-label="Filter friends by balance"
                >
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "owed", label: "Owed to you" },
                      { id: "owe", label: "You owe" },
                      { id: "settled", label: "Settled" },
                    ] as { id: BalanceFilter; label: string }[]
                  ).map((chip) => {
                    const active = balanceFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setBalanceFilter(chip.id)}
                        className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-mono border whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? "border-accent/40 bg-accent-soft text-accent font-semibold"
                            : "border-border bg-surface-subtle/50 text-foreground-muted hover:text-foreground"
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {isLoading ? (
                <div
                  className="space-y-2"
                  role="status"
                  aria-label="Loading friends"
                >
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-16 bg-surface-subtle border border-border rounded-xl animate-pulse motion-reduce:animate-none"
                    />
                  ))}
                </div>
              ) : friends.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border-strong p-6 text-center bg-surface-subtle/30 space-y-3">
                  <p className="text-sm font-semibold text-foreground">
                    No friends yet
                  </p>
                  <p className="text-xs text-foreground-muted max-w-xs mx-auto">
                    Add a friend or log your first 1:1 split/IOU here, or type it in AI Chat.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleOpenQuickSplit(null)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground px-4 min-h-[40px] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Friend / Split</span>
                    </button>
                    <Link
                      href={`/chat?prefill=${encodeURIComponent(
                        "Dinner 600 split with "
                      )}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle px-4 min-h-[40px] text-xs font-semibold text-foreground transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-accent" />
                      <span>AI Chat</span>
                    </Link>
                  </div>
                </div>
              ) : filteredFriends.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border-strong p-6 text-center bg-surface-subtle/30 space-y-3">
                  <p className="text-sm font-semibold text-foreground">
                    No matching friends
                  </p>
                  <p className="text-xs text-foreground-muted">
                    Try clearing your search or switching back to All.
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setBalanceFilter("all");
                      }}
                      className="inline-flex items-center justify-center rounded-xl border border-border bg-surface hover:bg-surface-subtle px-4 min-h-[40px] text-xs font-semibold text-foreground transition-colors cursor-pointer"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                  {filteredFriends.map((friend) => {
                    const owesYou = friend.balance > 0;
                    const isSettled = friend.balance === 0;
                    const isSelected = selectedFriend?.id === friend.id;

                    return (
                      <div
                        key={friend.id}
                        className={`flex items-center gap-1.5 rounded-xl border transition-colors ${
                          isSelected
                            ? "bg-surface-subtle border-accent/60 shadow-xs"
                            : "bg-surface-subtle/40 hover:bg-surface-subtle border-border"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectFriend(friend.id)}
                          aria-pressed={isSelected}
                          className="flex-1 min-w-0 min-h-[56px] flex items-center justify-between gap-2.5 p-3 text-left rounded-xl cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-9 w-9 rounded-xl border border-border bg-surface flex items-center justify-center font-mono text-xs font-bold text-foreground shrink-0">
                              {friend.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-sm text-foreground truncate">
                                {friend.name}
                              </div>
                              <div className="text-xs font-mono">
                                {isSettled ? (
                                  <span className="text-foreground-muted">
                                    Settled up
                                  </span>
                                ) : owesYou ? (
                                  <span className="text-positive font-semibold">
                                    Owes you +
                                    {formatCurrency(friend.balance, currency)}
                                  </span>
                                ) : (
                                  <span className="text-negative font-semibold">
                                    You owe −
                                    {formatCurrency(
                                      Math.abs(friend.balance),
                                      currency
                                    )}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <ChevronRight
                            className={`h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none ${
                              isSelected
                                ? "text-accent translate-x-0.5"
                                : "text-foreground-muted"
                            }`}
                          />
                        </button>

                        {!isSettled && (
                          <button
                            type="button"
                            onClick={() => handleOpenSettle(friend)}
                            aria-label={`Settle balance with ${friend.name}`}
                            className="mr-2 min-h-[36px] h-9 px-3 rounded-lg border border-border bg-surface hover:bg-surface-hover text-xs font-mono font-semibold text-foreground flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                          >
                            <UserCheck className="h-3.5 w-3.5 text-accent" />
                            <span>Settle</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Pane (7 cols on lg): Selected Friend Detail */}
            <div className="hidden lg:flex lg:col-span-7 rounded-2xl border border-border bg-surface p-6 card-shadow min-h-[460px] flex-col">
              {selectedFriend ? (
                <FriendLedgerDetail
                  friend={selectedFriend}
                  currency={currency}
                  onSettle={() => handleOpenSettle(selectedFriend)}
                  onShare={() => handleOpenShare(selectedFriend)}
                  onQuickLog={() => handleOpenQuickSplit(selectedFriend)}
                  onFriendDeleted={() => setSelectedFriendId(null)}
                />
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3">
                  <div className="h-14 w-14 rounded-2xl border border-border bg-surface-subtle flex items-center justify-center text-foreground-muted">
                    <Users className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-medium text-foreground">
                      Select a Friend
                    </h3>
                    <p className="text-xs text-foreground-muted max-w-xs mx-auto pt-1">
                      Pick a friend from the list to view shared expenses,
                      record settlements, or share a summary link.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile / Tablet Detail Bottom Sheet (<lg) */}
      <Sheet
        open={mobileSheetOpen && Boolean(selectedFriend)}
        onOpenChange={setMobileSheetOpen}
      >
        <SheetContent
          side="bottom"
          className="lg:hidden bg-surface border-border rounded-t-3xl p-5 max-h-[88dvh] flex flex-col"
        >
          <SheetTitle className="sr-only">
            {selectedFriend?.name || "Friend"} shared expenses
          </SheetTitle>
          <SheetDescription className="sr-only">
            View shared ledger entries, settle balances, or share a statement.
          </SheetDescription>
          {selectedFriend && (
            <FriendLedgerDetail
              friend={selectedFriend}
              currency={currency}
              inSheet
              onSettle={() => handleOpenSettle(selectedFriend)}
              onShare={() => handleOpenShare(selectedFriend)}
              onQuickLog={() => handleOpenQuickSplit(selectedFriend)}
              onFriendDeleted={() => {
                setMobileSheetOpen(false);
                setSelectedFriendId(null);
              }}
            />
          )}
        </SheetContent>
      </Sheet>

      {/* Accessible Settle Up Dialog */}
      <SettleUpDialog
        friend={settleFriend}
        currency={currency}
        open={settleModalOpen}
        onOpenChange={(open) => {
          setSettleModalOpen(open);
          if (!open) setSettleFriendId(null);
        }}
      />

      {/* Share Statement Dialog */}
      {shareFriend && (
        <ShareStatementWrapper
          friend={shareFriend}
          currency={currency}
          userName={
            userProfile?.displayName || user?.displayName || "Account Holder"
          }
          upiId={userProfile?.upiId || undefined}
          open={shareModalOpen}
          onClose={() => {
            setShareModalOpen(false);
            setShareFriendId(null);
          }}
        />
      )}

      {/* Quick Split / Direct IOU Dialog */}
      <QuickSplitDialog
        open={quickSplitOpen}
        onOpenChange={(open) => {
          setQuickSplitOpen(open);
          if (!open) setQuickSplitFriendId(null);
        }}
        currency={currency}
        defaultFriend={quickSplitFriend}
      />
    </div>
  );
}

function ShareStatementWrapper({
  friend,
  currency,
  userName,
  upiId,
  open,
  onClose,
}: {
  friend: Friend;
  currency: string;
  userName: string;
  upiId?: string;
  open: boolean;
  onClose: () => void;
}) {
  const { data: ledgerEntries = [], isLoading } = useFriendLedger(friend.id);

  return (
    <ShareStatementModal
      friend={friend}
      ledgerEntries={ledgerEntries}
      isLoading={isLoading}
      currency={currency}
      userName={userName}
      upiId={upiId}
      open={open}
      onClose={onClose}
    />
  );
}
