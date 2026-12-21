#!/usr/bin/env python3
"""Check a Signal edition against the house design before publishing.

    python3 tools/signal_check.py <edition.html>

The design lives in memory/signal-design/template.html. This compares the
edition with it: the stylesheet and scripts must be byte for byte the same,
the masthead and market figures must keep their markup, and every story must
have an id, a headline, sources and a save button pointing at its own page.
It also catches the old habits the design dropped: topic labels above
headlines, "Follow-up" kickers, a "Since last time" box, section numbers and
"as we reported" links.

Exit code 0 and "design check: OK" means it passed. Otherwise it lists every
problem; fix them all and run it again.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / "memory" / "signal-design" / "template.html"
TAPE = ["S&amp;P 500", "Nasdaq", "Dow", "10-year Treasury", "Brent", "Bitcoin"]
ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-6-5.2-6 5.2z"/></svg>'


def style(s):
    m = re.search(r"<style>(.*?)</style>", s, re.S)
    return m[1] if m else None


def scripts(s):
    return re.findall(r"<script>.*?</script>", s, re.S)


def check(path):
    t = TEMPLATE.read_text(encoding="utf-8")
    s = Path(path).read_text(encoding="utf-8")
    bad = []

    if style(s) != style(t):
        bad.append("the style block differs from the template's. Copy it unchanged.")
    if not all(x in scripts(s) for x in scripts(t)):
        bad.append("the four scripts from the template must be at the end, unchanged "
                   "(a chart's own script may be added after them).")
    if 'href="https://markfaizi.dev/assets/fonts/fonts.css"' not in s:
        bad.append("the fonts link is missing.")
    if "—" in (re.search(r"<title>(.*?)</title>", s, re.S) or [None, ""])[1]:
        bad.append("the <title> has an em dash; use a plain hyphen: Signal - 21 December.")
    if "{{" in s:
        bad.append("a {{PLACEHOLDER}} from the template is still in the page.")

    if not re.search(r'<header class="masthead">\s*<div class="mh-row">\s*<h1 class="wordmark">Signal<span class="bl"></span></h1>\s*'
                     r'<p class="mh-date"><span class="wd">\w+day </span>\d{1,2} [A-Z][a-z]+<span class="yr"> \d{4}</span></p>\s*'
                     r'<p class="mh-no">No\.&nbsp;\d+</p>\s*</div>\s*</header>', s):
        bad.append("the masthead doesn't match the template (SIGNAL, the date, No. N in one row).")

    dts = re.findall(r"<dt>(.*?)</dt>", s)
    if dts != TAPE:
        bad.append(f"the market figures must be exactly {', '.join(TAPE)} in that order; found {dts}.")

    for word, why in [
        (r'class="kicker', "a topic label or kicker above a headline"),
        (r'class="section-num', "a section number"),
        (r'class="since', 'a "Since last time" box'),
        (r'>\s*Follow-up\s*<', 'a "Follow-up" label'),
        (r"\bas we reported\b|\bwe reported on\b", 'an "as we reported" link; weave the link into the sentence instead'),
        (r'class="tick"|class="tape-row"|class="tape-note"', "the old market strip"),
        (r'class="issue"|class="mark"', "the old masthead"),
        (r"text-align:\s*justify", "justified text"),
    ]:
        if re.search(word, s, re.I):
            bad.append(f"found {why}.")

    date = re.search(r'"date":\s*"(\d{4}-\d{2}-\d{2})"', s)
    date = date[1] if date else Path(path).stem
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
        bad.append("can't tell the edition's date: embed the memory entry first.")

    arts = re.findall(r"<article([^>]*)>(.*?)</article>", s, re.S)
    if not 6 <= len(arts) <= 14:
        bad.append(f"{len(arts)} stories; Signal carries 8 to 12.")
    ids = []
    for attrs, body in arts:
        m = re.search(r'id="([a-z0-9-]+)"', attrs)
        sid = m[1] if m else None
        name = sid or "a story"
        if not sid:
            bad.append("a story has no id.")
        ids.append(sid)
        if not re.search(r'class="item( wide)?( has-chart)?( lead)?"', attrs):
            bad.append(f"{name}: class must be item, item wide lead, item wide has-chart, or item wide has-chart lead.")
        if not re.match(r'\s*<h3 class="hl">', body):
            bad.append(f"{name}: must start with <h3 class=\"hl\">, nothing above it.")
        foot = re.search(r'<div class="foot">\s*<p class="src">Sources: .*?</p>\s*<a class="save" href="([^"]+)" '
                         r'aria-label="Copy the link to this story">(.*?)</a>\s*</div>', body, re.S)
        if not foot:
            bad.append(f"{name}: needs the foot: p.src then a.save, as in the template.")
        else:
            if foot[1] != f"/signal/{date}/{sid}":
                bad.append(f"{name}: the save link must be /signal/{date}/{sid}, not {foot[1]}.")
            if foot[2] != ICON:
                bad.append(f"{name}: the save button's icon differs from the template's.")
        if "has-chart" in attrs and not re.search(r'<div class="item-cols">\s*<figure class="chart"', body):
            bad.append(f"{name}: a has-chart story needs div.item-cols with the figure.chart first.")
    if len(set(ids)) != len(ids):
        bad.append("two stories share an id.")

    for fig in re.findall(r"<figure[^>]*>.*?</figure>", s, re.S):
        if not re.search(r'<figcaption class="cap">[^<]{3,120}</figcaption>\s*</figure>$', fig):
            bad.append("every chart ends with one short <figcaption class=\"cap\"> line (under 120 characters).")
            break
    charts = len(re.findall(r'<figure class="chart"', s))
    if charts > 3:
        bad.append(f"{charts} story charts; at most three.")

    body_only = re.sub(r'<nav class="ed-nav".*?</nav>', "", s[s.find("<body"):], flags=re.S)
    for href in re.findall(r'<a [^>]*href="((?:https://markfaizi\.dev)?/signal/\d{4}-\d{2}-\d{2}[^"]*)"', body_only):
        if href.startswith(f"/signal/{date}/"):
            continue
        if ":~:text=" not in href:
            bad.append(f"a link to an earlier edition must open the exact sentence (#sN:~:text=...): {href}")

    mem = re.search(r'id="edition-memory">(.*?)</script>', s, re.S)
    if mem:
        slugs = [i["slug"] for i in json.loads(mem[1])["items"]]
        if sorted(slugs) != sorted(i for i in ids if i):
            bad.append("story ids must be the memory entry's slugs, one each.")

    bad = [b for b in bad if b]
    if bad:
        print("design check: problems")
        for b in bad:
            print("  -", b)
        return 1
    print("design check: OK")
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    sys.exit(check(sys.argv[1]))
