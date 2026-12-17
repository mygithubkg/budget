#!/usr/bin/env python3
"""Static UX/accessibility checks for page files (HTML, JSX, TSX, Vue, Svelte, Astro).

Finds cheap, objective problems with line numbers. It is a heuristic linter,
not a substitute for rendering the page or for a real accessibility audit.
Confirm each finding before reporting it.

Usage:
    python audit_static.py <file> [<file> ...] [--json]
"""
import json
import os
import re
import sys

TAG_RE = re.compile(r"<([A-Za-z][\w.-]*)((?:\s+(?:[^<>\"'=/\s]+(?:\s*=\s*(?:\"[^\"]*\"|'[^']*'|\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|[^\s>]+))?))*)\s*/?>", re.S)
HEX_RE = re.compile(r"#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b")

SEV = {"blocker": 0, "major": 1, "minor": 2, "info": 3}


def line_of(text, pos):
    return text.count("\n", 0, pos) + 1


def attrs_has(attrs, *names):
    return any(re.search(r"(?:^|\s)" + re.escape(n) + r"(?:\s*=|\s|$)", attrs) for n in names)


def audit(path):
    try:
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            text = f.read()
    except OSError as e:
        return [("major", 0, f"cannot read file: {e}", "")], {}

    ext = os.path.splitext(path)[1].lower()
    is_html = ext in {".html", ".htm"}
    findings = []
    add = lambda sev, pos, msg, fix="": findings.append((sev, line_of(text, pos) if pos >= 0 else 0, msg, fix))

    h1_count = 0
    heading_levels = []
    button_like = 0
    primary_like = 0
    img_count = 0

    for m in TAG_RE.finditer(text):
        tag, attrs, pos = m.group(1), m.group(2) or "", m.start()
        t = tag.lower()

        if t in {"img", "image"} or tag in {"Image", "NextImage"}:
            img_count += 1
            if not attrs_has(attrs, "alt"):
                add("major", pos, f"<{tag}> has no alt attribute", "Add meaningful alt text, or alt=\"\" if purely decorative.")
            if t == "img" and not attrs_has(attrs, "width", "height", "style", "className", "class") and not re.search(r"aspect", attrs):
                add("minor", pos, "<img> without width/height or sizing class can cause layout shift", "Set width/height or aspect-ratio to keep CLS <= 0.1.")
            if re.search(r"loading\s*=\s*[\"']lazy", attrs) and re.search(r"hero|banner|above", attrs, re.I):
                add("minor", pos, "Likely above-the-fold image is lazy-loaded", "Do not lazy-load the LCP image; consider priority/preload.")

        if t in {"div", "span", "li", "td", "p"} and re.search(r"\bon[Cc]lick\b|@click|v-on:click|\(click\)", attrs):
            if not attrs_has(attrs, "role", "tabIndex", "tabindex"):
                add("major", pos, f"<{t}> has a click handler but no role/keyboard access", "Use a real <button> or <a>; otherwise add role, tabindex and key handlers.")

        if t == "a":
            href = re.search(r"href\s*=\s*[\"']([^\"']*)[\"']", attrs)
            if href and href.group(1).strip() in {"#", "", "javascript:void(0)", "javascript:;"}:
                add("minor", pos, "Placeholder link (href=\"#\")", "Point to a real destination or use a <button> for actions.")
            if re.search(r"target\s*=\s*[\"']_blank", attrs) and not re.search(r"rel\s*=\s*[\"'][^\"']*noopener", attrs):
                add("minor", pos, "target=\"_blank\" without rel=\"noopener\"", "Add rel=\"noopener noreferrer\".")

        if t in {"button", "Button"} or tag == "Button":
            button_like += 1
            if re.search(r"variant\s*=\s*[\"'](?:default|primary|solid)[\"']|btn-primary|bg-primary|color\s*=\s*[\"']primary", attrs):
                primary_like += 1

        if t == "input":
            typ = re.search(r"type\s*=\s*[\"'](\w+)", attrs)
            typ = typ.group(1).lower() if typ else "text"
            if typ not in {"hidden", "submit", "button", "reset", "image"}:
                if not attrs_has(attrs, "aria-label", "aria-labelledby", "id", "title", "name"):
                    add("major", pos, f"<input type={typ}> has no id/aria-label to associate a label", "Add a visible <label for=id>.")
                if attrs_has(attrs, "placeholder") and not attrs_has(attrs, "aria-label", "aria-labelledby"):
                    add("info", pos, "Input uses a placeholder; confirm a visible label exists", "Placeholders disappear and are not labels.")
                if typ in {"email", "tel", "password", "text"} and not attrs_has(attrs, "autocomplete", "autoComplete"):
                    add("info", pos, f"<input type={typ}> has no autocomplete attribute", "Add autocomplete (e.g. email, tel, current-password) to ease entry.")

        if re.fullmatch(r"h[1-6]", t):
            lvl = int(t[1])
            heading_levels.append((lvl, pos))
            if lvl == 1:
                h1_count += 1

        if t == "meta" and re.search(r"viewport", attrs):
            if re.search(r"user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b", attrs):
                add("blocker", pos, "Viewport disables zoom (user-scalable=no / maximum-scale=1)", "Remove it; zoom is an accessibility requirement.")

        if t == "video" and attrs_has(attrs, "autoplay", "autoPlay") and not attrs_has(attrs, "muted"):
            add("major", pos, "Autoplay video without muted", "Autoplay should be muted with controls to pause.")

        if t == "html" and not attrs_has(attrs, "lang"):
            add("major", pos, "<html> has no lang attribute", "Add lang=\"en\" (or the page language).")

    # Heading outline
    if heading_levels:
        if h1_count == 0 and (is_html or ext in {".vue", ".svelte", ".astro"} or "page" in os.path.basename(path).lower()):
            add("minor", -1, "No <h1> found in this file", "Each page needs exactly one H1 (may live in a child component).")
        if h1_count > 1:
            add("minor", heading_levels[0][1], f"{h1_count} <h1> elements in one file", "Use a single H1 per page.")
        prev = heading_levels[0][0]
        for lvl, pos in heading_levels[1:]:
            if lvl > prev + 1:
                add("minor", pos, f"Heading level jumps from h{prev} to h{lvl}", "Keep headings nested without skipping levels.")
            prev = lvl

    if is_html:
        if not re.search(r"<meta[^>]+name\s*=\s*[\"']viewport", text, re.I):
            add("major", -1, "No viewport meta tag", "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">.")
        if not re.search(r"<title>\s*\S", text, re.I):
            add("minor", -1, "Missing or empty <title>", "Add a descriptive page title.")
        if not re.search(r"<main\b", text, re.I):
            add("minor", -1, "No <main> landmark", "Wrap primary content in <main>.")

    # Style-level checks (apply to any text)
    for m in re.finditer(r"outline\s*:\s*(?:none|0)\b|\boutline-none\b", text):
        is_utility = "outline-none" in m.group(0) and ":" not in m.group(0)
        if is_utility:
            local = text[max(0, m.start() - 200): m.end() + 200]
            ok = re.search(r"focus(?:-visible)?:(?:ring|border|shadow|outline-(?!none))", local)
        else:
            start = text.rfind("{", 0, m.start())
            end = text.find("}", m.end())
            block = text[start:end] if start != -1 and end != -1 else ""
            ok = re.search(r"box-shadow|border(?:-color)?\s*:|outline-color|ring", block) or re.search(r":focus-visible\s*\{[^}]*(?:outline|box-shadow|border)", text)
        if not ok:
            add("major", m.start(), "Focus outline removed without a visible replacement", "Provide a clear :focus-visible style (>= 3:1 contrast, >= 2px) instead of removing the outline.")

    for m in re.finditer(r"font-size\s*:\s*(\d+(?:\.\d+)?)px", text):
        if float(m.group(1)) < 12:
            add("minor", m.start(), f"Very small text ({m.group(1)}px)", "Body text should be >= 16px on mobile; avoid text under 12px.")
    for m in re.finditer(r"text-\[(\d+)px\]", text):
        if int(m.group(1)) < 12:
            add("minor", m.start(), f"Very small text ({m.group(0)})", "Use a larger size from the type scale.")

    for m in re.finditer(r"(?:height|min-height)\s*:\s*(\d+)px", text):
        pass  # target size can't be inferred reliably from CSS alone

    for m in re.finditer(r"transition\s*:\s*all\b|\btransition-all\b", text):
        add("info", m.start(), "transition: all may animate expensive properties", "Transition specific properties (opacity, transform).")
        break

    if re.search(r"@keyframes|animate-|framer-motion|motion\.", text) and not re.search(r"prefers-reduced-motion|motion-reduce|useReducedMotion", text):
        add("minor", -1, "Animation present but no prefers-reduced-motion handling in this file", "Respect reduced motion (media query, motion-reduce:, useReducedMotion).")

    for m in re.finditer(r"lorem ipsum|\bTODO\b|\bFIXME\b|your text here|placeholder text|example\.com", text, re.I):
        add("minor", m.start(), f"Placeholder content: '{m.group(0)}'", "Replace with real content before shipping (credibility).")

    hexes = HEX_RE.findall(text)
    if len(hexes) >= 5:
        add("minor", -1, f"{len(hexes)} hard-coded hex colors in this file ({len(set(h.lower() for h in hexes))} distinct)", "Use design tokens / theme variables so the page follows the site palette and dark mode.")

    if primary_like >= 3:
        add("major", -1, f"{primary_like} buttons use the primary style; primary emphasis may be diluted", "Keep one primary CTA per view; make others secondary.")

    stats = {
        "lines": text.count("\n") + 1, "headings": len(heading_levels), "h1": h1_count,
        "buttons": button_like, "primary_style_buttons": primary_like, "images": img_count,
        "hard_coded_hex": len(hexes),
    }
    return findings, stats


def main(argv):
    as_json = "--json" in argv
    files = [a for a in argv if not a.startswith("--")]
    if not files:
        print(__doc__)
        return 2
    all_results = {}
    for f in files:
        findings, stats = audit(f)
        findings.sort(key=lambda x: (SEV[x[0]], x[1]))
        all_results[f] = {"stats": stats, "findings": [
            {"severity": s, "line": l, "issue": msg, "fix": fix} for s, l, msg, fix in findings]}
    if as_json:
        print(json.dumps(all_results, indent=2))
        return 0
    for f, res in all_results.items():
        print(f"## {f}")
        print(f"stats: {res['stats']}")
        if not res["findings"]:
            print("- no findings from static checks (this does not mean the page is good)")
        for x in res["findings"]:
            loc = f"line {x['line']}" if x["line"] else "file"
            print(f"- [{x['severity']}] {loc}: {x['issue']}" + (f" -> {x['fix']}" if x["fix"] else ""))
        print()
    print("Note: static heuristics only. Render the page and run the manual checklist for the rest.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
