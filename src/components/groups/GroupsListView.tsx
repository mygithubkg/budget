"use client";

import React, { useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useGroups, useCreateGroup, useJoinGroup } from "@/hooks/useGroups";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { formatCurrency } from "@/lib/currency";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Users,
  Plus,
  Compass,
  ArrowRight,
  Loader2,
  KeyRound,
  Search,
  X,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export function GroupsListView() {
  const router = useRouter();
  const groupNameId = useId();
  const ghostMembersId = useId();
  const inviteCodeId = useId();
  const searchId = useId();

  const { userProfile } = useAuth();
  const currency = userProfile?.currency || "INR";

  const { data, isLoading } = useGroups();
  const createGroupMutation = useCreateGroup();
  const joinGroupMutation = useJoinGroup();

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [groupName, setGroupName] = useState("");
  const [ghostMembersInput, setGhostMembersInput] = useState("");
  const [inviteCodeInput, setInviteCodeInput] = useState("");

  const groups = useMemo(() => data?.groups || [], [data?.groups]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => g.name.toLowerCase().includes(q));
  }, [groups, searchQuery]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      toast.error("Please provide a group name");
      return;
    }

    const ghostNames = ghostMembersInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const created = await createGroupMutation.mutateAsync({
        name: groupName.trim(),
        ghostNames,
      });
      toast.success(`Group "${created.name}" created`);
      setCreateModalOpen(false);
      setGroupName("");
      setGhostMembersInput("");
      router.push(`/dashboard/friends/groups/${created.id}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to create group";
      toast.error(msg);
    }
  };

  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCodeInput.trim()) {
      toast.error("Please enter a 6-character invite code");
      return;
    }

    try {
      const res = await joinGroupMutation.mutateAsync({
        code: inviteCodeInput.trim(),
      });
      toast.success(`Joined group "${res.groupName}"`);
      setJoinModalOpen(false);
      setInviteCodeInput("");
      router.push(`/dashboard/friends/groups/${res.groupId}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Invalid invite code";
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Group Expenses
          </h2>
          <p className="text-xs sm:text-sm text-foreground-muted">
            Shared trip and household expenses with automatic settlement math
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setJoinModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle px-3.5 min-h-[44px] h-11 text-xs font-medium text-foreground transition-colors cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5 text-accent" />
            <span>Join with Code</span>
          </button>

          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary/90 px-4 min-h-[44px] h-11 text-xs font-semibold text-primary-foreground transition-colors tab-card-3d cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Group</span>
          </button>
        </div>
      </div>

      {/* Group Search when > 3 groups */}
      {groups.length > 3 && (
        <div className="relative max-w-sm">
          <label htmlFor={searchId} className="sr-only">
            Search trip groups
          </label>
          <Search className="h-4 w-4 text-foreground-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id={searchId}
            type="text"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search groups..."
            className="w-full h-10 rounded-xl border border-border bg-surface pl-9 pr-9 text-base sm:text-xs text-foreground placeholder:text-foreground-muted focus:border-accent focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear group search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-lg text-foreground-muted hover:text-foreground hover:bg-surface-subtle cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {isLoading ? (
        <div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          role="status"
          aria-label="Loading trip groups"
        >
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 rounded-2xl border border-border bg-surface-subtle/60 animate-pulse motion-reduce:animate-none"
            />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          title="No Groups Yet"
          description="Create a shared group for a trip, apartment, or event to split expenses and see who owes whom."
          actionText="Create Your First Group"
          actionHref=""
          onActionClick={() => setCreateModalOpen(true)}
        />
      ) : filteredGroups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-strong p-8 text-center bg-surface/60 space-y-2.5">
          <p className="text-sm font-semibold text-foreground">
            No groups matching &ldquo;{searchQuery}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="inline-flex items-center justify-center rounded-xl border border-border bg-surface hover:bg-surface-subtle px-4 min-h-[40px] text-xs font-semibold text-foreground cursor-pointer"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGroups.map((group) => {
            const memberCount =
              (group.memberUids?.length || 0) +
              (group.ghostMembers?.length || 0);

            const createdDate =
              typeof group.createdAt === "string"
                ? new Date(group.createdAt)
                : (group.createdAt as { toDate?: () => Date })?.toDate?.() ||
                  new Date();

            const myNet = group.myNetBalance ?? 0;
            const totalSpend = group.totalSpend ?? 0;
            const isSettled = Math.abs(myNet) <= 0.01;

            return (
              <Link
                key={group.id}
                href={`/dashboard/friends/groups/${group.id}`}
                className="group relative flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 tab-card-3d"
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-border gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-info-soft text-info border border-info/25 shrink-0">
                        <Compass className="h-4 w-4" />
                      </div>
                      <span className="font-semibold text-sm text-foreground group-hover:text-accent transition-colors truncate">
                        {group.name}
                      </span>
                    </div>
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded-full border border-border bg-surface-subtle text-foreground-muted shrink-0">
                      {memberCount} {memberCount === 1 ? "member" : "members"}
                    </span>
                  </div>

                  {/* Balance & Spend Preview */}
                  <div className="py-3.5 space-y-2.5">
                    <div className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/50 px-3 py-2 text-xs">
                      <span className="font-mono text-foreground-muted">
                        Your stance
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          isSettled
                            ? "text-foreground-muted"
                            : myNet > 0
                            ? "text-positive"
                            : "text-negative"
                        }`}
                      >
                        {isSettled
                          ? "Settled"
                          : myNet > 0
                          ? `Owed +${formatCurrency(myNet, currency)}`
                          : `Owe −${formatCurrency(Math.abs(myNet), currency)}`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-foreground-muted px-0.5">
                      <span className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-foreground-muted shrink-0" />
                        <span>
                          {group.ghostMembers?.length > 0
                            ? `${group.memberUids.length} app, ${group.ghostMembers.length} guests`
                            : `${group.memberUids.length} members`}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums">
                        Total {formatCurrency(totalSpend, currency)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-border text-xs font-mono text-foreground-muted">
                  <span>Created {format(createdDate, "MMM d, yyyy")}</span>
                  <span className="flex items-center gap-1 font-semibold text-accent group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0 transition-transform">
                    <span>Open Group</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Create Group Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-md bg-surface border-border rounded-2xl p-6">
          <DialogHeader className="border-b border-border pb-3 text-left">
            <div className="flex items-center gap-2 pr-6">
              <Compass className="h-5 w-5 text-accent shrink-0" />
              <div>
                <DialogTitle className="text-base font-semibold text-foreground">
                  Create Group
                </DialogTitle>
                <DialogDescription className="text-xs text-foreground-muted mt-0.5">
                  Start a shared ledger for a trip, flat, or event.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleCreateGroup} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor={groupNameId}
                className="block text-xs font-mono font-semibold uppercase tracking-wider text-foreground-muted"
              >
                Group or Trip Name
              </label>
              <input
                id={groupNameId}
                type="text"
                autoComplete="off"
                required
                placeholder="e.g. Goa Trip 2026, Apartment 4B"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-base sm:text-sm text-foreground placeholder:text-foreground-muted focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor={ghostMembersId}
                className="block text-xs font-mono font-semibold uppercase tracking-wider text-foreground-muted"
              >
                Guest Members (Optional)
              </label>
              <p className="text-xs text-foreground-muted">
                Comma-separated names for friends without a FinChat account:
              </p>
              <input
                id={ghostMembersId}
                type="text"
                autoComplete="off"
                placeholder="e.g. Alex, Maya, Dave"
                value={ghostMembersInput}
                onChange={(e) => setGhostMembersInput(e.target.value)}
                className="w-full h-11 rounded-xl border border-border bg-surface-subtle/60 px-3.5 text-base sm:text-sm text-foreground placeholder:text-foreground-muted focus:border-accent focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-4 min-h-[44px] h-11 rounded-xl border border-border text-xs font-medium text-foreground-muted hover:text-foreground transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createGroupMutation.isPending}
                className="inline-flex items-center gap-1.5 px-4 min-h-[44px] h-11 rounded-xl bg-primary hover:bg-primary/90 text-xs font-semibold text-primary-foreground disabled:opacity-50 transition-colors cursor-pointer"
              >
                {createGroupMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
                )}
                <span>Create Group</span>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Join Group Modal */}
      <Dialog open={joinModalOpen} onOpenChange={setJoinModalOpen}>
        <DialogContent className="max-w-md bg-surface border-border rounded-2xl p-6">
          <DialogHeader className="border-b border-border pb-3 text-left">
            <div className="flex items-center gap-2 pr-6">
              <KeyRound className="h-5 w-5 text-accent shrink-0" />
              <div>
                <DialogTitle className="text-base font-semibold text-foreground">
                  Join Group
                </DialogTitle>
                <DialogDescription className="text-xs text-foreground-muted mt-0.5">
                  Enter the 6-character code shared by a group member.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleJoinGroup} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor={inviteCodeId}
                className="block text-xs font-mono font-semibold uppercase tracking-wider text-foreground-muted"
              >
                6-Character Invite Code
              </label>
              <input
                id={inviteCodeId}
                type="text"
                autoComplete="off"
                required
                maxLength={6}
                placeholder="e.g. TRP8X2"
                value={inviteCodeInput}
                onChange={(e) =>
                  setInviteCodeInput(e.target.value.toUpperCase())
                }
                className="w-full h-12 text-center font-mono font-bold tracking-widest text-lg uppercase rounded-xl border border-border bg-surface-subtle/60 px-3 text-foreground placeholder:text-foreground-muted focus:border-accent focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setJoinModalOpen(false)}
                className="px-4 min-h-[44px] h-11 rounded-xl border border-border text-xs font-medium text-foreground-muted hover:text-foreground transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={joinGroupMutation.isPending}
                className="inline-flex items-center gap-1.5 px-4 min-h-[44px] h-11 rounded-xl bg-primary hover:bg-primary/90 text-xs font-semibold text-primary-foreground disabled:opacity-50 transition-colors cursor-pointer"
              >
                {joinGroupMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
                )}
                <span>Join Group</span>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
