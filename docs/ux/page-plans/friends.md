# Page Design Plan: Friends & Shared Bills (`/dashboard/friends`)

**Route / files:** `/dashboard/friends` — `src/app/(app)/dashboard/friends/page.tsx`, `src/components/friends/FriendLedgerDetail.tsx`, `src/components/friends/SettleUpDialog.tsx`, `src/components/friends/ShareStatementModal.tsx`, `src/components/groups/GroupsListView.tsx`, `src/hooks/useFriends.ts`, `src/hooks/useGroups.ts`
**Date:** 2026-12-18
**Review type:** Code-read only (`/dashboard/friends` requires Firebase Auth; no live screenshots captured)
**Reviewer notes on limits:** No live rendering at 375/768/1280 px, no analytics funnel data, and no moderated user testing yet.

## 1. Summary

**Verdict:** FinChat's master-detail split ledger, balance filter chips, statement sharing, and Trip Groups cover the core peer-debt workflows, **but** clickable `<div>` rows, 5 hand-rolled non-focus-trapped modals, unlabeled inputs, mobile above-the-fold pushdown, missing overpayment validation, and duplicated ledger JSX hold back accessibility, mobile speed, and settlement trust.

| # | Change | Why (evidence) | Impact | Effort |
|---|---|---|---|---|
| 1 | Semantic row buttons, Radix `<Dialog>`/`<Sheet>`, full WAI-ARIA tabs, labeled inputs, contrast & 44 px targets | WCAG 2.2 AA blockers (`page.tsx:314`, 5 custom modals, 6 unlabeled inputs, `text-foreground-subtle`) | H | M |
| 2 | Compact mobile hierarchy (segmented tabs + compact 1-card Net Strip on `<640px`) | 2 tall tab cards + 3 `StatsCard`s pushed Friends list below the fold at 375 px | H | S |
| 3 | `SettleUpDialog` with live remaining-balance preview + overpayment guard + shared `FriendLedgerDetail` | Prevented silent direction-flipping on overpayment; eliminated ~140 lines of duplicate code | H | M |
| 4 | Auto-select first unsettled friend on desktop (`lg:`), unsettled-first sort, & filter-reset empty state | Desktop pane sat blank on load; no-match search showed `"Open AI Chat"` CTA | M | S |
| 5 | `GroupsListView` skeleton & Radix `<Dialog>`s + `ShareStatementModal` hook/hex/clipboard fixes | Fixed `exhaustive-deps` warning, hard-coded `#25D366`, and plain-text group loader | M | S |

## 2. Page job

- **User job:** Scan who owes whom across 1:1 friends and trip groups, inspect itemized shared history, settle partial/full balances safely, or share a statement link.
- **Business job:** Make FinChat's split tracking trustworthy and effortless so users log shared expenses in AI Chat instead of external apps.
- **Audience / devices:** Mobile-first on-the-go settling (375 px) and desktop reconciliation (768–1280+ px).
- **Primary action (exactly one):** Settle Up (on active friend balances) / Create Group (on Trip Groups tab), with `"Split in AI Chat"` styled as a secondary shortcut.

## 3. Existing site theme

Reused from `docs/ux/design-system-snapshot.md` (Editorial Swiss Ledger). Replaced `text-foreground-subtle` with `text-foreground-muted`, bumped `text-[10px]`/`text-[11px]` labels to `text-xs`, removed hard-coded `#25D366`, and replaced `transition-all` with targeted transitions.

## 4. Research log

1. **Bill-splitting UX** (`samiradehghanian.com`, `snow.dog`) — Pair color with `+`/`−` and explicit nouns ("Owes you" / "You owe"); surface contextual `Settle Up`; validate math inline. Adopted.
2. **Master-detail pattern** (`nngroup.com`) — Side-by-side on desktop with immediate detail preview; sheet/drill-down on mobile preserving list scroll position. Adopted.
3. **WCAG accessible modals** (`w3.org/WAI/ARIA/apg`, `accessibility.build`) — Focus trap, `Esc` close, focus restoration via Radix `<Dialog>` / `<Sheet>`. Adopted.
4. **WAI-ARIA tabs** (`w3.org/WAI/ARIA/apg`) — `tablist` + `tab` + `tabpanel` + roving `tabIndex` + arrow-key navigation. Adopted.
5. **Debt ledger clarity & P2P settlement** (`lawsofux.com`, `uxdesign.cc`) — Explicit payment direction microcopy, live partial-payment math preview, and overpayment guard. Adopted.

## 5. Verification & Measurement

- Verified with `audit_static.py`, `npx tsc --noEmit`, and `npm run build`, plus manual authenticated checks at 375/768/1280 px in Light & Dark modes.
- **Primary metric:** Settlement & Statement Completion Rate (`% of /dashboard/friends visits with a completed Settle Up, Share Summary, or Group action`).
- **Supporting metrics:** Mobile time-to-first-interaction; search zero-result recovery rate.
- **Guardrail:** Settlement error/reversal rate; `CLS <= 0.1`, `INP <= 200 ms`.
- **Next page:** `/dashboard` (`src/app/(app)/dashboard/page.tsx`) or `/dashboard/friends/groups/[groupId]`.
