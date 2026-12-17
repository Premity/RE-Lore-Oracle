#!/usr/bin/env python3
"""Helpers for building the static GitHub Pages demo from the Resident Evil wiki.

Stdlib only (plus ffmpeg on PATH for WebP conversion). Uses the same MediaWiki
API endpoint as the pipeline scraper.

    python scripts/demo/wiki.py resolve "Nemesis-T Type" T-103
    python scripts/demo/wiki.py sections "Nemesis-T Type"
    python scripts/demo/wiki.py text "Nemesis-T Type" 1 --chars 1500
    python scripts/demo/wiki.py images "Nemesis-T Type"
    python scripts/demo/wiki.py fetch-images          # reads scripts/demo/images.json
"""

from __future__ import annotations

import argparse
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

BASE_URL = "https://residentevil.fandom.com"
API_URL = f"{BASE_URL}/api.php"
USER_AGENT = "re-lore-oracle-demo-builder/0.1 (static portfolio demo)"

REPO = Path(__file__).resolve().parents[2]
MANIFEST = Path(__file__).with_name("images.json")
OUT_DIR = REPO / "runtime/frontend/public/demo/images"
CREDITS = OUT_DIR / "CREDITS.md"

_last_call = 0.0


def api(**params) -> dict:
    """GET the MediaWiki API with light rate limiting (≥0.5 s between calls)."""
    global _last_call
    wait = 0.5 - (time.monotonic() - _last_call)
    if wait > 0:
        time.sleep(wait)
    params.setdefault("format", "json")
    url = f"{API_URL}?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as resp:
        _last_call = time.monotonic()
        return json.load(resp)


def page_url(title: str) -> str:
    return f"{BASE_URL}/wiki/{urllib.parse.quote(title.replace(' ', '_'), safe='()_,:-.')}"


def html_to_text(raw: str) -> str:
    raw = re.sub(r"<(script|style|table|figure)[^>]*>.*?</\1>", " ", raw, flags=re.S | re.I)
    raw = re.sub(r"<sup[^>]*>.*?</sup>", "", raw, flags=re.S | re.I)  # citation markers
    raw = re.sub(r"<(br|/p|/li|/h\d)[^>]*>", "\n", raw, flags=re.I)
    text = html.unescape(re.sub(r"<[^>]+>", "", raw))
    text = re.sub(r"[ \t]+", " ", text)
    return re.sub(r"\n\s*\n+", "\n\n", text).strip()


# ── commands ────────────────────────────────────────────────────────────────


def cmd_resolve(titles: list[str]) -> None:
    if len(titles) > 50:  # API limit per request
        for i in range(0, len(titles), 50):
            cmd_resolve(titles[i : i + 50])
        return
    data = api(action="query", titles="|".join(titles), redirects=1, prop="info")
    q = data["query"]
    redirects = {r["from"]: r["to"] for r in q.get("redirects", [])}
    normalized = {n["from"]: n["to"] for n in q.get("normalized", [])}
    existing = {p["title"] for p in q["pages"].values() if "missing" not in p}
    for t in titles:
        n = normalized.get(t, t)
        final = redirects.get(n, n)
        status = "OK " if final in existing else "MISSING"
        print(f"{status} {t!r} -> {final!r}  {page_url(final) if final in existing else ''}")


def cmd_sections(title: str) -> None:
    data = api(action="parse", page=title, prop="sections", redirects=1)
    for s in data["parse"]["sections"]:
        print(f"{s['index']:>3}  {'  ' * (int(s['toclevel']) - 1)}{s['line']}")


def cmd_text(title: str, section: str, chars: int) -> None:
    params = {"action": "parse", "page": title, "prop": "text", "redirects": 1}
    if section != "all":
        params["section"] = section
    data = api(**params)
    text = html_to_text(data["parse"]["text"]["*"])
    print(text[:chars])


def cmd_images(title: str, min_width: int) -> None:
    files = api(action="parse", page=title, prop="images", redirects=1)["parse"]["images"]
    files = [f for f in files if re.search(r"\.(png|jpe?g|webp)$", f, re.I)]
    for i in range(0, len(files), 40):
        chunk = files[i : i + 40]
        info = api(action="query", titles="|".join(f"File:{f}" for f in chunk), prop="imageinfo", iiprop="size")
        for p in info["query"]["pages"].values():
            ii = (p.get("imageinfo") or [{}])[0]
            if ii.get("width", 0) >= min_width:
                print(f"{ii['width']:>5}x{ii.get('height', 0):<5} {p['title'][5:]}")


def cmd_fetch_images(width: int, force: bool) -> None:
    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg is required for WebP conversion")
    manifest = json.loads(MANIFEST.read_text())
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    credits = [
        "# Image credits\n",
        "Images are from the [Resident Evil Wiki](https://residentevil.fandom.com) and are",
        "© CAPCOM. They are used here at reduced resolution for a non-commercial portfolio",
        "demo. Each entry links to its file page on the wiki.\n",
    ]
    for item in manifest["images"]:
        out = OUT_DIR / f"{item['id']}.webp"
        file_title = f"File:{item['file']}"
        info = api(action="query", titles=file_title, prop="imageinfo", iiprop="url|size", iiurlwidth=width)
        page = next(iter(info["query"]["pages"].values()))
        if "imageinfo" not in page:
            print(f"MISSING  {item['file']}")
            continue
        ii = page["imageinfo"][0]
        credits.append(f"- `{out.name}` — [{item['file']}]({page_url(file_title)})")
        if out.exists() and not force:
            print(f"skip     {out.name}")
            continue
        src = ii.get("thumburl") or ii["url"]
        req = urllib.request.Request(src, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=60) as resp, tempfile.NamedTemporaryFile(suffix=Path(item["file"]).suffix) as tmp:
            tmp.write(resp.read())
            tmp.flush()
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-i", tmp.name, "-vf", f"scale='min({width},iw)':'min({width * 4 // 3},ih)':force_original_aspect_ratio=decrease",
                 "-c:v", "libwebp", "-quality", "78", str(out)],
                check=True,
            )
        print(f"saved    {out.name} ({out.stat().st_size // 1024} KB)")
    CREDITS.write_text("\n".join(credits) + "\n")
    print(f"wrote    {CREDITS.relative_to(REPO)}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("resolve"); p.add_argument("titles", nargs="+")
    p = sub.add_parser("sections"); p.add_argument("title")
    p = sub.add_parser("text"); p.add_argument("title"); p.add_argument("section", nargs="?", default="0")
    p.add_argument("--chars", type=int, default=2000)
    p = sub.add_parser("images"); p.add_argument("title"); p.add_argument("--min-width", type=int, default=400)
    p = sub.add_parser("fetch-images"); p.add_argument("--width", type=int, default=900)
    p.add_argument("--force", action="store_true")
    a = ap.parse_args()

    if a.cmd == "resolve":
        cmd_resolve(a.titles)
    elif a.cmd == "sections":
        cmd_sections(a.title)
    elif a.cmd == "text":
        cmd_text(a.title, a.section, a.chars)
    elif a.cmd == "images":
        cmd_images(a.title, a.min_width)
    elif a.cmd == "fetch-images":
        cmd_fetch_images(a.width, a.force)


if __name__ == "__main__":
    main()
