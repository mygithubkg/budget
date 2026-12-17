# Page Design Plan: AI Chat (`/chat`)

**Route / files:** `/chat` — `src/app/(app)/chat/page.tsx`, `src/app/(app)/layout.tsx`, `src/components/chat/*`, `src/hooks/useChatMessages.ts`, `src/types/index.ts`
**Date:** 2026-12-18
**Review type:** Code-read only (`/chat` requires Firebase Auth; no live screenshots captured)
**Reviewer notes on limits:** No live rendering at 375/768/1280 px, no analytics funnel data, and no moderated user testing yet.

## 1. Summary

**Verdict:** FinChat's conversational entry loop (`ChatInterface` → `ConfirmationCard` → `LogStamp`) is solid, **but** a broken error-retry handler, WCAG 2.2 AA gaps (missing desktop `<h1>`, unlabeled inputs, low-contrast `--foreground-subtle`, sub-44 px touch targets), an orphaned `SplitEditor`, a duplicate mobile header, and missing loading/undo states hold back trust and mobile speed.

| # | Change | Why (evidence) | Impact | Effort |
|---|---|---|---|---|
| 1 | Fix broken Retry (`retryPrompt`), add `role="log"`, labels, `<h1>`, contrast (`foreground-muted`) & 44 px targets | Blocker + WCAG 2.2 AA (`MessageBubble.tsx:115`, `globals.css`, `audit_static.py`) | H | S |
| 2 | Remove duplicate mobile header & uncrowd 375 px composer (auto-grow + full-width textarea on mobile) | Recovers 56 px mobile height; expands ~147 px input (`ChatInterface.tsx:551,654-729`) | H | M |
| 3 | Wire modernized `SplitEditor` into `ConfirmationCard` + add 8s post-save Undo toast | Enables adding/editing splits pre-commit; safe rollback via `useDeleteTransaction` | H | M |
| 4 | Add loading skeleton, 2×2 starter cards, 2h TTL notice, & off-topic recovery chips | Fixes blank load state, blank-prompt paralysis, & hidden 2h expiry (`useChatMessages.ts:19`) | H | S |
| 5 | Smart auto-scroll + "Jump to latest" pill + live online/offline status + Clear chat | Prevents scroll hijacking; replaces misleading static `"Active"` badge | M | S |

## 2. Page job

- **User job:** Rapidly log expenses, income, receipts, or friend splits in plain words (text/voice) or check current ledger balance/debts.
- **Business job:** Make conversational logging the fastest daily habit loop populating the user's ledger.
- **Audience / devices:** New & returning users; mobile-first on-the-go capture (375 px) + desktop review (768–1280+ px).
- **Primary action (exactly one):** Submit an entry/question in the bottom composer (and Confirm & Save when a `ConfirmationCard` is open).

## 3. Existing site theme

See `docs/ux/design-system-snapshot.md`. All changes stay inside Editorial Swiss Ledger tokens, replacing `text-foreground-subtle` with `text-foreground-muted` and removing legacy tokens from `SplitEditor.tsx`.

## 4. Current layout map

1. App shell (`Sidebar` on `sm:`+, `MobileHeader` + `BottomNav` on `<640px`).
2. `ChatInterface` sub-header (`h-14`) — duplicated under `MobileHeader` on mobile.
3. Scrollable feed (`max-w-[680px]`) with empty state (`Ready to Track` + 5 chips) or `MessageBubble` stream.
4. Sticky bottom composer (`textarea` + 4 square icon buttons on one row).

## 5. Diagnosis (Summary)

- **Blockers:** `onRetry(message.content)` sends the error text instead of the user's original prompt; multiple WCAG 2.2 AA violations (unlabeled inputs, missing `<h1>`, low-contrast `--foreground-subtle`, missing `role="log"`).
- **High-priority UX gaps:** Blank screen during `isMessagesLoading`, no split editor in `ConfirmationCard`, no post-save Undo, duplicate mobile header, cramped mobile composer.

## 6. Research log

1. **NN/g AI Chatbot UX** (`nngroup.com`) — Utility-first ("less chat, more answer"), clear AI scope, Generative UI controls, graceful error recovery. Adopted.
2. **Conversational UI Empty States** (`aiuxdesign.guide`, `uxdesign.cc`) — Replace blank prompts with 3–4 task-varied starter cards; insert editable templates into input rather than auto-sending incomplete examples. Adopted.
3. **Human-in-the-Loop Confirmation & Undo** (`aiuxplayground.com`, `pengreendesign.com`) — Inline granular editing + contextual Undo toast post-commit. Adopted.
4. **WCAG Accessible Chat** (`accessibility.build`, `w3.org/WAI/standards-guidelines/wcag/new-in-22/`) — `role="log"`, separate `aria-live="polite"` status announcer, labeled inputs, smart scroll + "Jump to latest", keep focus in composer. Adopted.
5. **Personal Finance Chatbot UX** (`1smartpocket.com`) — Speak-and-review drafts, quick-reply chips, transparent ledger/privacy cues. Adopted.
6. **Mobile `100dvh` & Tailwind Chat** (`mathix.dev`, `shadcn.com`) — `dvh` lock, `>=16px` mobile input text, `env(safe-area-inset-bottom)`, full-width mobile textarea. Adopted.

## 7. Implementation & Verification Plan

Tracked and executed against `implementation_plan.md`. Verified via `audit_static.py`, `npx tsc --noEmit`, and `npm run build`, with manual checklist at 375/768/1280 px in Light & Dark modes.

## 8. Measurement & Next Page

- **Primary metric:** Chat-to-Ledger Commit Rate (`% of /chat sessions with >= 1 confirmed transaction or status query`).
- **Supporting metrics:** Empty-state starter interaction rate; ConfirmationCard edit-and-save vs. discard/undo ratio.
- **Guardrail:** Error/retry rate, `CLS <= 0.1`, `INP <= 200 ms`.
- **Test method:** Before/after event tracking + 5-user task test (hypothesis until measured).
- **Next page:** `/dashboard` (`src/app/(app)/dashboard/page.tsx`).
