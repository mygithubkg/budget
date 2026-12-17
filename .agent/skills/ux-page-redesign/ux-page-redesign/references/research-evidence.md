# Research evidence behind the audit

This file summarizes the studies, standards and frameworks the skill relies on, in my own words, with a confidence rating so you know how hard to lean on each. Compiled from a targeted web research pass (Dec 2026) over primary sources and respected secondary sources. It is **not** an exhaustive literature review; when a finding matters to a decision, re-check it with a fresh search and cite what you find.

**Confidence key**
- **Strong**: replicated, large-sample, or an official standard.
- **Moderate**: solid but narrower, older, vendor-run, or context-dependent.
- **Heuristic**: useful rule of thumb with weak or mixed empirical backing. Use as a starting point, never as justification on its own.

## Contents
1. First impressions and aesthetics
2. How people read and scan
3. Cognitive load and choice
4. Usability heuristics
5. Speed and feedback
6. Accessibility standards
7. Forms and checkout
8. Trust and credibility
9. Behavior and retention frameworks
10. Dark patterns
11. Color, type and layout heuristics
12. Empty states and onboarding
13. Gaps and cautions

---

## 1. First impressions and aesthetics

- **Visual appeal is judged in about 50 ms and the judgment is stable.** Lindgaard et al. showed people rate a page's appeal after 50 ms exposure, and those ratings correlate highly with ratings after longer viewing. *Strong.* Source: Lindgaard, Fernandes, Dudek, Brown (2006), *Behaviour & Information Technology* — https://tandfonline.com/doi/abs/10.1080/01449290500330448 ; coverage in Nature News — https://www.nature.com/news/2006/060109/full/news060109-13.html
- **Simple and familiar beats complex and novel at first glance.** Tuch et al. found visual complexity and prototypicality (how typical a design looks for its category) both shape aesthetic judgments within 17–50 ms; high complexity lowers perceived beauty even when familiar. *Moderate–Strong.* Source: Google Research summary — https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/
- **Implication:** the first screen should be low in visual complexity and look like the type of page it is. Save novelty for details after the visitor is committed.
- **Aesthetic–usability effect:** attractive interfaces are perceived as more usable and credible, and visitors forgive minor faults. Lindgaard's work links visual appeal to perceived usability and satisfaction. *Moderate.* It cuts both ways: an ugly page is assumed to be hard to use. NN/g also warns that more than about 4 colors and 2 fonts can create a "rainbow effect" that hurts first impressions (*Heuristic* on the exact numbers) — https://nngroup.com/articles/first-impressions-human-automaticity/

## 2. How people read and scan

- **F-pattern is the default when text is unformatted.** Eyetracking of 232+ users (2006), re-confirmed in later studies including mobile: fixations concentrate on the top and left of the content area. NN/g stresses it is a *failure mode* caused by walls of text, not a layout to design toward. *Strong.* Source: https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/
- **Layer-cake pattern is the most effective scanning pattern**: users jump from heading to heading, dipping into body text. You earn it with real headings, subheadings, bullets and information-carrying first words. *Strong (eyetracking).* Source: https://nngroup.com/articles/text-scanning-patterns-eyetracking/
- **Right-to-left languages mirror the F.** Relevant if the site ships Arabic, Hebrew, Urdu etc.
- **Attention falls sharply down the page.** 2018 NN/g eyetracking: about 57% of viewing time above the fold, about 74% in the first two screenfuls, with a steep drop after the fold. Earlier (2010) it was 80% above the fold; long pages are now normal, but attention still decays. Users scroll when there's a reason. *Strong.* Sources: https://www.nngroup.com/articles/scrolling-and-attention/ ; https://nngroup.com/articles/page-fold-manifesto
- **Implication:** primary message and primary action in the first screenful; each later section must justify itself with a scannable heading.

## 3. Cognitive load and choice

- **Short-term memory is limited; chunk content and reduce extraneous load.** NN/g summaries of Miller/Sweller lines of work. *Strong (cognitive psychology), applied loosely to UI.* — https://nngroup.com/articles/psychology-study-guide
- **Hick's Law:** decision time grows (logarithmically) with the number and complexity of choices. Remedies: chunking, progressive disclosure, smart defaults, filtering, highlighting a recommended option. Doesn't apply to experts with learned shortcuts or when options differ greatly in salience. *Moderate (lab-derived; real UIs are messier).*
- **Fitts's Law:** large, near targets are faster and more accurate to hit. Basis for big primary buttons and thumb-zone placement. *Strong (motor control).*
- **Gestalt principles (proximity, figure/ground, continuation, common fate):** how grouping and spacing communicate structure without extra borders. *Strong (perception), practical use is craft.*
- **Jakob's Law:** people spend most of their time on other sites, so they expect yours to work like those. Prefer conventions (logo top-left links home, cart icon top-right, search where expected). *Moderate (well-supported observation).*

## 4. Usability heuristics (NN/g, Nielsen & Molich)

Ten heuristics distilled from a factor analysis of 249 usability problems (Nielsen, 1994) and still the standard framework for expert review: visibility of system status; match with the real world; user control and freedom; consistency and standards; error prevention; recognition over recall; flexibility and efficiency; aesthetic and minimalist design; help users recognize, diagnose and recover from errors; help and documentation. *Strong as a review framework (heuristic evaluation finds real problems cheaply); it doesn't prove a redesign will convert better.* Source: https://www.nngroup.com/articles/ten-usability-heuristics/

## 5. Speed and feedback

- **Three response-time limits** (Miller 1968, popularized by Nielsen): ~0.1 s feels instantaneous; ~1 s keeps flow of thought; ~10 s is the limit of attention, after which people task-switch. Show nothing under about 1 s, a spinner or skeleton for roughly 1–10 s, and a percent-done indicator with a time estimate beyond 10 s. *Strong (long-standing human factors).* Sources: https://www.nngroup.com/articles/website-response-times/ ; https://www.nngroup.com/alertbox/timeframes.html
- **Core Web Vitals "good" thresholds at the 75th percentile:** LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1; "poor" at > 4 s, > 500 ms, > 0.25. *Strong (official, field-data derived).* Source: https://web.dev/articles/defining-core-web-vitals-thresholds
- **Skeleton screens: the benefit is layout stability, not guaranteed perceived speed.** Studies conflict on whether skeletons feel faster than spinners; first-time visitors in one study found content faster with a spinner. Use skeletons that mirror the real layout and show a delayed indicator (300–500 ms) so quick loads show none. *Moderate/contested.* Source discussion: https://builder.aws.com/content/3M2CqltW6KlyigfOOolCKaohj0D/stop-treating-a-spinner-as-a-default-design-loading-feedback-by-how-long-the-wait-is
- **Speed affects conversion.** NN/g reports that shaving small amounts of response time lifts conversion and that very slow pages lose a large share of less-committed visitors. Treat specific percentages quoted online as anecdotal. *Moderate.*

## 6. Accessibility standards (WCAG 2.2, W3C Recommendation, 5 Oct 2023)

- Text contrast ≥ 4.5:1 (3:1 for large text) — SC 1.4.3, AA. UI components and graphical objects ≥ 3:1 — SC 1.4.11, AA. *Strong (standard).*
- **Target Size (Minimum) SC 2.5.8, AA:** pointer targets at least 24×24 CSS px (with exceptions). The enhanced 44×44 px (SC 2.5.5) is AAA — treat 44 px as the comfortable design goal on touch. NN/g's own guidance is about 1 cm × 1 cm. *Strong (standard); 44 px is a convention.*
- **Focus Not Obscured (Minimum) SC 2.4.11, AA:** a focused element must not be entirely hidden by sticky headers, cookie bars, etc. **Focus Appearance SC 2.4.13 is AAA:** at least 2 CSS px perimeter and 3:1 contrast between focused and unfocused states — a good target even though it's AAA.
- Other new AA/A items in 2.2: Dragging Movements (provide a non-drag alternative), Consistent Help, Redundant Entry (don't make users retype), Accessible Authentication (don't require puzzles/memorized transcription).
- Automated scanners catch only part of this; the new 2.2 criteria especially need manual checks. Source: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/ ; https://dev.to/grimicorn/wcag-22-what-frontend-developers-actually-need-to-fix-37do

## 7. Forms and checkout (Baymard Institute)

- Global average cart abandonment tracked by Baymard is about 70%. *Moderate (aggregated, many sources, definitions vary).* — https://baymard.com/research/checkout-usability
- Baymard reports the average checkout shows about 11 form fields and that a meaningful share of users abandon because checkout feels too long or complex; their testing suggests many sites could remove a large fraction of fields. *Moderate (vendor research, large qualitative testing, but conversion-lift figures are their estimates).* — https://baymard.com/blog/checkout-form-fields
- Repeatedly useful findings from their article library: mark both required and optional fields; explain why sensitive fields (e.g. phone) are requested; inline validation done right; adaptive error messages; auto-format card numbers; don't clear sensitive fields after an error; prominent guest checkout; save account creation for after the order. *Moderate.* — https://baymard.com/checkout-usability/articles
- **Implication:** every field must justify its existence; pre-fill or detect what you can; avoid multi-column forms.

## 8. Trust and credibility

- **Stanford Web Credibility Project** (B.J. Fogg and colleagues; ~4,500+ participants across studies, 10 guidelines): visible real-world presence, easy contact, professional look, and above all *no errors* — typos and broken links hurt credibility more than people expect; keep the site up to date. *Moderate (self-report + experiments, early-2000s, but consistent with later work).* — https://credibility.stanford.edu/guidelines
- **Social proof** (data, testimonials, reviews, logos, trust icons) appears across strong onboarding experiences in a review of 150+ products. *Heuristic/Moderate.* It only works when it is real and specific. — https://productled.com/ (user onboarding analysis)
- **Implication:** fix errors and placeholders before adding persuasion; never fabricate proof.

## 9. Behavior and retention frameworks

- **Fogg Behavior Model (B = MAP):** behavior happens when motivation, ability and a prompt coincide; motivation fluctuates, so reduce friction (ability) first and time prompts to context. *Moderate: influential, widely applied, but a conceptual model more than a measured law.*
- **Hook Model (trigger → action → variable reward → investment):** popular for habit design. Practitioner-friendly, but empirical evidence for it in real long-term products is thin — an academic thesis on personal-informatics apps notes that little empirical evidence exists on how these models perform in long-term products. *Heuristic.* Source note: https://repositum.tuwien.at/handle/20.500.12708/224558
- **Retention is earned after the first session:** retention work centers on time-to-first-value, an identified "activation" behavior, and cohort retention curves (D1/D7/D30), not on interface polish alone. *Moderate (industry consensus).*
- **Use these models to diagnose** ("is it motivation, ability, or prompt?") **not to manufacture compulsion.**

## 10. Dark patterns

- Mathur et al. crawled ~11K shopping sites (~53K product pages): 1,818 dark-pattern instances across 15 types on ~11.1% of sites, more on popular sites, 183 sites with deceptive messages, often via third-party plugins. *Strong (large-scale measurement).* — https://arxiv.org/abs/1907.07032
- Luguri & Strahilevitz ran experiments with census-weighted samples: dark patterns increased unwanted sign-ups, and **aggressive ones generated consumer backlash** while mild ones didn't. Many appear to violate consumer-protection law. *Strong (experimental).* — https://academic.oup.com/jla/article/13/1/43/6180579
- **Implication:** manipulative retention tactics are ethically wrong, legally risky and a brand liability. The skill forbids them.

## 11. Color, type and layout heuristics

- **60-30-10** (dominant neutral / secondary / accent) is a popular balance heuristic. *Heuristic: no controlled evidence; useful for avoiding both monotony and chaos.*
- **Color psychology** gives general associations, but cultural context and individual association override them (e.g. red = danger vs luck). *Heuristic.* Fit to brand and category norms matters more than generic "blue builds trust" claims. Source: https://ixdf.org/literature/topics/color?page=2
- **Systematic color via tokens:** global → semantic → component tokens (Material and many design systems) keeps palettes constrained and consistent. *Moderate (industry practice).*
- **Readability:** about 45–75 characters per line (≈66 ideal), line-height ≥ 1.5 for body text, 16 px minimum body text on mobile. *Moderate/Heuristic; WCAG 1.4.12 text spacing is the tested accessibility baseline.*
- **Thumb zone:** primary mobile actions are easier in the lower part of the screen; top-of-screen controls need hand repositioning. *Heuristic/Moderate.*

## 12. Empty states and onboarding

- A blank area leaves users unsure whether it is loading, broken or empty. NN/g recommends empty states that show system status, teach the feature and give a direct path to the next task. *Moderate (expert guidance).* — https://nngroup.com/articles/empty-state-interface-design
- Practitioner guidance: first-session empty states have the highest activation impact; one primary action, sample data or templates, short explanation of why it matters. Track "empty → populated" transition rate. *Heuristic.*
- Email-verification walls before value is shown are a known conversion killer in practitioner analyses. *Heuristic.*

## 13. Gaps and cautions

- Most "X% lift" numbers online come from single companies or vendors; do not cite them as general facts.
- Eyetracking and usability studies describe average behavior; your audience may differ. Prefer measuring on the real site.
- Evidence on **color**, **the Hook Model** and **60-30-10** is weak. Use them for structure, not for authority.
- Research ages. Web search before asserting anything about current platform guidelines, browser behavior, regulation, or "what's trending".
- A design plan is a hypothesis. State the metric and how to test it.
