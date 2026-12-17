# Component patterns: what fits which problem

Use this in Step 5 to decide which components to add, change or remove. For every component you propose, state the **problem it solves**, **where it goes**, **what existing component or library primitive implements it**, and **its states** (default, hover, focus, active, disabled, loading, empty, error).

**Rule of thumb:** a component earns its place by solving an observed problem. If you can't point to the problem, don't add it.

## Contents
1. Cards
2. Navigation and wayfinding
3. Calls to action
4. Content organization (tabs, accordion, stepper, table)
5. Social proof and trust
6. Feedback and status
7. Forms and inputs
8. Data display
9. Overlays (modal, drawer, popover, toast)
10. Page chrome (header, footer, sticky bars)
11. Missing-component finder

---

## 1. Cards
**Use for:** a set of comparable entities (products, articles, team members, plans, projects) that users scan and choose between.
**Anatomy (keep identical across the set):** media (optional, fixed aspect ratio) → title (one or two lines max) → key meta (price, date, category, status) → one action; whole card clickable only if there is a single destination.
**Do:** consistent height via grid; a clear hover/focus state; truncate with intent; show the most decision-relevant fact in the first line.
**Don't:** nest cards in cards; mix card styles in one grid; put 3 equal-weight buttons in a card; use cards for long-form text or dense tabular data (use a table or list).
**Variants:** horizontal card for lists, feature card (icon + heading + one line), stat card (number + label + delta), testimonial card, pricing card (plan comparison).

## 2. Navigation and wayfinding
- **Top nav** for 4–7 primary destinations; **sidebar** for apps with many sections; **bottom tab bar** on mobile apps for 3–5 top-level destinations.
- **Breadcrumbs** for deep hierarchies; **search** where content volume warrants it; **current location** clearly marked.
- **Mega-menus** only with clear grouping and keyboard support.
- Keep conventions (logo top-left links home; account/cart top-right).

## 3. Calls to action
- **One primary CTA per view**, one accent color reserved for it. Secondary actions use a quieter style (outline/ghost/link).
- Labels are verbs describing the outcome. Support text near the CTA can remove risk ("No credit card required" — only if true).
- Repeat the CTA after proof sections on long pages; sticky mobile CTA only when it doesn't cover content or focus.

## 4. Content organization
| Component | Use when | Avoid when |
|---|---|---|
| **Tabs** | 2–5 peer views of the same object; users need one at a time | Content users need to compare side-by-side or must all read; many tabs; mobile with long labels |
| **Accordion** | FAQs, optional details, long reference content; progressive disclosure | Primary content that most users need; critical information (don't hide it) |
| **Stepper / progress** | Multi-step flows with a known sequence | Short forms; unknown length |
| **Table** | Comparing many attributes across items; sortable data | Mobile without a strategy (scroll container, card transform), 2-column data |
| **Carousel** | Rarely. Browsing sets of visually similar items where users expect swiping | Hero messages, key content, auto-rotating anything |
| **Timeline** | Chronological narrative or process | Non-sequential content |
| **Comparison grid** | Plans/products with 3–4 options | More than 4 without filtering |

## 5. Social proof and trust
- **Types:** customer logos, named testimonials with specifics, ratings/reviews, usage numbers, case studies, certifications/security badges, media mentions, expert endorsements.
- **Rules:** real, specific and recent. Show the outcome in the quote. Put proof where the doubt arises (near pricing, sign-up, checkout).
- **Never fabricate.** If real proof doesn't exist, use an explicit placeholder in the plan and tell the user it needs real content; do not ship invented names, counts or logos.
- Also trust-building: clear pricing, return/cancel policy links, security notes at payment, contact details, "last updated" dates.

## 6. Feedback and status
- **Loading:** none under ~1 s; skeleton that mirrors the layout or spinner for 1–10 s; determinate progress above 10 s. Delay indicators ~300–500 ms to avoid flicker.
- **Empty state:** why it's empty + one primary action + optional example/template. Distinguish first-use, no-results, and cleared states.
- **Error state:** what happened, why, how to fix; keep user input; offer retry.
- **Success:** inline confirmation or toast; say what happens next; allow undo when feasible.
- **Toasts:** short, non-blocking, auto-dismiss only when the content isn't critical; never the only record of an important error (accessibility).
- **Notifications/badges:** only for things the user cares about; opt-in and user-controllable.

## 7. Forms and inputs
- Visible labels above fields; helper text for format; required/optional marked; correct `type`, `inputmode`, `autocomplete`.
- Segmented control or radios for 2–5 mutually exclusive options visible at once; select/combobox for long lists; checkboxes for multi-select; toggle for immediate on/off settings.
- Date pickers that also accept typing; masks that don't fight the user; password fields with show/hide and visible rules.
- Primary button at the end of the form; destructive actions visually distinct and separated.

## 8. Data display
- **KPI/stat card:** number, label, trend, time range.
- **Charts:** title, units, legend only if needed, direct labels preferred, colorblind-safe palette, don't encode with color alone, start bars at zero.
- **Lists vs tables vs cards:** list for scan-and-act, table for compare-and-sort, cards for browse-and-choose.
- **Pagination vs infinite scroll:** pagination for goal-directed tasks and footers; infinite scroll for casual browsing with position memory.

## 9. Overlays
- **Modal:** only for focused, interruptive decisions; trap focus, close on Esc, restore focus on close; never for content that could be a page.
- **Drawer/sheet:** secondary tasks that keep context (filters on mobile, quick edit).
- **Popover/tooltip:** supplemental, non-critical hints; must work with keyboard/touch.
- **Cookie/consent banners:** comply with law, give equal-weight accept/reject choices, don't cover focus or key actions.

## 10. Page chrome
- **Header:** logo, 4–7 nav items, one primary CTA, account/search; sticky only if it's slim and doesn't cover anchors/focus.
- **Footer:** secondary navigation, legal, contact, social; a good place for trust information.
- **Sticky bars:** one at a time; account for safe areas on mobile.

## 11. Missing-component finder
Walk the page and ask:
1. What happens when there's **no data**? → empty state.
2. What happens while it **loads**? → skeleton/spinner.
3. What happens when it **fails**? → error with recovery.
4. What happens after the user **acts**? → confirmation + next step.
5. Where does a **doubtful visitor** get reassurance? → proof/FAQ/policy.
6. How does a **lost user** find their way? → breadcrumbs/search/nav.
7. How does a **returning user** resume? → saved state, recent items.
8. What does a **keyboard or screen-reader user** get? → skip link, labels, focus states.
9. What does the page look like with **long text, no image, 0 or 1000 items**? → design for extremes.
