"use client";

import React, { useId, useState } from "react";
import { Plus, Trash2, Users } from "lucide-react";
import { ParsedSplit, SplitDirection } from "@/types";

interface SplitEditorProps {
  splits: ParsedSplit[];
  onChange: (splits: ParsedSplit[]) => void;
  totalAmount: number;
  friends?: Array<{ id: string; name: string }>;
}

export function SplitEditor({
  splits,
  onChange,
  totalAmount,
  friends = [],
}: SplitEditorProps) {
  const uid = useId();
  const [friendName, setFriendName] = useState("");
  const [amount, setAmount] = useState("");
  const [direction, setDirection] = useState<SplitDirection>("they_owe_me");

  const handleAdd = () => {
    const trimmed = friendName.trim();
    const val = parseFloat(amount);
    if (!trimmed || isNaN(val) || val <= 0) return;

    onChange([
      ...splits,
      { friendName: trimmed, amount: val, direction },
    ]);
    setFriendName("");
    setAmount("");
    setDirection("they_owe_me");
  };

  const handleRemove = (index: number) => {
    onChange(splits.filter((_, i) => i !== index));
  };

  const handleUpdateAmount = (index: number, newAmt: number) => {
    const safeAmt = isNaN(newAmt) ? 0 : Math.max(0, newAmt);
    const updated = [...splits];
    updated[index] = { ...updated[index], amount: safeAmt };
    onChange(updated);
  };

  const handleToggleDirection = (index: number) => {
    const updated = [...splits];
    const current = updated[index].direction || "they_owe_me";
    updated[index] = {
      ...updated[index],
      direction: current === "they_owe_me" ? "i_owe_them" : "they_owe_me",
    };
    onChange(updated);
  };

  const handleSplitEqually = () => {
    if (splits.length === 0 || totalAmount <= 0) return;
    const peopleCount = splits.length + 1;
    const perPerson = Number((totalAmount / peopleCount).toFixed(2));
    onChange(splits.map((s) => ({ ...s, amount: perPerson })));
  };

  const canAdd = friendName.trim().length > 0 && parseFloat(amount) > 0;

  return (
    <div className="rounded-xl border border-border bg-surface p-3 space-y-2.5 text-foreground">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-foreground">
          <Users className="h-3.5 w-3.5 text-accent" />
          <span>Friend Splits</span>
          <span className="text-foreground-muted font-normal">
            ({splits.length})
          </span>
        </div>

        {splits.length > 0 && totalAmount > 0 && (
          <button
            type="button"
            onClick={handleSplitEqually}
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-border bg-surface-subtle hover:bg-surface-hover text-xs font-mono font-medium text-accent transition-colors cursor-pointer"
          >
            Split equally
          </button>
        )}
      </div>

      {/* List of current splits */}
      {splits.length > 0 && (
        <div className="space-y-2">
          {splits.map((s, idx) => {
            const isIOweThem = s.direction === "i_owe_them";
            const amtId = `${uid}-split-amt-${idx}`;
            return (
              <div
                key={`${s.friendName}-${idx}`}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-xl bg-surface-subtle/60 px-2.5 py-2 text-xs border border-border"
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="font-semibold text-foreground truncate">
                    {s.friendName}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleDirection(idx)}
                    aria-label={`Toggle direction for ${s.friendName}, currently ${
                      isIOweThem ? "You owe" : "Owes you"
                    }`}
                    className={`min-h-[32px] px-2 py-1 rounded-lg border font-mono text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                      isIOweThem
                        ? "border-negative/30 bg-negative-soft text-negative"
                        : "border-positive/30 bg-positive-soft text-positive"
                    }`}
                  >
                    {isIOweThem ? "You owe" : "Owes you"}
                  </button>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <label htmlFor={amtId} className="sr-only">
                    Split amount for {s.friendName}
                  </label>
                  <input
                    id={amtId}
                    type="number"
                    step="any"
                    min="0"
                    value={s.amount}
                    onChange={(e) =>
                      handleUpdateAmount(idx, parseFloat(e.target.value))
                    }
                    className="h-10 sm:h-9 w-24 text-sm sm:text-xs text-right font-mono font-bold rounded-lg border border-border bg-surface px-2.5 text-foreground focus:outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    className="h-10 w-10 sm:h-9 sm:w-9 flex items-center justify-center rounded-lg text-foreground-muted hover:text-negative hover:bg-negative-soft transition-colors cursor-pointer"
                    title={`Remove split with ${s.friendName}`}
                    aria-label={`Remove split with ${s.friendName}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add new split input row */}
      <div className="pt-1 space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_92px_auto_auto] gap-2 items-end">
          <div className="space-y-1">
            <label
              htmlFor={`${uid}-friend-name`}
              className="block text-xs font-medium text-foreground-muted"
            >
              Friend
            </label>
            <input
              id={`${uid}-friend-name`}
              list={`${uid}-friends-list`}
              type="text"
              autoComplete="off"
              placeholder="Name"
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              className="h-10 w-full text-sm sm:text-xs font-sans rounded-xl border border-border bg-surface-subtle/40 px-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:border-accent"
            />
            {friends.length > 0 && (
              <datalist id={`${uid}-friends-list`}>
                {friends.map((f) => (
                  <option key={f.id} value={f.name} />
                ))}
              </datalist>
            )}
          </div>

          <div className="space-y-1">
            <label
              htmlFor={`${uid}-friend-amount`}
              className="block text-xs font-medium text-foreground-muted"
            >
              Amount
            </label>
            <input
              id={`${uid}-friend-amount`}
              type="number"
              step="any"
              min="0"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              className="h-10 w-full text-sm sm:text-xs font-mono rounded-xl border border-border bg-surface-subtle/40 px-3 text-right text-foreground placeholder:text-foreground-muted focus:outline-none focus:border-accent"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor={`${uid}-split-direction`}
              className="block text-xs font-medium text-foreground-muted"
            >
              Direction
            </label>
            <select
              id={`${uid}-split-direction`}
              value={direction}
              onChange={(e) => setDirection(e.target.value as SplitDirection)}
              className="h-10 w-full text-xs font-mono font-semibold rounded-xl border border-border bg-surface-subtle/40 px-2.5 text-foreground focus:outline-none focus:border-accent"
            >
              <option value="they_owe_me">Owes you</option>
              <option value="i_owe_them">You owe</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={!canAdd}
            aria-label="Add friend split"
            title="Add friend split"
            className="h-10 px-3.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span className="sm:hidden">Add split</span>
          </button>
        </div>
      </div>
    </div>
  );
}
