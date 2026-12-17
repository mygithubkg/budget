# Page-type playbooks

Starting structures for common page types. They are defaults to reason from, not templates to paste: adapt to the site's audience, the research you do in Step 4, and the existing components. Each entry gives the page's job, a recommended section order, common failures, and metrics.

## Contents
1. Landing / home
2. Pricing
3. Product / detail page
4. Listing / search / catalog
5. Dashboard / app home
6. Sign-up, log-in, onboarding
7. Forms and checkout
8. Settings / account
9. Content: article, docs, blog
10. Error, 404, empty, success pages
11. Contact / about

---

## 1. Landing / home
**Job:** tell a new visitor what this is, why it's for them, and get one next step.
**Order:** value-proposition hero (headline, one-line support, primary CTA, supporting visual) → proof strip (real logos/numbers) → how it works in 3 steps → key benefits (3–6, each a short heading + line) → deeper proof (testimonials, case studies, demo) → pricing preview or secondary path → FAQ for objections → final CTA → footer.
**Failures:** vague hero ("Welcome to…"); two or three competing CTAs; stock imagery that says nothing; carousels hiding key content; feature lists without outcomes; proof that is generic or invented.
**Metrics:** CTA click-through, scroll depth to proof, bounce, sign-up conversion.

## 2. Pricing
**Job:** let a visitor pick a plan confidently.
**Order:** headline + billing toggle (if any, default to the one you want considered, state the saving honestly) → 2–4 plans with a marked recommended one → each plan: name, price, who it's for, 4–6 outcome-based features, one CTA → comparison table below (collapsible) → objections FAQ (cancel, refunds, data) → trust (security, guarantees, real customer logos).
**Failures:** hidden fees; feature tables with 40 rows up front; unlabeled differences between tiers; CTA labels identical on every plan with no guidance; hard-to-find cancellation (dark pattern).
**Metrics:** plan-selection rate, time on page, trial start, support questions about billing.

## 3. Product / detail page
**Job:** give enough confidence to take the action (buy, book, contact).
**Order:** title + key facts + primary media + price/availability + primary CTA (above the fold) → highlights → full details (progressive disclosure) → social proof/reviews → related items → FAQ/returns/shipping.
**Failures:** CTA below the fold on mobile; media gallery with no zoom; specs as a wall of text; unclear stock/shipping cost until the last step; unrelated recommendations.
**Metrics:** add-to-cart / action rate, return-to-search rate.

## 4. Listing / search / catalog
**Job:** help a user find and compare quickly.
**Order:** search + filters (visible, removable chips) → sort → result cards with consistent anatomy → pagination or "load more" that preserves position → helpful no-results state.
**Failures:** filters hidden on mobile with no count; lost scroll position on back; inconsistent card heights; no results with no way out; infinite scroll with unreachable footer.
**Metrics:** search-to-click rate, zero-result rate, filter usage.

## 5. Dashboard / app home
**Job:** show status and the next best action at a glance.
**Order:** key summary (3–5 KPIs, with deltas and time range) → the primary task/action → recent activity or items needing attention → secondary charts/tables → shortcuts. Personalize by role if roles exist.
**Failures:** every widget the same size and weight; charts without titles/units/time range; no empty state for new accounts; data tables with no sort/filter; alerts that never clear.
**Metrics:** time to first action, return frequency, feature adoption.

## 6. Sign-up, log-in, onboarding
**Job:** get the visitor to their first value fast.
**Order:** minimal sign-up (email or social SSO, no verification wall before value) → one question at a time if personalization needs it (skippable) → straight into a pre-populated or guided first task → checklist for the next 2–3 steps → celebrate the first success honestly.
**Failures:** long forms; forced email verification before any value; tours that block the UI; no way to skip; password rules that aren't shown until after failure; CAPTCHA puzzles as the only path.
**Metrics:** sign-up completion, time-to-first-value, activation rate, D1/D7 retention.

## 7. Forms and checkout
**Job:** collect only what's needed and finish.
**Rules:** one column; every field justified; labels above fields; optional fields marked; inline validation after blur; helpful, adaptive error messages; autofill/autocomplete attributes; guest path first; show order summary and costs early; progress indicator for multi-step; payment form that auto-formats; save account creation for after purchase.
**Failures:** 15+ fields; multi-column layouts; clearing fields on error; surprise costs; forced account; unlabeled icons; CAPTCHAs with high failure rate.
**Metrics:** completion rate, error rate per field, time to complete, drop-off per step.

## 8. Settings / account
**Job:** let people control the product without fear.
**Order:** grouped sections with clear headings → changes saved or explicitly saved with feedback → destructive actions separated with confirmation and undo where possible → easy data export and delete → visible plan/billing/cancel path.
**Failures:** flat list of 50 toggles; no save feedback; cancellation hidden or requiring a call.
**Metrics:** support tickets for settings, successful self-service rate.

## 9. Content: article, docs, blog
**Job:** be read and understood.
**Rules:** 45–75 characters per line; clear H2/H3 outline; summary or key takeaways at the top; table of contents on long pages; code/callouts styled consistently; images with captions and alt; related reading at the end; reading time optional.
**Failures:** wall of text; ads between paragraphs; no headings; tiny fonts; sticky elements covering text.
**Metrics:** scroll depth, time on page, next-article click rate.

## 10. Error, 404, empty, success pages
**Job:** keep people moving when things go wrong or finish.
**Rules:** say what happened in plain language; offer a next step (search, home, retry, contact); keep branding and navigation; empty states explain why it's empty and give one primary action; success pages state what happens next and offer the next best step.
**Failures:** blank white page; stack traces; "Oops!" with no help; success page that dead-ends.
**Metrics:** recovery rate, empty→populated transition.

## 11. Contact / about
**Job:** establish real-world presence and make contact easy.
**Rules:** real people, address/hours where relevant; the simplest contact route first; form with few fields and a stated response time; no fake team photos or invented numbers.
**Metrics:** contact completion, response-time satisfaction.
