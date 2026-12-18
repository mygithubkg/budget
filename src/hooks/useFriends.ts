"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collection,
  query,
  orderBy,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  limit,
  serverTimestamp,
  Timestamp,
  runTransaction,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Friend, FriendLedgerEntry, SplitDirection } from "@/types";

export function useFriends() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["friends", user?.uid],
    queryFn: async (): Promise<Friend[]> => {
      if (!user) return [];
      try {
        const friendsRef = collection(db, "users", user.uid, "friends");
        const q = query(friendsRef, orderBy("name", "asc"));
        const snapshot = await getDocs(q);

        return snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            name: data.name || "",
            balance: Number(data.balance) || 0,
            createdAt:
              data.createdAt instanceof Timestamp
                ? data.createdAt.toDate()
                : new Date(data.createdAt || Date.now()),
          };
        });
      } catch (err) {
        console.error("Error fetching friends:", err);
        return [];
      }
    },
    enabled: !!user,
  });
}

export function useFriendLedger(friendId?: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["friend-ledger", user?.uid, friendId],
    queryFn: async (): Promise<FriendLedgerEntry[]> => {
      if (!user || !friendId) return [];

      const entriesMap = new Map<string, FriendLedgerEntry>();

      // 1. Fetch friend details to get friend's normalized name
      let friendName = "";
      try {
        const friendDocRef = doc(db, "users", user.uid, "friends", friendId);
        const friendSnap = await getDoc(friendDocRef);
        if (friendSnap.exists()) {
          friendName = (friendSnap.data()?.name || "").toLowerCase().trim();
        }
      } catch (e) {
        console.warn("Could not fetch friend name for ledger query:", e);
      }

      // 2. Fetch ledger subcollection (settlements, direct IOUs, and split entries)
      try {
        const ledgerRef = collection(
          db,
          "users",
          user.uid,
          "friends",
          friendId,
          "ledger"
        );
        let snapshot;
        try {
          const q = query(ledgerRef, orderBy("date", "desc"), limit(100));
          snapshot = await getDocs(q);
        } catch {
          snapshot = await getDocs(ledgerRef);
        }

        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          const entryDate =
            data.date instanceof Timestamp
              ? data.date.toDate()
              : new Date(data.date || Date.now());

          const key = data.transactionId || docSnap.id;
          entriesMap.set(key, {
            id: docSnap.id,
            transactionId: data.transactionId,
            amount: Number(data.amount) || 0,
            type: data.type || "owe",
            direction: data.direction,
            appliedDelta:
              typeof data.appliedDelta === "number"
                ? data.appliedDelta
                : undefined,
            source: "ledger",
            date: entryDate,
            note:
              data.note ||
              (data.type === "settle" ? "Settled Balance" : "Shared expense"),
          });
        });
      } catch (err) {
        console.warn("Ledger subcollection fetch error:", err);
      }

      // 3. Fetch from main transactions collection (strict ID or exact normalized name match — never substring)
      try {
        const transRef = collection(db, "users", user.uid, "transactions");
        let transSnap;
        try {
          const q = query(transRef, orderBy("date", "desc"), limit(200));
          transSnap = await getDocs(q);
        } catch {
          transSnap = await getDocs(transRef);
        }

        transSnap.docs.forEach((d) => {
          const tData = d.data();
          if (Array.isArray(tData.splits) && tData.splits.length > 0) {
            const matchSplit = tData.splits.find((s: { friendId?: string; friendName?: string }) => {
              const sFriendId = String(s.friendId || "").trim();
              const sName = String(s.friendName || "").toLowerCase().trim();
              return (
                (Boolean(sFriendId) && sFriendId === friendId) ||
                (Boolean(friendName) && Boolean(sName) && sName === friendName)
              );
            });

            if (matchSplit) {
              const isIOweThem = matchSplit.direction === "i_owe_them";
              const key = d.id;
              const entryDate =
                tData.date instanceof Timestamp
                  ? tData.date.toDate()
                  : new Date(tData.date || Date.now());

              if (!entriesMap.has(key)) {
                entriesMap.set(key, {
                  id: d.id,
                  transactionId: d.id,
                  amount: Number(matchSplit.amount) || 0,
                  type: isIOweThem ? "borrow" : "owe",
                  direction:
                    matchSplit.direction ||
                    (isIOweThem ? "i_owe_them" : "they_owe_me"),
                  source: "transaction",
                  date: entryDate,
                  note: tData.description || "Shared expense",
                });
              } else {
                const existing = entriesMap.get(key)!;
                if (!existing.note || existing.note === "Shared expense") {
                  existing.note = tData.description || existing.note;
                }
              }
            }
          }
        });
      } catch (err) {
        console.warn("Transactions splits fetch error:", err);
      }

      // 4. Convert to array and sort chronologically descending
      const allEntries = Array.from(entriesMap.values());
      allEntries.sort((a, b) => {
        const timeA =
          a.date instanceof Date
            ? a.date.getTime()
            : new Date(a.date).getTime();
        const timeB =
          b.date instanceof Date
            ? b.date.getTime()
            : new Date(b.date).getTime();
        return timeB - timeA;
      });

      return allEntries;
    },
    enabled: !!user && !!friendId,
  });
}

export interface SettleUpInput {
  friendId: string;
  amount: number;
  note?: string;
}

export function useSettleUp() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      friendId,
      amount,
      note = "Settled up",
    }: SettleUpInput) => {
      if (!user) throw new Error("User not authenticated");

      return await runTransaction(db, async (t) => {
        const friendRef = doc(db, "users", user.uid, "friends", friendId);
        const friendSnap = await t.get(friendRef);

        if (!friendSnap.exists()) {
          throw new Error("Friend not found");
        }

        const currentBalance = Number(friendSnap.data().balance) || 0;
        let newBalance = currentBalance;
        let direction: SplitDirection = "they_owe_me";

        if (currentBalance > 0) {
          newBalance = Number((currentBalance - amount).toFixed(2));
          direction = "they_owe_me";
        } else if (currentBalance < 0) {
          newBalance = Number((currentBalance + amount).toFixed(2));
          direction = "i_owe_them";
        } else {
          newBalance = 0;
        }

        const appliedDelta = Number((newBalance - currentBalance).toFixed(2));
        t.update(friendRef, { balance: newBalance });

        const ledgerRef = doc(
          collection(db, "users", user.uid, "friends", friendId, "ledger")
        );
        t.set(ledgerRef, {
          amount,
          type: "settle",
          direction,
          appliedDelta,
          date: serverTimestamp(),
          note,
        });

        return { friendId, newBalance, amount };
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["friends", user?.uid] });
      queryClient.invalidateQueries({
        queryKey: ["friend-ledger", user?.uid, variables.friendId],
      });
    },
  });
}

export function useDeleteSettlement() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      friendId,
      entry,
    }: {
      friendId: string;
      entry: FriendLedgerEntry;
    }) => {
      if (!user || !entry.id) {
        throw new Error("Missing user or settlement entry");
      }

      return await runTransaction(db, async (t) => {
        const friendRef = doc(db, "users", user.uid, "friends", friendId);
        const ledgerRef = doc(
          db,
          "users",
          user.uid,
          "friends",
          friendId,
          "ledger",
          entry.id!
        );

        const [friendSnap, ledgerSnap] = await Promise.all([
          t.get(friendRef),
          t.get(ledgerRef),
        ]);

        if (!friendSnap.exists()) throw new Error("Friend not found");
        if (!ledgerSnap.exists()) throw new Error("Settlement entry not found");

        const ledgerData = ledgerSnap.data();
        if (ledgerData.type !== "settle") {
          throw new Error("Only settlement entries can be reversed here");
        }

        const currentBalance = Number(friendSnap.data().balance) || 0;
        const amt = Number(ledgerData.amount) || 0;

        let appliedDelta: number;
        if (typeof ledgerData.appliedDelta === "number") {
          appliedDelta = ledgerData.appliedDelta;
        } else if (currentBalance > 0) {
          appliedDelta = -amt;
        } else if (currentBalance < 0) {
          appliedDelta = amt;
        } else {
          throw new Error(
            "Legacy settlement cannot be reversed automatically when balance is 0"
          );
        }

        const restoredBalance = Number(
          (currentBalance - appliedDelta).toFixed(2)
        );
        t.update(friendRef, { balance: restoredBalance });
        t.delete(ledgerRef);

        return { friendId, restoredBalance };
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["friends", user?.uid] });
      queryClient.invalidateQueries({
        queryKey: ["friend-ledger", user?.uid, variables.friendId],
      });
    },
  });
}

export interface AddFriendIOUInput {
  friendId?: string;
  friendName: string;
  amount: number;
  direction: SplitDirection;
  note: string;
  date?: Date;
}

export function useAddFriendIOU() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      friendId,
      friendName,
      amount,
      direction,
      note,
      date = new Date(),
    }: AddFriendIOUInput) => {
      if (!user) throw new Error("User not authenticated");
      const trimmedName = friendName.trim();
      if (!trimmedName) throw new Error("Friend name is required");
      if (isNaN(amount) || amount <= 0) {
        throw new Error("Amount must be greater than 0");
      }

      const friendsCol = collection(db, "users", user.uid, "friends");
      const friendsSnap = await getDocs(friendsCol);
      const existingMatch = friendsSnap.docs.find((d) => {
        if (friendId && d.id === friendId) return true;
        return (
          String(d.data().name || "").trim().toLowerCase() ===
          trimmedName.toLowerCase()
        );
      });

      return await runTransaction(db, async (t) => {
        let targetId = existingMatch?.id;
        let currentBalance = 0;

        if (targetId) {
          const fRef = doc(db, "users", user.uid, "friends", targetId);
          const fSnap = await t.get(fRef);
          currentBalance = Number(fSnap.data()?.balance) || 0;
        } else {
          const newFriendRef = doc(friendsCol);
          targetId = newFriendRef.id;
          t.set(newFriendRef, {
            name: trimmedName,
            balance: 0,
            createdAt: serverTimestamp(),
          });
        }

        const isIOweThem = direction === "i_owe_them";
        const delta = isIOweThem ? -amount : amount;
        const newBalance = Number((currentBalance + delta).toFixed(2));

        const targetRef = doc(db, "users", user.uid, "friends", targetId);
        t.update(targetRef, { balance: newBalance });

        const ledgerRef = doc(
          collection(db, "users", user.uid, "friends", targetId, "ledger")
        );
        t.set(ledgerRef, {
          amount,
          type: isIOweThem ? "borrow" : "owe",
          direction,
          appliedDelta: delta,
          date: Timestamp.fromDate(date),
          note: note.trim() || (isIOweThem ? "Borrowed cash" : "Lent cash"),
        });

        return { friendId: targetId, newBalance };
      });
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["friends", user?.uid] });
      queryClient.invalidateQueries({
        queryKey: ["friend-ledger", user?.uid, res.friendId],
      });
    },
  });
}

export function useRenameFriend() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      friendId,
      newName,
    }: {
      friendId: string;
      newName: string;
    }) => {
      if (!user) throw new Error("User not authenticated");
      const trimmed = newName.trim();
      if (!trimmed) throw new Error("Friend name cannot be empty");

      const friendsCol = collection(db, "users", user.uid, "friends");
      const snap = await getDocs(friendsCol);
      const duplicate = snap.docs.find(
        (d) =>
          d.id !== friendId &&
          String(d.data().name || "").trim().toLowerCase() ===
            trimmed.toLowerCase()
      );
      if (duplicate) {
        throw new Error(`A friend named "${trimmed}" already exists`);
      }

      const friendRef = doc(db, "users", user.uid, "friends", friendId);
      await updateDoc(friendRef, { name: trimmed });
      return { friendId, name: trimmed };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["friends", user?.uid] });
      queryClient.invalidateQueries({
        queryKey: ["friend-ledger", user?.uid, variables.friendId],
      });
    },
  });
}

export function useDeleteFriend() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ friendId }: { friendId: string }) => {
      if (!user) throw new Error("User not authenticated");

      const friendRef = doc(db, "users", user.uid, "friends", friendId);
      const friendSnap = await getDoc(friendRef);
      if (!friendSnap.exists()) throw new Error("Friend not found");

      const balance = Number(friendSnap.data().balance) || 0;
      if (Math.abs(balance) > 0.005) {
        throw new Error(
          "Settle the balance to 0 before removing this friend"
        );
      }

      const ledgerCol = collection(
        db,
        "users",
        user.uid,
        "friends",
        friendId,
        "ledger"
      );
      const ledgerSnap = await getDocs(ledgerCol);

      const batch = writeBatch(db);
      ledgerSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(friendRef);
      await batch.commit();

      return { friendId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["friends", user?.uid] });
    },
  });
}
