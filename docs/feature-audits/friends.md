# Feature Audit: Friends & Shared Bills (`/dashboard/friends`)

Date: 2026-12-18 | Route: `/dashboard/friends` | Entry file: `src/app/(app)/dashboard/friends/page.tsx`
Status: Implemented (Top-5 completed) | Method: Code-read + static audit + 12-source research | Analytics: None

## Verdict

`/dashboard/friends` covers 1:1 friend balances, partial/full settlements, statement sharing, and Trip Groups. Following this audit, the five top feature and security gaps were implemented: Firebase Auth + 30-day TTL on `POST /api/statement`, exact friend matching in `useFriendLedger`, reversible settlements (`useDeleteSettlement`), active `upiId` wiring for `/statement`'s `Pay via UPI`, in-page `QuickSplitDialog` (Shared Expense + Direct IOU) + Rename/Delete Friend, and Trip Group card balance/spend previews.

## Implemented Top-5 Recommendations

1. **R1 (Blocker — Security & Data Integrity):** Added Firebase ID token verification and 30-day `expiresAt` to `src/app/api/statement/route.ts`, updated `ShareStatementModal.tsx` to pass `Authorization: Bearer <token>`, and removed substring name fallback (`sName.includes(friendName)`) from `useFriendLedger` in `src/hooks/useFriends.ts`.
2. **R3 (Dead Feature Activation & Privacy):** Added `upiId` to `UserProfile` (`src/types/index.ts`, `src/contexts/AuthContext.tsx` via `updateUpiId`) and wired optional UPI ID entry/default-saving + `"Include itemized transaction notes"` toggle in `ShareStatementModal.tsx`.
3. **R2 (Reversible Settlements):** Recorded `appliedDelta` in `useSettleUp`, added `useDeleteSettlement()` in `src/hooks/useFriends.ts`, and added inline 2-step `Undo`/`Keep` reversal controls on `Settled` entries + `Ledger` links in `src/components/friends/FriendLedgerDetail.tsx`.
4. **R4 (In-Page Split/IOU & Friend Hygiene):** Added `QuickSplitDialog.tsx` (supporting both Shared Expense via `useAddTransaction` and non-budget Direct Loan/IOU via `useAddFriendIOU`) and inline `useRenameFriend` / `useDeleteFriend` (when settled) in `FriendLedgerDetail.tsx`.
5. **R5 (Group Balance Previews & Search):** Extended `GET /api/groups` (`src/app/api/groups/route.ts`) with `calculateMemberBalances` to return `myNetBalance` and `totalSpend` per group, updated `useGroups` invalidation, and surfaced `Your stance`, `Total`, and group search in `GroupsListView.tsx`.
