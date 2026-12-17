# Audit checklist

Use this during Step 3. For each item, mark **Pass / Fail / N/A / Can't tell**, and for every Fail record: *what you saw (file:line or screenshot) → why it matters → proposed fix → impact (H/M/L) → effort (S/M/L)*.

"Can't tell" is a legitimate answer when you haven't rendered the page; list those separately so the user knows what is unverified.

**Severity guide**
- **Blocker**: prevents the primary task or excludes users (inaccessible primary action, broken layout on mobile, error with no recovery).
- **Major**: slows or confuses many users (unclear primary action, wall of text, 12+ form fields).
- **Minor**: polish and consistency.

## Contents
1. First impression
2. Hierarchy and scanning
3. Cognitive load and choice
4. Components and consistency
5. Content and microcopy
6. Interaction, forms and feedback
7. Trust and credibility
8. Perceived performance
9. Accessibility
10. Mobile and responsive
11. Retention readiness
12. Scoring and prioritizing

---

## 1. First impression (5-second test)

Imagine a first-time visitor who sees the top screenful for five seconds.

- [ ] Can they say **what this is** (category + value) without scrolling or hovering?
- [ ] Can they say **who it's for**?
- [ ] Is there **one obvious primary action**, visually dominant, with a verb label?
- [ ] Does it **look like** the kind of site it is (prototypical for its category)?
- [ ] Is visual complexity **low** at first glance (few colors/fonts, generous space, one focal point)?
- [ ] No auto-playing carousel, modal, cookie wall or popup covering the first view beyond what the law requires?
- [ ] Image or video supports the message instead of decorating (stock filler fails this)?

## 2. Hierarchy and scanning

- [ ] Exactly one H1; H2/H3 nest logically; headings alone tell the page's story (layer-cake test: read only the headings).
- [ ] Size, weight, color and space create a clear order: 1 focal point → 2–3 secondary → everything else.
- [ ] Key content and primary action sit in the top two screenfuls.
- [ ] Paragraphs ≤ ~5 lines; lists/bullets for parallel items; first words of headings and bullets carry the meaning.
- [ ] Related items are grouped by proximity/containers; unrelated items are visibly separated.
- [ ] Alignment is consistent (a strong left edge in LTR layouts; mirrored in RTL).
- [ ] No "wall of text" without formatting (F-pattern risk).

## 3. Cognitive load and choice

- [ ] Number of competing actions per screen is minimal; secondary actions are visually quieter than primary.
- [ ] Navigation has a manageable number of top-level items (aim to keep it chunked; use grouping/progressive disclosure beyond ~7±2).
- [ ] Defaults are set to the common choice; "recommended" option is marked where choices exist (pricing tiers, plans).
- [ ] Advanced or rare options are tucked behind progressive disclosure (accordion, "More options").
- [ ] Information the user needs later in a flow is visible or retrievable; they aren't asked to remember it (recognition over recall).
- [ ] No more than ~4 colors and ~2 type families in active use on the page (heuristic).

## 4. Components and consistency

- [ ] Each content type uses the right component (see `component-patterns.md`): comparison → table/cards; sequential steps → stepper; parallel peer content → tabs; supplemental Q&A → accordion; entities → cards with consistent anatomy.
- [ ] Same thing looks and behaves the same everywhere (buttons, inputs, links, cards, icons).
- [ ] Card anatomy is consistent: media → title → meta → action, same padding, radius, elevation, hover.
- [ ] Missing components identified: empty state, loading skeleton, error state, toast/inline confirmation, breadcrumb, search, pagination or infinite scroll with position memory, FAQ, social proof, secondary CTA, footer links.
- [ ] Icon usage: icons paired with labels unless universally understood.
- [ ] No component styled with hard-coded values that bypass tokens.

## 5. Content and microcopy

- [ ] Plain language; no internal jargon; labels match the user's vocabulary.
- [ ] Buttons describe the outcome ("Create account", "Download report"), not "Submit" or "Click here".
- [ ] Headings state benefits or answers, not just topics.
- [ ] Error messages say what happened, why, and how to fix it, with no error codes.
- [ ] Prices, deadlines, data collection and consequences are stated where the decision is made.
- [ ] Consistent voice and tense across the page.
- [ ] No lorem ipsum, TODOs, placeholder names or broken images.

## 6. Interaction, forms and feedback

- [ ] Every action gets immediate feedback (pressed state, spinner, toast, inline confirmation).
- [ ] Destructive actions are confirmable or undoable.
- [ ] Forms: each field justified; optional fields marked; labels visible (not placeholder-only); correct input types and `autocomplete` attributes; inline validation after the user finishes a field; errors summarized and focused; data retained after an error.
- [ ] Single-column forms; logical tab order; Enter submits.
- [ ] Multi-step flows show progress and allow going back without data loss.
- [ ] Don't ask for the same information twice (WCAG 3.3.7 Redundant Entry).
- [ ] Auth: no cognitive-function tests as the only path (WCAG 3.3.8); allow password managers and paste.
- [ ] Hover-only interactions have touch/keyboard equivalents.

## 7. Trust and credibility

- [ ] No typos, broken links, 404 assets or stale dates.
- [ ] Real contact path, company identity, policies linked where relevant (privacy, terms, refund).
- [ ] Claims have evidence nearby (numbers with source/date, named testimonials, logos that are real).
- [ ] Sensitive requests (phone, ID, payment) explain why and show reassurance at the point of request.
- [ ] Ads/popups don't masquerade as content.
- [ ] Brand consistency: logo, colors, voice match the rest of the site.

## 8. Perceived performance

- [ ] LCP element is identifiable and optimized (right-sized image, preload, no lazy-loading above the fold).
- [ ] Images and embeds have width/height or aspect-ratio (prevents layout shift, CLS ≤ 0.1).
- [ ] Fonts: `font-display: swap` (or optional), limited weights, system fallback stack defined.
- [ ] Heavy JS or third-party scripts deferred; no long main-thread tasks on interaction (INP ≤ 200 ms).
- [ ] Loading feedback matches duration: none < ~1 s, skeleton/spinner 1–10 s, determinate progress > 10 s.
- [ ] Data-driven sections have loading, empty and error states.
- [ ] Animations use transform/opacity; respect `prefers-reduced-motion`.

## 9. Accessibility (WCAG 2.2 AA floor)

- [ ] Text contrast ≥ 4.5:1 (≥ 3:1 for ≥ 24 px or ≥ 18.66 px bold); UI components and icons ≥ 3:1. Verify numerically.
- [ ] Visible focus on every interactive element; never `outline: none` without a replacement; focus not hidden behind sticky UI (2.4.11).
- [ ] Everything works with keyboard alone; logical order; skip link on content-heavy pages.
- [ ] Semantic HTML: real `<button>`, `<a>`, `<label>`, landmarks (`header`, `nav`, `main`, `footer`); no clickable `<div>`.
- [ ] Images have meaningful `alt` (or empty `alt=""` if decorative); icon-only buttons have accessible names.
- [ ] Page language set (`lang`); zoom not disabled (`user-scalable=no` is a fail); reflow at 320 CSS px without horizontal scroll.
- [ ] Color is never the only signal (errors, status, charts).
- [ ] Target size ≥ 24×24 CSS px (AA), ≥ 44×44 where practical on touch.
- [ ] Drag interactions have a single-pointer alternative (2.5.7).
- [ ] Motion can be reduced; no flashing; auto-playing media can be paused.
- [ ] Automated tools miss much of this: note which checks were manual.

## 10. Mobile and responsive

- [ ] No horizontal scroll at 320–375 px; tables and code scroll inside their own container.
- [ ] Body text ≥ 16 px; line length ~45–75 characters; line-height ≈ 1.5.
- [ ] Primary action reachable by thumb (lower area) or sticky when it helps; sticky bars don't cover focus or content.
- [ ] Touch targets ≥ 44 px with ≥ 8 px spacing.
- [ ] Right keyboard for each input (`inputmode`, `type`).
- [ ] Layout reflows meaningfully (not just shrinks); important content isn't hidden on small screens.
- [ ] Safe-area insets respected on notched phones.

## 11. Retention readiness

Retention isn't a UI element; it follows from value delivered. Check that the page supports it:

- [ ] Time-to-first-value is short and the path to it is obvious.
- [ ] Progress is saved; returning users land where they left off.
- [ ] Empty states guide the first action instead of dead-ending.
- [ ] Next step is always clear after completing something (confirmation → what next).
- [ ] Reasons to return are honest and user-controlled (opt-in notifications, saved items, shareable results).
- [ ] No dark patterns (see `retention-and-ethics.md`).

## 12. Scoring and prioritizing

Rate each lens 0–3 (0 = harmful, 1 = weak, 2 = adequate, 3 = strong), with the evidence behind the number. A lens scoring 0–1 is a candidate for the top-5.

Priority score for each fix: **Impact (1–3) × Reach (1–3: share of visitors affected) ÷ Effort (1–3)**. Order the top-5 by this, but override for blockers and accessibility failures, which go first regardless.

Group fixes into: **Do now** (high score, small), **Do next** (high impact, larger), **Consider** (polish), **Skip** (explicitly rejected, with a reason).
