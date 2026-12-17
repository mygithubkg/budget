# Page Design Plan: {{Page name}}

**Route / files:** {{route}} — {{files}}
**Date:** {{date}} **Review type:** {{Rendered at 375/768/1280 px | Code-read only}}
**Reviewer notes on limits:** {{what could not be verified, e.g. no analytics, no user testing}}

## 1. Summary (read this first)

**Verdict:** {{one or two sentences: what works, what costs the most}}

**Top 5 changes** (ordered by impact × reach ÷ effort; blockers first)

| # | Change | Why (evidence) | Impact | Effort |
|---|---|---|---|---|
| 1 | | | H/M/L | S/M/L |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |

## 2. Page job

- **User job:**
- **Business job:**
- **Audience / devices:**
- **Primary action (exactly one):**

## 3. Existing site theme (from `docs/ux/design-system-snapshot.md`)

{{3–4 sentence plain-language description}}

| Role | Token / value | Contrast | Used on this page as |
|---|---|---|---|
| Background | | | |
| Surface | | | |
| Text / muted | | | |
| Primary action | | | |
| Accent | | | |
| Status colors | | | |

Gaps in the theme: {{e.g. no success/warning token}}. Proposed additions: {{derived values, or "none"}}.

## 4. Current layout map

{{Ordered list top → bottom: section, purpose, components, user action}}

## 5. Diagnosis

| Lens | Score 0–3 | Key observations (file:line or screenshot) |
|---|---|---|
| First impression | | |
| Hierarchy & scanning | | |
| Cognitive load & choice | | |
| Components & consistency | | |
| Content & microcopy | | |
| Interaction & feedback | | |
| Trust & credibility | | |
| Perceived performance | | |
| Accessibility | | |
| Mobile & responsive | | |
| Retention readiness | | |

Blockers: {{list or "none"}}

## 6. Research log

| Query / source | URL | What it says (own words) | Adopted? |
|---|---|---|---|
| | | | |

Conflicting guidance and how it was resolved: {{...}}

## 7. Proposed design

### 7.1 New layout (top → bottom)

```
[Header]
[Hero: headline / support line / PRIMARY CTA | visual]
[Proof strip]
...
[Footer]
```

Rationale for the order: {{...}}

### 7.2 Components

| Component | Add / Change / Remove | Problem it solves | Implemented with | States |
|---|---|---|---|---|
| | | | | |

### 7.3 Color, type and spacing application

- Backgrounds / surfaces:
- Text:
- Primary action (the only accent-colored control in the first view):
- Secondary actions:
- Status colors:
- Type scale and line length:
- Spacing rhythm:
- Dark mode: {{notes}}

### 7.4 Content and microcopy changes

{{headline, CTA labels, error messages — as before → after}}

### 7.5 States and edge cases

Loading / empty / error / success / long text / no image / 0 and many items: {{...}}

### 7.6 Accessibility and performance targets

WCAG 2.2 AA items to meet; LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1; 44 px comfortable touch targets.

### 7.7 Retention levers used (and none of the forbidden patterns)

{{which ethical levers apply; confirm no dark patterns}}

### 7.8 Needs real content from the owner

{{testimonials, logos, numbers, photography — placeholders flagged}}

## 8. Implementation plan

| Step | Files | Notes / risks |
|---|---|---|
| 1 | | |

Out of scope / intentionally not changed:

## 9. Measurement

- **Primary metric:**
- **Supporting metrics:**
- **Guardrail:**
- **How to test:** {{A/B | before/after | 5-user usability test}}
- **Expected effect (hypothesis, not a guarantee):**

## 10. Next page

{{Suggested next page and why}}
