# Detecting and describing the site's existing theme

The goal of Step 1 is to be able to say, with confidence, "this is the site's visual system," so that new design work feels native. The script gives a fast first pass; the checks below make it reliable.

## Contents
1. Where themes live
2. Reading the extractor output
3. Manual verification
4. Describing the theme
5. When the theme is missing or messy
6. Extending the theme safely

## 1. Where themes live

Look in this order; the first hit with real values is usually the source of truth.

| Stack | Where to look |
|---|---|
| Tailwind | `tailwind.config.{js,ts,cjs,mjs}` → `theme.extend.colors`, `fontFamily`, `borderRadius`; Tailwind v4: `@theme { --color-* }` in the main CSS file |
| shadcn/ui | `components.json`, `app/globals.css` or `src/index.css` with `:root { --background: …; --primary: …; }` and `.dark { … }` (values often HSL triplets like `222 47% 11%`) |
| CSS / SCSS | `:root { --… }` blocks, `_variables.scss`, `tokens.css`, `theme.css` |
| MUI | `createTheme({ palette: { primary: { main } } })` |
| Chakra / Mantine / Ant | `extendTheme`, `MantineProvider theme`, `ConfigProvider theme.token` |
| Bootstrap | `$primary` overrides in SCSS; `--bs-*` variables |
| Styled-components / Emotion | a `theme` object passed to `ThemeProvider` |
| Design tokens | `tokens.json`, Style Dictionary output, Figma exports |
| Brand assets | logo files in `public/`/`assets/`, favicon, OG image — sample the dominant logo color |

## 2. Reading the extractor output

- **Tokens** (`--primary`, `--background`, …) are the intended palette. Prefer them over raw color counts.
- **Raw color frequency** shows what is actually used. A color used 40 times that is *not* a token is a drift problem: note it and recommend promoting it to a token or replacing it.
- **Neutral vs chromatic:** neutrals (low saturation) form the 60% base and text. Chromatic colors are brand/accent/status candidates.
- **Brand candidate** = the most frequent chromatic color, or the token named `primary`/`brand`/`accent`. **Accent** = a second chromatic hue used sparingly, often for emphasis or the primary action.
- **Status colors** = red/amber/green/blue families, or tokens named `destructive`, `danger`, `warning`, `success`, `info`. If absent, that's a gap to flag.
- **Contrast table** uses WCAG relative luminance. Anything under 4.5:1 for normal text (3:1 for large text and UI components) is a finding.
- **Dark mode** is present if you see `prefers-color-scheme`, `.dark`, `[data-theme]`, or a `dark:` utility in Tailwind. Any new design must work in both modes.

## 3. Manual verification

The script is regex-based and can be wrong. Before you commit to a theme description:

1. Open the main theme file and confirm the tokens you're about to rely on.
2. Open the global layout (header/footer/nav) — it shows the "default" look better than any statistics.
3. Check the two or three most-used components (Button, Card, Input). Note radius, shadow, border style, hover/active/disabled states.
4. If the app can render, take one screenshot of the home page and sample real colors visually. Don't trust a token that isn't used.
5. Note fonts actually loaded (`<link>` to Google Fonts, `@font-face`, `next/font`), not just declared.

## 4. Describing the theme

Write it as a short paragraph a non-designer can read, plus a role table:

> "Warm-neutral base (#FAF8F5 backgrounds, #1F1B16 text), deep teal primary (#0F766E) used for buttons and links, amber accent (#F59E0B) used sparingly for highlights. Rounded-lg corners, soft shadows. Inter for UI, Fraunces for headings. Dark mode supported via `.dark`. No success/warning tokens."

| Role | Token / value | Contrast vs its background | Notes |
|---|---|---|---|
| Background | | | |
| Surface (cards) | | | |
| Text | | | |
| Muted text | | | |
| Primary action | | | |
| Secondary action | | | |
| Link | | | |
| Border | | | |
| Success / Warning / Error / Info | | | |

## 5. When the theme is missing or messy

- **No tokens at all:** infer from the top 5 chromatic colors and the logo; propose a minimal token set (background, surface, text, muted, primary, primary-foreground, border, success, warning, danger) and say plainly that you inferred it.
- **Many near-duplicate colors** (#3B82F6, #3b83f7, #3A81F5…): cluster them, pick the most frequent as canonical, flag the rest as drift.
- **Conflicting systems** (Bootstrap + Tailwind + custom CSS): identify which one governs the page you're working on; do not mix a third.
- **Mixed light/dark:** check whether dark mode is intentional (has toggle/variables) or accidental.

## 6. Extending the theme safely

Only extend when a needed **role** has no color (e.g. success, warning, info, subtle surface, focus ring).

- Derive the new color from the existing hue family and keep its saturation/lightness near the existing palette. Avoid introducing a brand-new hue except for status roles, which have conventional hues (green/amber/red/blue) that users recognize.
- Add it as a **semantic token** (`--success`, `--success-foreground`), not as a raw hex sprinkled in components.
- Provide both light and dark values if the site has dark mode.
- Verify contrast numerically (text ≥ 4.5:1, UI ≥ 3:1) before using it.
- Keep the accent reserved for the primary action and key highlights; a color that appears everywhere stops signaling anything.
- Don't recolor the brand because a color-psychology blog says so. Color-meaning claims are heuristics; fit with brand, category and audience culture matter more.
