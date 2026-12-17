#!/usr/bin/env python3
"""Extract a site's existing visual theme from a codebase.

Scans CSS/SCSS/JS/TS/JSX/TSX/Vue/Svelte/HTML files for colors, design tokens,
fonts, border radii, dark-mode support and existing components, then prints a
Markdown report (and optionally writes it to a file).

Heuristic and regex based: verify the result by reading the theme files.

Usage:
    python extract_theme.py <project-root> [--out report.md] [--json out.json]
"""
import argparse
import colorsys
import json
import os
import re
import sys
from collections import Counter, defaultdict

IGNORE_DIRS = {
    "node_modules", ".git", "dist", "build", ".next", ".nuxt", ".svelte-kit",
    "vendor", "venv", ".venv", "__pycache__", "coverage", ".cache", "out",
    ".turbo", ".output", "target",
}
SCAN_EXT = {".css", ".scss", ".sass", ".less", ".html", ".htm", ".vue", ".svelte",
            ".jsx", ".tsx", ".js", ".ts", ".mjs", ".cjs", ".astro", ".json"}
MAX_FILE_BYTES = 1_000_000
MAX_FILES = 4000

HEX_RE = re.compile(r"#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b")
RGB_RE = re.compile(r"rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})")
HSL_FN_RE = re.compile(r"hsla?\(\s*(-?[\d.]+)(?:deg)?\s*[, ]\s*([\d.]+)%\s*[, ]\s*([\d.]+)%")
# shadcn-style bare triplet: --primary: 222.2 47.4% 11.2%;
VAR_DECL_RE = re.compile(r"(--[\w-]+)\s*:\s*([^;}\n]+)")
TRIPLET_RE = re.compile(r"^\s*(-?[\d.]+)(?:deg)?\s+([\d.]+)%\s+([\d.]+)%(?:\s*/\s*[\d.%]+)?\s*$")
FONT_RE = re.compile(r"font-family\s*:\s*([^;}\n]+)", re.I)
FONT_VAR_RE = re.compile(r"(--font[\w-]*)\s*:\s*([^;}\n]+)")
GFONT_RE = re.compile(r"fonts\.googleapis\.com/css2?\?family=([^\"'&>\s]+)")
RADIUS_RE = re.compile(r"border-radius\s*:\s*([^;}\n]+)", re.I)
TW_COLOR_KEY_RE = re.compile(r"""['"]?([\w-]+)['"]?\s*:\s*['"](#[0-9a-fA-F]{3,8})['"]""")

NAMED_NEUTRALS = {"white": "#ffffff", "black": "#000000"}


def norm_hex(h):
    h = h.lstrip("#").lower()
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    if len(h) == 8:
        h = h[:6]
    return "#" + h


def rgb_to_hex(r, g, b):
    return "#{:02x}{:02x}{:02x}".format(*(max(0, min(255, int(v))) for v in (r, g, b)))


def hsl_to_hex(h, s, l):
    h = (float(h) % 360) / 360.0
    s = max(0.0, min(1.0, float(s) / 100.0))
    l = max(0.0, min(1.0, float(l) / 100.0))
    r, g, b = colorsys.hls_to_rgb(h, l, s)
    return rgb_to_hex(r * 255, g * 255, b * 255)


def value_to_hex(value):
    """Convert a CSS color value (hex/rgb/hsl/triplet) to #rrggbb or None."""
    v = value.strip().rstrip(";").strip()
    m = HEX_RE.fullmatch(v)
    if m:
        return norm_hex(v)
    m = RGB_RE.search(v)
    if m and v.lower().startswith("rgb"):
        return rgb_to_hex(*m.groups())
    m = HSL_FN_RE.search(v)
    if m and v.lower().startswith("hsl"):
        return hsl_to_hex(*m.groups())
    m = TRIPLET_RE.match(v)
    if m:
        return hsl_to_hex(*m.groups())
    if v.lower() in NAMED_NEUTRALS:
        return NAMED_NEUTRALS[v.lower()]
    return None


def hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def hex_to_hls(h):
    r, g, b = (c / 255 for c in hex_to_rgb(h))
    hh, ll, ss = colorsys.rgb_to_hls(r, g, b)
    return hh * 360, ss, ll


def luminance(h):
    def ch(c):
        c = c / 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = hex_to_rgb(h)
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contrast(a, b):
    la, lb = luminance(a), luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def is_neutral(h):
    """Neutral = very low chroma (grays, warm off-whites, near-black) or slate-like low-saturation grays."""
    r, g, b = hex_to_rgb(h)
    chroma = (max(r, g, b) - min(r, g, b)) / 255
    _, s, l = hex_to_hls(h)
    if l < 0.04 or l > 0.97:
        return True
    return chroma < 0.06 or (s < 0.2 and chroma < 0.2)


def cluster_colors(items, thresh=10):
    """Merge near-duplicate colors (RGB distance <= thresh). items: [(hex, count)] sorted by count desc.
    Returns [(canonical_hex, total_count, [alias_hex, ...])]."""
    clusters = []
    for h, c in items:
        rgb = hex_to_rgb(h)
        for cl in clusters:
            crgb = hex_to_rgb(cl[0])
            if sum((a - b) ** 2 for a, b in zip(rgb, crgb)) ** 0.5 <= thresh:
                cl[1] += c
                cl[2].append(h)
                break
        else:
            clusters.append([h, c, []])
    clusters.sort(key=lambda x: -x[1])
    return clusters


def hue_family(h):
    hue, s, l = hex_to_hls(h)
    if is_neutral(h):
        return "neutral"
    names = [(15, "red"), (45, "orange"), (70, "yellow"), (165, "green"), (200, "teal/cyan"),
             (255, "blue"), (290, "purple"), (335, "pink/magenta"), (361, "red")]
    for limit, name in names:
        if hue < limit:
            return name
    return "red"


def walk(root):
    count = 0
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in IGNORE_DIRS and not d.startswith(".git")]
        for fn in filenames:
            ext = os.path.splitext(fn)[1].lower()
            if ext not in SCAN_EXT:
                continue
            if fn.endswith((".min.js", ".min.css", "package-lock.json", "yarn.lock")):
                continue
            p = os.path.join(dirpath, fn)
            try:
                if os.path.getsize(p) > MAX_FILE_BYTES:
                    continue
            except OSError:
                continue
            count += 1
            if count > MAX_FILES:
                return
            yield p


def read(p):
    try:
        with open(p, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()
    except OSError:
        return ""


def detect_stack(root):
    stack, libs = [], []
    pkg = os.path.join(root, "package.json")
    deps = {}
    if os.path.exists(pkg):
        try:
            data = json.loads(read(pkg))
            deps = {**data.get("dependencies", {}), **data.get("devDependencies", {})}
        except json.JSONDecodeError:
            pass
    checks = {
        "react": "React", "next": "Next.js", "vue": "Vue", "nuxt": "Nuxt", "svelte": "Svelte",
        "@sveltejs/kit": "SvelteKit", "astro": "Astro", "@angular/core": "Angular",
        "solid-js": "Solid", "vite": "Vite", "remix": "Remix",
    }
    for k, v in checks.items():
        if k in deps:
            stack.append(v)
    lib_checks = {
        "tailwindcss": "Tailwind CSS", "@mui/material": "MUI", "@chakra-ui/react": "Chakra UI",
        "@mantine/core": "Mantine", "antd": "Ant Design", "bootstrap": "Bootstrap",
        "react-bootstrap": "React-Bootstrap", "styled-components": "styled-components",
        "@emotion/react": "Emotion", "@radix-ui/react-slot": "Radix (shadcn/ui likely)",
        "class-variance-authority": "cva (shadcn/ui pattern)", "framer-motion": "Framer Motion",
        "lucide-react": "lucide icons", "@headlessui/react": "Headless UI", "daisyui": "DaisyUI",
        "sass": "Sass", "@fontsource/inter": "Fontsource Inter",
    }
    for k, v in lib_checks.items():
        if k in deps:
            libs.append(v)
    if os.path.exists(os.path.join(root, "components.json")):
        libs.append("shadcn/ui (components.json)")
    for name in os.listdir(root):
        if name.startswith("tailwind.config"):
            libs.append("tailwind config: " + name)
    return stack, sorted(set(libs))


def find_components(root, limit=120):
    comps = []
    comp_dirs = {"components", "ui", "component", "partials", "widgets", "shared"}
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in IGNORE_DIRS and not d.startswith(".git")]
        base = os.path.basename(dirpath).lower()
        in_comp = any(part.lower() in comp_dirs for part in dirpath.replace(root, "").split(os.sep))
        if not in_comp and base not in comp_dirs:
            continue
        for fn in filenames:
            name, ext = os.path.splitext(fn)
            if ext.lower() in {".jsx", ".tsx", ".vue", ".svelte", ".astro"} or (
                    ext.lower() in {".js", ".ts"} and name[:1].isupper()):
                if name.lower() in {"index", "types", "utils"}:
                    continue
                comps.append(os.path.relpath(os.path.join(dirpath, fn), root))
        if len(comps) >= limit:
            break
    return sorted(comps)[:limit]


def analyze(root):
    color_count = Counter()
    color_files = defaultdict(set)
    tokens = {}          # --name -> (raw value, hex or None, file)
    token_names_seen = set()
    fonts = Counter()
    radii = Counter()
    google_fonts = set()
    tw_colors = {}
    dark = {"prefers-color-scheme": False, ".dark": False, "data-theme": False, "tailwind dark:": False}
    files_scanned = 0

    for p in walk(root):
        files_scanned += 1
        text = read(p)
        rel = os.path.relpath(p, root)
        ext = os.path.splitext(p)[1].lower()

        if "prefers-color-scheme: dark" in text or "prefers-color-scheme:dark" in text:
            dark["prefers-color-scheme"] = True
        if re.search(r"\.dark\b|:is\(\.dark", text) and ext in {".css", ".scss", ".sass", ".less"}:
            dark[".dark"] = True
        if re.search(r"data-theme|\[data-theme", text):
            dark["data-theme"] = True
        if re.search(r"\bdark:[\w\[-]", text):
            dark["tailwind dark:"] = True

        if ext != ".json":
            for h in HEX_RE.findall(text):
                nh = norm_hex(h)
                color_count[nh] += 1
                color_files[nh].add(rel)
            for m in RGB_RE.finditer(text):
                nh = rgb_to_hex(*m.groups())
                color_count[nh] += 1
                color_files[nh].add(rel)
            for m in HSL_FN_RE.finditer(text):
                nh = hsl_to_hex(*m.groups())
                color_count[nh] += 1
                color_files[nh].add(rel)

        if ext in {".css", ".scss", ".sass", ".less", ".html", ".htm", ".vue", ".svelte", ".astro"}:
            for name, val in VAR_DECL_RE.findall(text):
                hexv = value_to_hex(val)
                key = name
                if key in tokens and tokens[key][1]:
                    key = f"{name} (alt def)"   # a second definition, usually dark mode; keep it separate
                if hexv:
                    tokens[key] = (val.strip(), hexv, rel)
                    color_count[hexv] += 1
                    color_files[hexv].add(rel)
                elif name.startswith("--font"):
                    fonts[val.strip()[:80]] += 1
                token_names_seen.add(name)
            for m in FONT_RE.findall(text):
                fonts[m.strip()[:80]] += 1
            for m in RADIUS_RE.findall(text):
                radii[m.strip()[:30]] += 1
            for m in GFONT_RE.findall(text):
                google_fonts.add(m.replace("+", " ")[:80])

        if os.path.basename(p).startswith("tailwind.config") or re.search(r"@theme\b", text):
            for key, hexv in TW_COLOR_KEY_RE.findall(text):
                tw_colors[key] = norm_hex(hexv)
            for name, val in re.findall(r"--color-([\w-]+)\s*:\s*([^;]+);", text):
                hv = value_to_hex(val)
                if hv:
                    tw_colors[name] = hv
        if ext in {".jsx", ".tsx", ".js", ".ts"}:
            for m in re.findall(r"fontFamily\s*:\s*['\"]([^'\"]+)['\"]", text):
                fonts[m[:80]] += 1
            for m in re.findall(r"next/font/google[\s\S]{0,200}?\b([A-Z][A-Za-z_]+)\(", text):
                google_fonts.add(m.replace("_", " "))
            for m in re.findall(r"palette\s*:\s*\{[\s\S]{0,400}?main\s*:\s*['\"](#[0-9a-fA-F]{3,8})['\"]", text):
                tw_colors.setdefault("mui-primary-main", norm_hex(m))

    return {
        "files_scanned": files_scanned, "colors": color_count, "color_files": color_files,
        "tokens": tokens, "fonts": fonts, "radii": radii, "google_fonts": google_fonts,
        "tw_colors": tw_colors, "dark": dark,
    }


def pick_role(tokens, *needles):
    for name, (_, hexv, _) in tokens.items():
        base = name.split(" ")[0].lower()
        if any(n == base.lstrip("-").replace("color-", "") or base.endswith("-" + n) or base == "--" + n
               for n in needles):
            return name, hexv
    return None, None


def build_report(root, data):
    stack, libs = detect_stack(root)
    colors = data["colors"]
    tokens = data["tokens"]
    out = []
    w = out.append

    w("# Design system snapshot")
    w("")
    w(f"_Generated by extract_theme.py — {data['files_scanned']} files scanned. Heuristic output: verify against the theme files._")
    w("")
    w("## Stack")
    w(f"- Framework: {', '.join(stack) or 'not detected'}")
    w(f"- UI / styling libraries: {', '.join(libs) or 'none detected'}")
    active_dark = [k for k, v in data["dark"].items() if v]
    w(f"- Dark mode signals: {', '.join(active_dark) or 'none found (assume light only)'}")
    w("")

    # Colors
    w("## Color palette (by frequency)")
    neutral_cl = cluster_colors([(h, c) for h, c in colors.most_common() if is_neutral(h)])
    chroma_cl = cluster_colors([(h, c) for h, c in colors.most_common() if not is_neutral(h)])
    neutrals = [(h, c) for h, c, _ in neutral_cl]
    chroma = [(h, c) for h, c, _ in chroma_cl]
    aliases = {h: a for h, _, a in chroma_cl + neutral_cl if a}
    w("")
    w("**Chromatic colors (brand / accent / status candidates)**")
    w("")
    w("| Color | Hue family | Uses | Files |")
    w("|---|---|---|---|")
    for h, c in chroma[:12]:
        alias = f" (≈ {', '.join('`'+a+'`' for a in aliases[h][:3])})" if h in aliases else ""
        w(f"| `{h}`{alias} | {hue_family(h)} | {c} | {len(data['color_files'][h])} |")
    if not chroma:
        w("| – | – | – | – |")
    w("")
    w("**Neutrals (backgrounds, text, borders)**")
    w("")
    w("| Color | Lightness | Uses |")
    w("|---|---|---|")
    for h, c in neutrals[:10]:
        w(f"| `{h}` | {hex_to_hls(h)[2]:.2f} | {c} |")
    if not neutrals:
        w("| – | – | – |")
    w("")

    if chroma:
        top = chroma[0][0]
        fams = defaultdict(int)
        for h, c in chroma:
            fams[hue_family(h)] += c
        ranked = sorted(fams.items(), key=lambda kv: -kv[1])
        w("**Reading:** most-used chromatic color is "
          f"`{top}` ({hue_family(top)}); hue families by use: "
          + ", ".join(f"{k} ({v})" for k, v in ranked[:4]) + ".")
        distinct = len(chroma)
        if distinct > 14:
            w(f"- ⚠ {distinct} distinct chromatic colors after merging near-duplicates. Likely color drift or an unconstrained palette; promote the canonical ones to tokens.")
        if aliases:
            w("- Near-duplicate colors were merged above (the same color written as hex and HSL, or slightly different shades); decide the canonical value and reference it via a token.")
        w("")

    # Tokens
    if tokens:
        w("## Design tokens (CSS variables resolving to colors)")
        w("")
        w("| Token | Value | Resolved | Defined in |")
        w("|---|---|---|---|")
        for name, (raw, hexv, rel) in list(tokens.items())[:60]:
            w(f"| `{name}` | `{raw[:36]}` | `{hexv}` | {rel} |")
        if len(tokens) > 60:
            w(f"| … | {len(tokens) - 60} more | | |")
        w("")
    if data["tw_colors"]:
        w("## Tailwind / theme-config colors")
        w("")
        for k, v in list(data["tw_colors"].items())[:30]:
            w(f"- `{k}`: `{v}`")
        w("")

    # Roles + contrast
    w("## Key role contrast (WCAG)")
    w("")
    rows = []
    bg_n, bg = pick_role(tokens, "background", "bg", "surface")
    fg_n, fg = pick_role(tokens, "foreground", "text", "fg")
    pr_n, pr = pick_role(tokens, "primary", "brand", "accent")
    prf_n, prf = pick_role(tokens, "primary-foreground", "on-primary")
    if bg and fg:
        rows.append((f"{fg_n} on {bg_n}", fg, bg))
    if pr and bg:
        rows.append((f"{pr_n} on {bg_n} (links / outline buttons)", pr, bg))
    if pr and prf:
        rows.append((f"{prf_n} on {pr_n} (primary button text)", prf, pr))
    if pr and not prf:
        for label, txt in (("white", "#ffffff"), ("black", "#000000")):
            rows.append((f"{label} text on {pr_n} (primary button)", txt, pr))
    if not rows and chroma:
        top = chroma[0][0]
        rows.append(("white text on most-used brand color", "#ffffff", top))
        rows.append(("black text on most-used brand color", "#000000", top))
        if neutrals:
            rows.append(("most-used brand color on lightest neutral", top, max((h for h, _ in neutrals), key=luminance)))
    if rows:
        w("| Pair | Ratio | Normal text (4.5) | Large text / UI (3.0) |")
        w("|---|---|---|---|")
        for label, a, b in rows:
            r = contrast(a, b)
            w(f"| {label} | {r:.2f}:1 | {'pass' if r >= 4.5 else 'FAIL'} | {'pass' if r >= 3 else 'FAIL'} |")
    else:
        w("No role pairs could be determined; check contrast manually.")
    w("")

    # Status color gaps
    names = " ".join(n.lower() for n in tokens)
    status = {k: (k in names or any(k in kk.lower() for kk in data["tw_colors"]))
              for k in ("success", "warning", "danger", "destructive", "error", "info")}
    missing = [k for k in ("success", "warning") if not status[k]]
    if not (status["danger"] or status["destructive"] or status["error"]):
        missing.append("error/danger")
    if missing:
        w(f"**Possible gaps:** no tokens found for: {', '.join(missing)}. If the page needs these roles, add semantic tokens derived from the existing palette.")
        w("")

    # Typography & shape
    w("## Typography")
    w("")
    fonts = data["fonts"]
    if fonts or data["google_fonts"]:
        for f, c in fonts.most_common(6):
            w(f"- `{f}` ({c} declarations)")
        if data["google_fonts"]:
            w(f"- Loaded from Google Fonts / next/font: {', '.join(sorted(data['google_fonts']))}")
    else:
        w("- No font declarations found (system defaults, or fonts set in config not scanned).")
    w("")
    w("## Shape")
    w("")
    if data["radii"]:
        w("- Border radius values: " + ", ".join(f"`{k}` ×{v}" for k, v in data["radii"].most_common(6)))
    else:
        w("- No `border-radius` declarations found (may be utility classes such as `rounded-lg`).")
    w("")

    # Components
    comps = find_components(root)
    w("## Existing components")
    w("")
    if comps:
        for c in comps[:80]:
            w(f"- `{c}`")
        if len(comps) > 80:
            w(f"- … {len(comps) - 80} more")
    else:
        w("- No `components/` or `ui/` directories with component files found.")
    w("")
    w("## Next steps")
    w("")
    w("1. Open the theme file(s) named above and confirm the roles (background, surface, text, primary, accent, status).")
    w("2. Look at the global layout and the 2–3 most used components (Button, Card, Input) for radius, shadow, states.")
    w("3. Describe the theme in plain words in the page plan before designing.")
    return "\n".join(out), {
        "stack": stack, "libs": libs,
        "top_chromatic": [h for h, _ in chroma[:8]],
        "top_neutrals": [h for h, _ in neutrals[:6]],
        "tokens": {k: v[1] for k, v in tokens.items()},
        "dark_mode": active_dark,
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("root", help="project root to scan")
    ap.add_argument("--out", help="write Markdown report to this path")
    ap.add_argument("--json", help="write machine-readable summary to this path")
    args = ap.parse_args()

    root = os.path.abspath(args.root)
    if not os.path.isdir(root):
        print(f"error: {root} is not a directory", file=sys.stderr)
        return 2
    data = analyze(root)
    report, summary = build_report(root, data)
    print(report)
    if args.out:
        os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
        with open(args.out, "w", encoding="utf-8") as f:
            f.write(report + "\n")
        print(f"\n[saved to {args.out}]", file=sys.stderr)
    if args.json:
        with open(args.json, "w", encoding="utf-8") as f:
            json.dump(summary, f, indent=2)
    return 0


if __name__ == "__main__":
    sys.exit(main())
