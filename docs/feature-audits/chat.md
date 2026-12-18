# Feature Audit: `/chat` (`AI Chat`)

Date: 2026-12-18 | Route: `/chat` | Entry files: [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/chat/page.tsx), [ChatInterface.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/chat/ChatInterface.tsx), [route.ts](file:///c:/Users/karrt/.vscode/Budget/src/app/api/chat/route.ts)  
Status: Implemented (Top-5 R1–R5 completed) | Method: Code-read + static checks/tests (`/chat` redirects unauthenticated browsers to `/login` in [layout.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/layout.tsx)) | Analytics: None (effort and reach are estimates)

## Verdict

`/chat` pairs conversational expense/receipt extraction with an editable `ConfirmationCard` and 8-second post-save Undo. Addressing five concrete functional gaps makes the workflow accurate and resilient: preserving/editing `nature` (`Spend` vs `Savings/Transfer`), surfacing true BYOK and quota errors instead of overwriting `replyText` with off-topic boilerplate, persisting compact receipt thumbnails with OCR recovery CTAs, supporting scoped period/category status queries (without counting transfers as spend), and adding 1-tap clarification chips alongside split-sum and clear-session safeguards.

## 1. Implemented Top-5 Recommendations

1. **R1 — Preserve & edit `nature` (`Spend` / `Transfer` / `Income`):**
   - [ConfirmationCard.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/chat/ConfirmationCard.tsx): Replaced 2-way `Expense/Income` toggle with a 3-way `Spend` | `Transfer` | `Income` selector and added a read-only `Transfer` badge.
   - [ChatInterface.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/chat/ChatInterface.tsx): Passed `nature` on confirm and undo batches and applied `classifyTxNature` inside `handleStatusQuery`.
2. **R2 — True BYOK/Quota Error Surfacing, `401` Token Check & Receipt `source`:**
   - [validations.ts](file:///c:/Users/karrt/.vscode/Budget/src/lib/validations.ts) & [ChatInterface.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/chat/ChatInterface.tsx): Preserved `replyText` and `rateLimitExhausted` on `ChatApiResponse`, surfacing BYOK/quota failures as recoverable error bubbles (`Retry` / `Edit in box`) instead of `OFF_TOPIC_RESPONSE`.
   - [route.ts](file:///c:/Users/karrt/.vscode/Budget/src/app/api/chat/route.ts): Returned `401` when an invalid Bearer token is sent; tracked `entrySource: "receipt"` explicitly on `ChatMessage`.
3. **R5 — Clarification Chips, Split Over-Allocation Validation & Two-Step `Clear`:**
   - [MessageBubble.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/chat/MessageBubble.tsx) & [processMessage.ts](file:///c:/Users/karrt/.vscode/Budget/src/lib/chat/processMessage.ts): Added `Split 50/50`, `All mine`, and `Custom share` chips on clarification bubbles, and replaced hardcoded `"Coffee with ..."` fallback descriptions with prior-message inference.
   - [ConfirmationCard.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/chat/ConfirmationCard.tsx): Flagged splits exceeding `totalAmount` and disabled saving until corrected.
   - [ChatInterface.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/chat/ChatInterface.tsx): Added inline 2-step confirmation (`Confirm clear` / `Cancel`) on desktop and mobile clear actions.
4. **R4 — Scoped Period & Category Status Queries + Eliminate Duplicate Server Query:**
   - [types/index.ts](file:///c:/Users/karrt/.vscode/Budget/src/types/index.ts), [processMessage.ts](file:///c:/Users/karrt/.vscode/Budget/src/lib/chat/processMessage.ts), [StatusQueryCard.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/chat/StatusQueryCard.tsx), & [ChatInterface.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/chat/ChatInterface.tsx): Added `period_summary` + `queryFilter` (`today`, `this_week`, `last_week`, `this_month`, `last_month`, `all`, optional `category`), updated `QUICK_STATUS_PROMPTS` with `"This month"`, and added `skipServerStatusResolution` for `/api/chat`.
5. **R3 — Persistent Compressed Receipt Thumbnails & OCR Recovery Actions:**
   - [useChatMessages.ts](file:///c:/Users/karrt/.vscode/Budget/src/hooks/useChatMessages.ts), [ChatInterface.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/chat/ChatInterface.tsx), [ConfirmationCard.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/chat/ConfirmationCard.tsx), & [MessageBubble.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/chat/MessageBubble.tsx): Saved bounded `480px` receipt preview `imageUrl` thumbnails in Firestore (`<= 300 KB`), added an expandable `Receipt` preview inside `ConfirmationCard`, and added `Retake / Upload` + `Enter manually` recovery buttons on receipt scan failures.
