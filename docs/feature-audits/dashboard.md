# Feature Audit: Dashboard — Overview & Trends (`/dashboard`)

Date: 2026-12-18 | Route: `/dashboard` (`?tab=overview` & `?tab=trends`; `/dashboard/trends` redirects here) | Entry files: [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx), [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx), [trends/page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/trends/page.tsx)
Status: Implemented (Top-5 R1–R5 completed) | Method: Code-read + implementation verified with static checks/tests (`/dashboard` redirects unauthenticated browsers to `/login` in [layout.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/layout.tsx#L73-L84)) | Analytics: None (effort and reach are estimates)

## Verdict

The `/dashboard` Overview and Trends views are **partially fit** for their job: they surface balance, monthly inflow/outflow, savings rate, friends net, multi-mode cashflow charts, weekday spending rhythm, and category velocity in one cohesive hub. **However**, critical accuracy and UX bugs undermine trust: (1) both Overview and Trends count `nature === "transfer"` (savings, emergency fund, FD, SIP) as **expenses**, contradicting `/analysis` ([stats.ts](file:///c:/Users/karrt/.vscode/Budget/src/lib/analysis/stats.ts#L335-L338)), (2) Overview compares month-to-date spending against *all* of last month (`lastMonthExpense`), (3) `TrendsView` drops the first day of `7D`/`30D`/`90D`/`6M` due to an un-normalized `subDays(now, ...)` timestamp and lacks category filtering or chart drill-down, (4) KPI hero cards flash `0` before Firestore loads, and (5) Overview uses a blocking browser `confirm()` dialog instead of an Undo toast.

---

## 1. Page Role

| Item | Answer | Basis |
|---|---|---|
| Site type and purpose | Personal finance & AI expense-tracking SaaS (`FinChat`) | `from code` ([layout.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/layout.tsx)) |
| Page purpose | Primary post-login financial pulse: check balance, monthly cashflow/savings, and recent entries (`Overview`), or analyze inflows, outflows, and spending rhythm over time (`Trends`) | `from code` ([page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx), [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx)) |
| Target users and goals | Returning & new FinChat users checking *"Am I on track this month?"*, logging an entry quickly, or diagnosing when/where spending spiked | `from code` + `assumption` |
| Business goal / primary action | **Keep users returning to check financial health and trigger their next log/review action** (AI quick-add, Friends settle, Entries drill-down, or AI Analytics) | `from code` |
| Journey stage | **Retention & Action** (primary landing screen after login) | `from code` ([layout.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/layout.tsx#L65-L68)) |
| Arrives from / goes to | Arrives from login, `Sidebar` (`Dashboard`), or `BottomNav` (`Home`); `/dashboard/trends` redirects to `?tab=trends`; goes to `/chat?prefill=...`, `/dashboard/entries`, `/dashboard/friends`, `/dashboard/export`, or `/analysis` | `from code` |

---

## 2. Feature Inventory

### Present

| ID | Feature | Category | Position on page | Code (`file:line`) | Status | Verdict | Reason | Evidence |
|---|---|---|---|---|---|---|---|---|
| F1 | 3D Section Selector Tabs (`Overview`, `Trends`, `Categories`, `Markets`) | Navigation | Top grid | [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L194-L277) | `live` | **KEEP** | Clean URL-synced (`?tab=`) switching across the 4 dashboard views | Code |
| F2 | Standalone `/dashboard/trends` Route Redirect | Navigation | Route `/dashboard/trends` | [trends/page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/trends/page.tsx#L9-L21) | `live` | **KEEP** | Preserves deep links to `/dashboard/trends` by redirecting cleanly to `?tab=trends` | Code |
| F3 | Utility Strip (`Export` + Current Month Badge) | Functional | Below tabs (`sm:`+) | [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L280-L292) | `live` | **IMPROVE** | `hidden sm:flex` hides the `Export` shortcut on mobile `<640px` | Code |
| F4 | Current Balance Hero + AI Quick Command Bar + Examples | Functional / Insight | Overview Row 1 Left | [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L307-L399) | `live` | **IMPROVE** | Flashes `+₹0` while `isLoading` is true (zero-balance flash); `totalExpenseAllTime` counts `nature === "transfer"` as spending; AI quick-bar doesn't clarify it opens `/chat` for review | Code, S8, S12 |
| F5 | This Month Summary (`Income`, `Expenses`, `vs last month`, `% spent` bar) | Insight | Overview Row 1 Right | [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L90-L131), [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L401-L498) | `live` | **IMPROVE** | Compares MTD `thisMonthExpense` against **full** `lastMonthExpense` (misleading mid-month); counts `nature === "transfer"` as spending; empty budget bar when `thisMonthIncome === 0`; no loading skeleton | Code, S2, S3, S8 |
| F6 | Savings Rate KPI Card | Insight | Overview Row 2 Col 1 | [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L133-L136), [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L503-L530) | `live` | **IMPROVE** | Savings transfers (`nature === "transfer"`) reduce `savingsRate` instead of being excluded from spending; flashes `0%` on load | Code, S2, S8 |
| F7 | Friends Balance Card (Links to `/dashboard/friends`) | Insight / Nav | Overview Row 2 Col 2 | [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L532-L568) | `live` | **KEEP** | Concise net peer balance with direct drill-down to `/dashboard/friends` | Code |
| F8 | Top Spending Categories Card (`topCategoriesThisMonth`) | Insight | Overview Row 2 Col 3 | [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L143-L159), [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L570-L626) | `live` | **IMPROVE** | Includes `nature === "transfer"` entries; categories aren't clickable to inspect entries | Code, S2, S7 |
| F9 | Recent Transactions Table / Mobile List (Latest 5 + Delete) | Functional | Overview Row 3 | [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L629-L812) | `live` | **IMPROVE** | Delete uses blocking `window.confirm()` (`line 164`) with no Undo toast; `"Split"` badge doesn't show split counterparties; no quick edit | Code, S9 |
| F10 | Trends Date Range (`7D/30D/90D/6M/All`) & Grouping (`day/week/month`) | Functional | Trends Top Bar | [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L74-L93), [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L323-L370) | `live` | **IMPROVE** | **Bug:** `subDays(now, ...)` preserves current time-of-day, silently dropping day-1 midnight entries; allows noisy `day` grouping on `All` | Code |
| F11 | Trends KPI Strip (`Period Income`, `Period Spend`, `Net Cashflow`, `Peak Spend`) | Insight | Trends Row 1 | [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L145-L174), [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L373-L415) | `live` | **IMPROVE** | Includes `nature === "transfer"` in `Period Spend` / `Net Cashflow`; flashes `0` while `isLoading` is true | Code, S2, S8 |
| F12 | Multi-Mode Trajectory Chart (`Cashflow`, `Balance Curve`, `Flow Area`) | Visualization | Trends Primary Chart | [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L96-L142), [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L428-L678) | `live` | **IMPROVE** | `Balance Curve` starts at `0` (period net) without labeling it as period change; no baseline/target reference line; bars aren't clickable to drill down; no accessible table/summary fallback | Code, S5, S7, S11 |
| F13 | Day-of-Week Spending Rhythm Bar Chart | Visualization | Trends Bottom Left | [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L186-L221), [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L683-L764) | `live` | **IMPROVE** | Useful `Weekday Avg` vs `Weekend Avg`, but includes `transfer`s and lacks accessible table fallback | Code, S11 |
| F14 | Category Spend Velocity & 30-Day Run Rate | Insight | Trends Bottom Right | [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L223-L247), [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L767-L831) | `live` | **IMPROVE** | Rows aren't clickable to filter the Trends chart by category; includes `transfer`s in run rate; no link to `/analysis` AI forecasts | Code, S4, S7 |

### Extra

None identified for removal—each widget on Overview and Trends answers a core personal finance question once calculation parity and drill-downs are fixed.

### Missing

| ID | Feature | User problem | Evidence |
|---|---|---|---|
| M1 | **Separate / Exclude Savings Transfers (`nature === "transfer"`) from Spending** | Logging `"Emergency fund 5000"` or `"SIP 10000"` inflates `Expenses`, tanks `Savings Rate`, and causes Overview/Trends numbers to disagree with `/analysis` | Code ([stats.ts](file:///c:/Users/karrt/.vscode/Budget/src/lib/analysis/stats.ts#L71-L84), [stats.ts](file:///c:/Users/karrt/.vscode/Budget/src/lib/analysis/stats.ts#L335-L338)), S2 |
| M2 | **Same-Day-Last-Month (MTD) Pacing Comparison** | Comparing 1–18 days of this month against 30 full days of last month misleads users into thinking spend dropped artificially | Code ([page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L108-L124)), S3 |
| M3 | **Hero & KPI Loading Skeletons (No Zero-Balance Flash)** | Users briefly see `+₹0.00` / `0%` on Overview and Trends before Firestore transactions arrive | Code ([page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L338-L353), [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L373-L418)), S8 |
| M4 | **Trends Category Filter + Chart Bar Drill-Down + Accessible Data Table Toggle** | Users see a spending spike or top category in `TrendsView` (`F12`, `F14`) but cannot filter by category, click a bar to see what caused the spike, or inspect chart data with keyboard/screen reader | Code ([TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L480-L822)), S1, S7, S11 |
| M5 | **Non-Blocking Delete with Undo Toast & Optional Monthly Spend Target** | Browser `confirm()` slows cleanup with no recovery; users with irregular or pre-payday income (`thisMonthIncome === 0`) see `"Add income to track budget"` with no target option | Code ([page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L163-L172), [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L471-L473)), S9, S10 |
| M6 | **Bridge from Trends to `/analysis` (AI Forecasts) & Mobile Export** | Users looking at `Est. 30-day run rate` on Trends have no shortcut to AI Forecasts/Recurring Detection (`/analysis`), and mobile Overview hides `Export` | Code ([page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L280), [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L825-L830)), S4 |

### Considered and Rejected

| Idea | Why not on this page |
|---|---|
| Customizable drag-and-drop widget grid | Adds state/UI complexity; Reddit/NN/g evidence (S1, S5) favors a focused default hierarchy over configuration overhead |
| Real-time exact decimal "Safe-to-spend remaining" countdown | Counter-evidence ("The Budgeting App Trap", S4) suggests hyper-exact remaining limits can weaken safety margins and increase spending toward the cap |
| Full Sankey cash-flow diagram on Overview | Unreadable on 375 px mobile; `TrendsView` + `CategoriesView` already handle category and flow analysis |
| Full inline multi-filter ledger table on Overview | Duplicates `/dashboard/entries` (`F9` already caps Overview at latest 5 + `See All`) |

---

## 3. Research Log

**Queries run (12 distinct queries):**
1. `reddit personal finance app dashboard UX complaints Mint Monarch Copilot YNAB overview trends`
2. `personal finance dashboard UX best practices overview cash flow savings transfers distortion`
3. `spending trends chart UX month to date vs last month pacing comparison baseline fintech`
4. `do users actually use spending charts analytics personal finance app retention study counter evidence`
5. `Nielsen Norman Group dashboard UX design best practices KPIs drill down clutter`
6. `Copilot Money Monarch Money YNAB dashboard overview vs trends features comparison`
7. `expense tracker category filter trends drill down click chart bar UX pattern`
8. `financial dashboard loading empty state misleading zero balance flash UX`
9. `browser confirm dialog vs undo toast delete transaction UX research Nielsen Norman Group`
10. `personal finance app irregular income savings rate vs monthly spending limit budget target UX`
11. `accessible interactive charts WCAG screen reader table fallback keyboard navigation`
12. `personal finance mobile dashboard quick add expense friction vs AI natural language entry UX`

| ID | URL | Type / grade | Date | Access | What it says | Used? | Supports |
|---|---|---|---|---|---|---|---|
| S1 | [reddit.com](https://www.reddit.com/) (`r/personalfinance`, `r/MonarchMoney`, `r/ynab`) | User voice / C | 2026-12 | summary | Users value glanceable cash-flow dashboards with easy trend filtering, while rejecting widget clutter and tedious manual maintenance | yes | F12, M4, Rejected grid |
| S2 | [theuxda.com](https://www.theuxda.com/) / [medium.com](https://medium.com/) (cash flow & transfer distortion) | Fintech UX / C | 2026-12 | summary | Internal transfers and savings movements miscategorized as expenses cause severe data distortion and panic; separate transfers as neutral flow | yes | F4–F8, F11, M1 |
| S3 | [metabase.com](https://www.metabase.com/) / [viktor.com](https://www.viktor.com/) (MTD pacing baselines) | Analytics UX / C | 2026-12 | summary | Comparing partial MTD spend to a full prior month creates false drops; normalize comparisons to same day-of-month pacing | yes | F5, M2 |
| S4 | [behavioraleconomics.com](https://www.behavioraleconomics.com/) / [productgrowth.blog](https://productgrowth.blog/) (retention & "Budgeting App Trap") | Behavioral study + benchmark / B–C | 2026-12 | summary | Passive historical charts see steep D30/D90 drop-offs unless paired with forward-looking signals; hyper-exact remaining-budget decimals can backfire | yes | M6, Rejected budget widget |
| S5 | [nngroup.com](https://www.nngroup.com/) (dashboard KPIs & progressive disclosure) | UX research org / B | 2026-12 | summary | Dashboards need comparative context, strict above-the-fold priority, and drill-downs rather than raw data dumps | yes | F5, F12, M4 |
| S6 | [beancount.io](https://beancount.io/) / [engadget.com](https://www.engadget.com/) (Copilot, Monarch, YNAB comparison) | Competitor overview / C | 2026-12 | summary | Leading apps separate quick overview pulse from sliceable trends and proactive guidance | yes | F4, M4, M6 |
| S7 | [cloudscape.design](https://cloudscape.design/) / [pencilandpaper.io](https://www.pencilandpaper.io/) (chart drill-down & filter chips) | Design system / B–C | 2026-12 | summary | Category filters and clickable chart bars opening a contextual transaction drawer with removable filter chips unify trends and entries | yes | F8, F12, F14, M4 |
| S8 | [chatfin.ai](https://chatfin.ai/) / [thenightmarketer.com](https://thenightmarketer.com/) (zero-balance flash) | Fintech engineering UX / C | 2026-12 | summary | Rendering `$0.00` before async fetch completes causes panic/distrust; decouple loading skeletons from literal zero | yes | F4–F6, F11, M3 |
| S9 | [nngroup.com](https://www.nngroup.com/) / [exodeui.com](https://exodeui.com/) (`confirm()` vs Undo toast) | UX research org / B–C | 2026-12 | summary | Routine item deletions work better with immediate action + Undo toast (User Control and Freedom) than repetitive blocking `confirm()` dialogs | yes | F9, M5 |
| S10 | Irregular income UX synthesis | Domain synthesis / C–D | 2026-12 | summary | Fixed income-only budget checks fail irregular earners; support flexible spending targets / rolling baselines | yes | F5, M5 |
| S11 | [accessibility.build](https://accessibility.build/) / [highcharts.com](https://www.highcharts.com/) (WCAG chart accessibility) | Accessibility guide / B–C | 2026-12 | summary | Interactive SVG charts need descriptive `aria-label`/caption summaries and a toggleable HTML `<table>` fallback | yes | F12, F13, M4 |
| S12 | [uxdesign.cc](https://uxdesign.cc/) / [getfinny.app](https://getfinny.app/) (AI natural language quick-add) | UX practitioner / C | 2026-12 | summary | Low-friction natural-language entry keeps tracking consistent when feedback clearly states what happens next | yes | F4 |

**Gaps:** Web sources are search summaries rather than FinChat-specific analytics or user interviews.

---

## 4. Recommendations

### R1. Separate `nature === "transfer"` from Spending & Fix MTD + `TrendsView` Date Bounds (IMPROVE, F4–F6, F8, F10, F11, M1, M2 — Blocker)
- **What / user problem:**
  1. Dashboard Overview and `TrendsView` treat `t.type === "expense"` as spending even when `t.nature === "transfer"` (savings, emergency fund, FD, SIP), contradicting `/analysis` ([stats.ts](file:///c:/Users/karrt/.vscode/Budget/src/lib/analysis/stats.ts#L71-L84)) and distorting `Expenses`, `Savings Rate`, and `Period Spend`.
  2. Overview's `"vs last month"` compares month-to-date spend against *all* of last month (`lastMonthExpense`).
  3. `TrendsView` initializes `rangeStart` via `subDays(now, ...)` without `startOfDay(...)`, silently excluding transactions on the boundary day whose timestamps are at `00:00:00`.
- **Why on this page:** Fixes three silent math/integrity defects across the core Overview & Trends metrics ([page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L75-L125), [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L81-L93)).
- **How:**
  - Extract a small client-safe `isTransferTransaction(tx)` helper (reusing the exact `nature === "transfer"` + regex fallback from [stats.ts](file:///c:/Users/karrt/.vscode/Budget/src/lib/analysis/stats.ts#L71-L84), or moving `classifyTxNature` into a pure client-safe file without `firebase-admin`!).
  - Exclude transfers from `thisMonthExpense`, `lastMonthMtdExpense`, `topCategoriesThisMonth`, and `TrendsView` `expense` totals—while showing a clean `"Saved / Transferred: ₹..."` sub-caption when `transfersTotal > 0` (and keeping `Current Balance` clear about liquid balance vs. transfers!).
  - Compute `lastMonthMtdExpense` up to the same day-of-month (`min(todayDate, daysInLastMonth)`) and label `"vs same period last month"`.
  - Wrap `rangeStart` in `startOfDay(...)` in [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L81-L90), and clamp grouping options so `day` isn't offered on `All` (>120 days) and `month` isn't offered on `7D`.
- **Where:** `src/lib/transactions/nature.ts` [NEW, client-safe], `src/app/(app)/dashboard/page.tsx`, `src/components/dashboard/TrendsView.tsx`, `src/lib/analysis/stats.ts` (reuse helper).
- **Effort:** S | **Impact:** High | **Risks:** Users who previously saw transfers inside `Expenses` will notice lower, accurate spending totals; displaying `"Saved / Transferred"` nearby explains the difference transparently.

---

### R2. Add Loading Skeletons to Eliminate Zero-Balance Flash on Overview & Trends (MISSING, M3)
- **What / user problem:** When loading `/dashboard`, `Current Balance`, `This Month`, `Savings Rate`, and `TrendsView` KPI cards render `+₹0.00` / `0%` before Firestore returns data ([page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L338-L530), [TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L373-L415)).
- **Why on this page:** Eliminates the fintech "zero-balance flash" distrust trigger (S8).
- **How:** Use the existing `<Skeleton>` (`src/components/ui/skeleton.tsx`) or `animate-pulse motion-reduce:animate-none` placeholders matching the numeric typography dimensions inside the Balance hero, This Month card, Savings Rate, and Trends KPI strip whenever `isLoading` is true. Also handle query error state (`isError` from `useTransactions()`) with a Retry banner.
- **Where:** `src/app/(app)/dashboard/page.tsx`, `src/components/dashboard/TrendsView.tsx`.
- **Effort:** S | **Impact:** High | **Risks:** None; keeps exact layout height to prevent CLS.

---

### R3. Interactive Trends: Category Filter, Clickable Chart Drill-Down, & Accessible Table Toggle (IMPROVE / MISSING, F12–F14, M4)
- **What / user problem:** In `TrendsView`, users cannot filter trajectories by category, cannot click a spike bar or a `Category Spend Velocity` row to inspect the underlying transactions, and screen-reader/keyboard users cannot read the Recharts SVG values ([TrendsView.tsx](file:///c:/Users/karrt/.vscode/Budget/src/components/dashboard/TrendsView.tsx#L480-L831)).
- **Why on this page:** Turns `TrendsView` from passive charts into an actionable diagnostic tool (S5, S7, S11).
- **How:**
  - Add a `selectedCategory` filter pill/select in `TrendsView`'s control bar (and make rows in `Category Spend Velocity` clickable buttons that toggle `selectedCategory` with a visible `"Filtered: Food ✕"` reset pill!).
  - Make bars in the `Cashflow` `ComposedChart` clickable (`onClick` on `<Bar>` / chart state) to open a radix `<Sheet>` (`src/components/ui/sheet.tsx`) listing that bucket's transactions (`formatCurrency`, category, date, link to `/dashboard/entries`).
  - Clarify `Balance Curve` subtitle as `"Net change within selected period (starts at 0)"` and add a `"Show data table"` toggle (`aria-expanded`) rendering a semantic HTML `<table>` from `chartData` (S11).
- **Where:** `src/components/dashboard/TrendsView.tsx`.
- **Effort:** M | **Impact:** High | **Risks:** Keep mobile controls compact (horizontal pill bar) so controls don't push the main chart down on 375 px screens.

---

### R4. Replace Browser `confirm()` Delete with Undo-able Delete & Add Quick Budget Target Fallback (IMPROVE / MISSING, F5, F9, M5)
- **What / user problem:**
  1. Deleting an entry on Overview (`handleDelete` at [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L163-L172)) triggers a blocking browser `confirm()` dialog with no Undo option.
  2. When `thisMonthIncome === 0` (irregular earners or pre-payday), `This Month` shows `"Add income to track budget"` with an empty bar ([page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L471-L473)).
- **Why on this page:** Reduces friction on the primary transaction list while keeping mistakes reversible (S9), and makes Overview useful even before monthly income is logged (S10).
- **How:**
  - On Delete click, delete via `deleteMutation.mutateAsync(t)` and show an 8-second `toast.success("Transaction deleted", { action: { label: "Undo", onClick: () => addTransactionMutation.mutateAsync(...) } })` (matching `/chat`'s Undo pattern!).
  - Add an optional lightweight `"Monthly spend target"` (stored on `UserProfile` or `localStorage`/Firestore `users/{uid}.monthlyBudget`—ask user before schema change if Firestore!) so `This Month` can gauge spend against either `income` or `monthlyBudget` when income isn't logged yet.
- **Where:** `src/app/(app)/dashboard/page.tsx` (and optionally `src/contexts/AuthContext.tsx` / `src/types/index.ts` if persisted to profile).
- **Effort:** M | **Impact:** Medium | **Risks:** Recreating a deleted transaction via `useAddTransaction` creates a new Firestore doc ID (acceptable for personal ledger Undo; note `splits` are restored cleanly).

---

### R5. Bridge Overview/Trends to AI Analytics (`/analysis`), Mobile Export, & Split Preview (IMPROVE, F3, F9, M6)
- **What / user problem:** Mobile Overview hides `Export` (`hidden sm:flex` at [page.tsx](file:///c:/Users/karrt/.vscode/Budget/src/app/(app)/dashboard/page.tsx#L280)), `TrendsView` (`Est. 30-day run rate`) has no link to `/analysis` (AI Forecasts & Recurring Detection), and `Recent Transactions` `"Split"` badges don't preview the split summary.
- **Why on this page:** Connects Overview → Trends → AI Analytics into one cohesive flow across desktop and mobile (S4, S6).
- **How:**
  - Render a compact `Export` icon/link on mobile Overview utility row alongside the month pill.
  - Add a `"Deep AI Forecasts & Recurring Bills →"` link in `TrendsView` next to `Est. 30-day run rate` pointing to `/analysis`.
  - Show split count/net share tooltip or inline sub-label (`"Split w/ Alex"`) on split rows in `Recent Transactions`.
- **Where:** `src/app/(app)/dashboard/page.tsx`, `src/components/dashboard/TrendsView.tsx`.
- **Effort:** S | **Impact:** Medium | **Risks:** Minimal.

---

## 5. Priority Ranking

*Formula: `Score = (Impact × Reach × Confidence) ÷ Effort` (1–3 scale; Confidence `1.0` / `0.75` / `0.5`). Effort and reach are estimates without analytics.*

| Rank | Rec | Blocker? | Impact | Reach | Confidence | Effort | Score | Depends on |
|---|---|---|---|---|---|---|---|---|
| 1 | **R1.** Separate `transfer`s from spending, fix MTD pacing, & fix `TrendsView` `startOfDay` bug | **Yes** (Math accuracy & parity with `/analysis`) | 3 | 3 | 1.0 | 1 | **9.00** | — |
| 2 | **R2.** Loading skeletons on Overview & Trends KPIs (eliminate zero-balance flash) | No | 3 | 3 | 0.75 | 1 | **6.75** | — |
| 3 | **R5.** Bridge Trends → `/analysis`, mobile Export link, & split row details | No | 2 | 3 | 0.75 | 1 | **4.50** | — |
| 4 | **R3.** Trends category filter, clickable chart bar drill-down `<Sheet>`, & table toggle | No | 3 | 2 | 0.75 | 2 | **2.25** | R1 |
| 5 | **R4.** Undo-able transaction delete (replace `confirm()`) & optional monthly spend target | No | 2 | 2 | 0.75 | 2 | **1.50** | — |

### Top 5
1. **R1 — Accuracy & Date-Boundary Fixes (Blocker):** Exclude `nature === "transfer"` from spending on Overview & Trends (with a `"Saved / Transferred"` readout), compare MTD vs. same-day last month, and fix `startOfDay` on `TrendsView` `rangeStart`. *(Effort: S | Impact: High)*
2. **R2 — Eliminate Zero-Balance Flash:** Add structural loading skeletons (and error retry banner) to `Current Balance`, `This Month`, `Savings Rate`, and `TrendsView` KPI cards. *(Effort: S | Impact: High)*
3. **R5 — Flow Bridges & Mobile Parity:** Surface `Export` on mobile Overview, add an `/analysis` AI Forecast link from `TrendsView` run-rate footer, and show counterparty names on `Split` rows. *(Effort: S | Impact: Medium)*
4. **R3 — Interactive Trends Drill-Down & Chart A11y:** Add category filtering (clickable from `Category Spend Velocity`), bar-click transaction `<Sheet>` drill-down, period-change clarity on `Balance Curve`, and an accessible HTML `<table>` toggle. *(Effort: M | Impact: High)*
5. **R4 — Undo-able Delete & Flexible Monthly Target:** Replace browser `confirm()` with an 8s Undo toast and support an optional monthly spend target when monthly income isn't logged yet. *(Effort: M | Impact: Medium)*

---

## 6. Measuring Success

Treat these recommendations as hypotheses until verified with real usage.

| Rec | Hypothesis | Primary metric | Guardrail metric | Method | Events to add | Decision rule |
|---|---|---|---|---|---|---|
| R1 | Excluding transfers & fixing MTD pacing eliminates Overview vs. Analytics discrepancies | User trust / discrepancy bug reports; accuracy parity check | Transfer misclassification rate | Automated unit tests + 5-user comprehension check | `dashboard_transfer_summary_viewed` | Ship if unit tests confirm parity with `/analysis` `stats.ts` |
| R2 | Structural skeletons remove the `$0` flash during Firestore load | Perceived load satisfaction; early bounce rate | CLS `<= 0.1` | 5-user test + Core Web Vitals | — | Keep if CLS stays `<= 0.1` and zero `$0` flash occurs |
| R3 | Category filter + clickable chart bars increase Trends-to-Entries investigation | `% of Trends visits drilling into a category or bar` | Mobile chart viewport overflow / INP `<= 200ms` | Before/after event tracking | `trends_category_filtered`, `trends_bar_drilldown_opened`, `trends_table_toggled` | Keep if `>= 15%` of Trends sessions use drill-down/filter |
| R4 | Replacing `confirm()` with Undo toast speeds up cleanup safely | Transaction cleanup completion time; Undo recovery rate | Unrecovered accidental deletions | 5-user task test + event log | `dashboard_tx_deleted`, `dashboard_tx_undone` | Keep if Undo restores transactions cleanly with 0 data loss |
| R5 | Bridging Trends → `/analysis` and mobile Export increases feature discovery | `/analysis` click-through from Trends; mobile Export clicks | Overview clutter / bounce | Event tracking | `trends_to_analysis_click`, `overview_mobile_export_click` | Keep if click-through increases without hurting Overview CTA clicks |

---

## Not Verified
- Live browser rendering of `/dashboard?tab=overview` and `/dashboard?tab=trends` at 375 / 768 / 1280 px (requires Firebase authentication).
- Real usage analytics or click-through rates on existing Overview/Trends controls.
- Exact Recharts SVG keyboard focus behavior in the current installed Recharts version (`2.13.0`).
