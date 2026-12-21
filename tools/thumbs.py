#!/usr/bin/env python3
"""Thumbnails for Signal story pages: the picture LinkedIn and others show
when someone shares one story's link.

Two steps, both run from the repo root:

    python3 tools/thumbs.py find "<search words>"     free-licence photos on Wikimedia Commons
    python3 tools/thumbs.py make <slug> <YYYY-MM-DD> <spec.json>

`find` prints up to 8 candidates: the image URL, its licence, photographer and
page. Only CC0, public domain and CC BY are listed. Never CC BY-SA, never
another news outlet's photo, never a photo found anywhere else.

`make` reads a spec, a JSON object keyed by story id (the `id` of the story's
<article>):

    {"boe-hold-dec": {"image": "<url from find>", "alt": "The Bank of England, Threadneedle Street",
                      "by": "<photographer>", "page": "<Commons page>",
                      "licence": "CC BY 2.0", "licence_url": "<licence deed URL>",
                      "focus": [0.5, 0.4]}}

For each story it downloads the photo, crops it to 1200 x 627 around `focus`
(x and y, 0 to 1, default the centre), darkens the bottom edge a little, puts
the white SIGNAL wordmark at the bottom left and writes
assets/<slug>/stories/<date>/<id>.jpg. It also writes credits.json beside
them. build.py reads both: the picture becomes the story page's preview card
and is shown under its headline with the credit. A story without a picture
falls back to the publication's own card, which is fine.

`alt` says what the photo shows, plainly. If it is not the event itself, it
must not suggest that it is (for example "The Bank of England, London", not
"The Bank of England deciding rates").
"""

import json
import re
import subprocess
import sys
import time
from io import BytesIO
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parent.parent
UA = "signal-thumbnails/1.0 (markfaizi.dev)"
W, H = 1200, 627
LICENCES = {
    "CC0": "https://creativecommons.org/publicdomain/zero/1.0/",
    "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
    "CC BY 2.5": "https://creativecommons.org/licenses/by/2.5/",
    "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
    "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
}


def get(url, tries=4):
    """Fetch with curl: it is on every runner and follows redirects."""
    for t in range(tries):
        r = subprocess.run(["curl", "-sSL", "-m", "60", "-A", UA, url], capture_output=True)
        if r.returncode == 0 and r.stdout and not r.stdout.lstrip().startswith(b'{"error"'):
            return r.stdout
        time.sleep(8 * (t + 1))
    raise SystemExit(f"thumbs.py: could not fetch {url}")


def find(words):
    q = urlencode({
        "action": "query", "format": "json", "generator": "search", "gsrnamespace": 6, "gsrlimit": 40,
        "gsrsearch": f"{words} filetype:bitmap", "prop": "imageinfo", "iiurlwidth": 1600,
        "iiprop": "url|size|extmetadata", "iiextmetadatafilter": "LicenseShortName|Artist|ImageDescription"})
    data = json.loads(get("https://commons.wikimedia.org/w/api.php?" + q))
    pages = sorted(data.get("query", {}).get("pages", {}).values(), key=lambda p: p["index"])
    shown = 0
    for p in pages:
        i = p["imageinfo"][0]
        m = i.get("extmetadata", {})
        lic = m.get("LicenseShortName", {}).get("value", "")
        if i["width"] < 1300 or i["width"] / i["height"] < 1.2:
            continue
        if re.search(r"SA|GFDL|GODL|NC|ND", lic) or not re.search(r"Public domain|CC0|CC BY|PDM", lic):
            continue
        by = re.sub(r"<[^>]+>", "", m.get("Artist", {}).get("value", "")).strip()[:80]
        desc = re.sub(r"<[^>]+>", "", m.get("ImageDescription", {}).get("value", "")).strip()[:140]
        print(f"{p['title'][5:]}\n  image: {i['thumburl']}\n  licence: {lic} · by: {by}\n"
              f"  page: {i['descriptionurl']}\n  about: {desc}\n")
        shown += 1
        if shown == 8:
            break
    if not shown:
        print("Nothing usable. Try plainer words: a place or an object.")


def make(slug, day, spec_path):
    try:
        from PIL import Image
    except ImportError:
        subprocess.run([sys.executable, "-m", "pip", "install", "-q", "pillow"], check=True)
        from PIL import Image
    spec = json.loads(Path(spec_path).read_text(encoding="utf-8"))
    out = ROOT / "assets" / slug / "stories" / day
    out.mkdir(parents=True, exist_ok=True)
    mark = Image.open(ROOT / "assets" / "signal" / "wordmark-white.png").convert("RGBA")
    credits_path = out / "credits.json"
    credits = json.loads(credits_path.read_text(encoding="utf-8")) if credits_path.exists() else {}
    for sid, c in spec.items():
        lic = c.get("licence", "")
        if re.search(r"SA|NC|ND|GFDL", lic) or not re.search(r"public domain|CC0|CC BY", lic, re.I):
            print(f"  skip {sid}: licence {lic!r} is not allowed")
            continue
        img = Image.open(BytesIO(get(c["image"]))).convert("RGB")
        fx, fy = c.get("focus", [0.5, 0.5])
        scale = max(W / img.width, H / img.height)
        img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
        left = min(max(0, round(img.width * fx - W / 2)), img.width - W)
        top = min(max(0, round(img.height * fy - H / 2)), img.height - H)
        img = img.crop((left, top, left + W, top + H)).convert("RGBA")
        shade = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        band = int(H * 0.4)
        for y in range(band):                          # bottom 40%: clear to 60% black
            a = int(153 * (y / band) ** 1.2)
            shade.paste((0, 0, 0, a), (0, H - band + y, W, H - band + y + 1))
        img = Image.alpha_composite(img, shade)
        img.alpha_composite(mark, (40, H - 32 - mark.height))
        img.convert("RGB").save(out / f"{sid}.jpg", "JPEG", quality=72, optimize=True, progressive=True)
        credits[sid] = {k: c[k] for k in ("alt", "by", "page", "licence") if k in c}
        credits[sid]["licence_url"] = c.get("licence_url") or LICENCES.get(lic, c["page"])
        print(f"  {slug}/stories/{day}/{sid}.jpg")
    credits_path.write_text(json.dumps(credits, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) == 2 and a[0] == "find":
        find(a[1])
    elif len(a) == 4 and a[0] == "make":
        make(a[1], a[2], a[3])
    else:
        raise SystemExit(__doc__)
