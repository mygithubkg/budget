# Scoring

## Step A: verdict for each feature
Ask in order.

1. Is it legally, security or accessibility required? Then KEEP or IMPROVE.
2. Present in code? If no, go to 5.
3. Does it serve a stated user goal or the page's business goal? If no, EXTRA. EXTRA needs a positive reason (distracts from the primary action, duplicates another feature, serves another journey stage, costs load time or maintenance). "No research found about it" is not a reason; mark it KEEP (unverified).
4. Does it work and meet expectations? Check behavior, states, discoverability, mobile and accessibility. Yes: KEEP. No: IMPROVE. A feature that is dead, stubbed or flagged off is reported as such, not counted as working.
5. Not present: it is MISSING only if ALL are true: (a) evidence that users expect it or competitors offer it, (b) it fits the page's role and journey stage, (c) its value plausibly outweighs added clutter and cost. Otherwise list it under rejected ideas.

## Step B: score every IMPROVE, EXTRA and MISSING item

| Factor | 3 | 2 | 1 |
|---|---|---|---|
| Impact on user or business goal | high: affects completing the primary action | medium: noticeable friction or value | low: nice to have |
| Reach | most visitors | a sizeable segment | a few, or edge cases |
| Effort | large: new backend, data model or third party (more than a week) | medium: several components or an API change (days) | small: local change (a day or less) |

Confidence: **1.0** = defect seen in code, or A/B-grade evidence plus a second source; **0.75** = one A/B source or several independent C sources; **0.5** = D sources, snippets or judgment only.

**Score = Impact x Reach x Confidence / Effort**

Effort and reach are estimates without analytics; say so.

## Step C: rank
1. **Blockers first**: the primary action is broken or impossible, data loss, security or privacy exposure, legal or accessibility barrier that stops use.
2. Then by score, highest first. Break ties with lower effort.
3. Note dependencies: if item X needs item Y, Y goes first.

Scores are a sorting aid. If the order looks wrong, explain the override instead of bending the numbers.
