# Design System Snapshot — FinChat (Editorial Swiss Ledger)

_Verified against `src/app/globals.css`, `src/app/layout.tsx`, and `tailwind.config.ts` (supplemented by `extract_theme.py` across 163 files)._

## Plain-Language Summary

FinChat uses an **Editorial Swiss Ledger** theme. Light mode pairs a warm ivory paper canvas (`#F3EFE6`) with crisp white surfaces (`#FFFFFF`), warm stone borders (`#DFD7C8`), deep ink-slate primary CTAs (`#0F172A`), and a warm amber editorial accent (`#B45309`). Dark mode (`.dark`, default) pairs an obsidian slate canvas (`#090B10`) with deep slate cards (`#151924`), muted slate borders (`#283044`), light slate primary CTAs (`#E2E8F0` with `#0B0D12` text), and bright amber accents (`#F59E0B`). Typography pairs `IBM Plex Sans` for UI copy, `Playfair Display` (`.font-display`) for editorial headings, and `IBM Plex Mono` (`.font-mono` with `tabular-nums`) for amounts, timestamps, and micro-badges. Radii are `12px–16px` (`rounded-xl` / `rounded-2xl`).

## Verified Semantic Tokens & WCAG 2.2 Contrast

| Role | CSS Token | Light Value | Dark Value (`.dark`) | Contrast (Light / Dark) | Status |
|---|---|---|---|---|---|
| Page background | `--background` | `#F3EFE6` | `#090B10` | 15.78:1 / 18.19:1 (`--foreground`) | Pass AA |
| Card surface | `--surface` | `#FFFFFF` | `#151924` | 18.11:1 / 16.22:1 (`--foreground`) | Pass AA |
| Subtle surface | `--surface-subtle` | `#EAE4D7` | `#1D2231` | — | Surface |
| Primary text | `--foreground` | `#161615` | `#F4F6FA` | 18.11:1 / 16.22:1 on `--surface` | Pass AA |
| Muted text | `--foreground-muted` | `#57534E` | `#9CA3AF` | 7.63:1 / 6.91:1 on `--surface` | Pass AA |
| Subtle text | `--foreground-subtle` | `#78716C` | `#6B7280` | **3.79:1 (L on subtle) / 3.63:1 (D on surface)** | **Fail 4.5:1 — avoid for readable text** |
| Primary CTA | `--primary` / `--primary-foreground` | `#0F172A` / `#FFFFFF` | `#E2E8F0` / `#0B0D12` | 17.85:1 / 15.77:1 | Pass AA |
| Accent | `--accent` / `--accent-soft` | `#B45309` / `#FEF3C7` | `#F59E0B` / `rgba(245,158,11,0.14)` | 5.02:1 (L on white), 4.51:1 (L on soft) / 8.17:1 (D on surface) | Pass AA |
| Positive (income) | `--positive` / `--positive-soft` | `#15803D` / `#DCFCE7` | `#34D399` / `rgba(16,185,129,0.14)` | 5.02:1 / 9.13:1 on `--surface` | Pass AA |
| Negative (expense/error) | `--negative` / `--negative-soft` | `#C81E1E` / `#FEE2E2` | `#F87171` / `rgba(239,68,68,0.14)` | 5.74:1 / 6.35:1 on `--surface` | Pass AA |
| Warning | `--warning` / `--warning-soft` | `#B45309` / `#FEF3C7` | `#FBBF24` / `rgba(245,158,11,0.14)` | 5.02:1+ | Pass AA |
| Info | `--info` / `--info-soft` | `#1D4ED8` / `#DBEAFE` | `#60A5FA` / `rgba(59,130,246,0.14)` | — | Semantic |
| Borders | `--border` / `--border-strong` | `#DFD7C8` / `#C4B9A5` | `#283044` / `#3A4560` | Decorative containers | — |
| Focus ring | `--ring` | `#B45309` | `#F59E0B` | `outline: 2px solid var(--ring)` | Pass |

## Typography (`src/app/layout.tsx`)
- `--font-sans`: `IBM Plex Sans` (400, 500, 600, 700), `display: "swap"`
- `--font-display`: `Playfair Display` (400, 500, 600; normal & italic), `display: "swap"`
- `--font-mono`: `IBM Plex Mono` (400, 500, 600, 700), `display: "swap"`, `font-variant-numeric: tabular-nums`

## Note on Legacy Drift
`public/output.css` and legacy components (such as `SplitEditor.tsx`) still reference legacy bridge tokens (`--paper-bg`, `--fiber-line`, `--stamp-red`, `--thrive-green`). New and updated components must use the canonical `--background`, `--surface`, `--border`, `--foreground`, `--primary`, `--accent`, `--positive`, and `--negative` tokens.
