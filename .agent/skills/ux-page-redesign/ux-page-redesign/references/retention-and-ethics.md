# Retention and ethics

The user's goal is "maximum retention and a better experience." Be candid about what a page redesign can and cannot do, then design for the parts it can influence.

## Contents
1. What design can influence
2. Diagnosing with the Fogg model
3. Ethical retention levers
4. What not to do (dark patterns)
5. Metrics and how to test
6. Honest framing for the plan

---

## 1. What design can influence

Retention (people coming back) is mostly driven by the product delivering real value repeatedly. A page design influences it through:

1. **Clarity**: people understand the value quickly (less early bounce).
2. **Ease**: the core action takes few steps (less abandonment).
3. **Trust**: nothing feels broken, hidden or manipulative.
4. **Momentum**: after each success the next step is obvious.
5. **Continuity**: progress, preferences and context are remembered.
6. **Inclusion**: it works for people with different abilities, devices and connections.

It cannot replace a product people need. If analytics show good first-visit conversion but poor day-7 return, the problem is usually in the product loop, not the page.

## 2. Diagnosing with the Fogg model (B = Motivation × Ability × Prompt)

For the page's primary action, ask:

- **Ability (friction):** time, effort, money, mental effort, social cost, routine disruption. Can the action be done in under a minute? Remove fields, defaults, steps; improve speed and clarity. *Start here: ability is a design decision, motivation is not.*
- **Motivation:** does the page show the benefit the visitor cares about, with credible proof?
- **Prompt:** is the next step visible at the moment the visitor is ready? (A CTA after the proof, not only at the top.)

If the action fails, find which of the three is weakest and fix that one first.

## 3. Ethical retention levers (apply when they fit the page)

- **Fast path to first value:** pre-filled examples, templates, sample data, one-click demo; defer account creation until value is shown when feasible.
- **Meaningful empty states** with one primary action.
- **Visible progress and saved state** (drafts, carts, checklists); returning users resume where they stopped.
- **Clear next step after success** (confirmation → "what's next").
- **Personal relevance:** show recent items, recommendations that are actually relevant, and role-based defaults.
- **Investment the user controls:** saved preferences, collections, history, imports — the product becomes more useful with use, and users can export or delete.
- **Honest notifications:** ask at a moment of context, explain what they'll receive, allow granular control and easy opt-out. Time reminders to the user's chosen routine.
- **Delight with restraint:** microinteractions that confirm actions; no animation that blocks tasks.
- **Fast, stable, accessible pages:** speed and stability are retention features.

## 4. What not to do (dark patterns)

Forbidden regardless of what a metric might say:

- Fake urgency/scarcity (countdown that resets, "only 2 left" when untrue).
- Fabricated social proof (invented testimonials, counts, ratings, logos, "X people are viewing").
- Confirm-shaming ("No thanks, I don't like saving money").
- Hidden costs or pre-checked add-ons; sneak-into-basket.
- Roach motel: easy sign-up, hard cancellation or deletion.
- Misdirection: visually dominant "accept" with a faint or disguised decline; trick questions; disguised ads.
- Forced continuity without clear reminders; nagging that ignores "no".
- Infinite-scroll/autoplay engineered to defeat the user's intent to stop, without controls.

**Why:** large-scale measurement found these on roughly 1 in 9 shopping sites crawled (Mathur et al.), experiments show aggressive versions cause consumer backlash, and many are likely unlawful as unfair or deceptive practices (Luguri & Strahilevitz). They erode the trust that retention depends on. See `research-evidence.md` §10.

If the user asks for one of these, decline that specific tactic, explain briefly, and offer an honest alternative that pursues the same goal (e.g. real deadlines stated accurately; genuine reviews; a simple, visible cancellation path that reduces chargebacks and support load).

## 5. Metrics and how to test

Choose **one primary metric** for the page, then 2 supporting and 1 guardrail:

| Page type | Primary | Supporting | Guardrail |
|---|---|---|---|
| Landing | Click-through to sign-up | Scroll depth, bounce | Time to LCP, accessibility errors |
| Pricing | Plan selection / trial start | Time on page, FAQ opens | Refund/cancel rate |
| Onboarding | Activation rate (reach the key first action) | Time-to-first-value, step drop-off | Support contacts |
| Checkout/forms | Completion rate | Field error rate, time to complete | Payment failures, chargebacks |
| Dashboard | Weekly active use of key feature | Return frequency | Load time, errors |
| Content | Next-article/CTA rate | Scroll depth | CLS, bounce |

Retention view: cohort retention curves at day 1 / 7 / 30, by acquisition source and by whether the user reached the activation behavior. A flattening curve indicates a habitual core.

**Testing:** A/B test when traffic allows (state the minimum detectable effect and expected duration); otherwise before/after with the caveat that other changes may confound. Run a quick moderated or unmoderated usability test with 5 representative users for the primary task before shipping large changes (it finds most severe usability problems cheaply, though it doesn't measure conversion).

## 6. Honest framing for the plan

In the plan's "Expected impact" section:

- Name the mechanism ("removing 4 fields reduces ability friction on the main action").
- Give a direction, not a guaranteed number. Do not quote lift percentages from other companies as predictions.
- List what you could not verify (no analytics access, no rendering, no user testing).
- Recommend the measurement that will confirm or refute the hypothesis.
