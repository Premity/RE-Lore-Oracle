#!/usr/bin/env python3
"""Build the demo's entity records (runtime/frontend/public/demo/entities/<id>.json).

For every entity in the stored query graphs, take the opening sentences of its
Resident Evil Wiki article (skipping infobox text) and attach a demo image if
one exists. Entities whose text can't be extracted cleanly get no file; the
demo then shows a "full record unavailable" notice for them.

    python scripts/demo/build_entities.py            # uses scripts/demo/.cache
"""

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from wiki import api, html_to_text, page_url  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
DEMO = ROOT / "runtime/frontend/public/demo"
CACHE = Path(__file__).with_name(".cache")
MAX_CHARS = 560
INFOBOX_MARKERS = ("Current status", "Production information", "EN cover", "JP cover", "Developer ", "Publisher ",
                   "Release date", "Biographical information", "Date of birth", "jp name", "JP name")

# Graph display names that differ from the wiki page title.
TITLE_OVERRIDES = {"game-resident-evil": "Resident Evil"}

# Entity -> one of the demo images (public/demo/images/<id>.webp).
IMAGES = {
    "character-leon-scott-kennedy": ("leon-re4", "Resident Evil 4 (2005)"),
    "character-chris-redfield": ("chris-re5", "Resident Evil 5 (2009)"),
    "character-claire-redfield": ("claire-re2-1998", "Resident Evil 2 (1998)"),
    "character-jill-valentine": ("jill-re3-1999", "Resident Evil 3: Nemesis (1999)"),
    "character-alcina-dimitrescu": ("dimitrescu-render", "Resident Evil Village"),
    "enemy-licker": ("licker-re2-2019", "Resident Evil 2 (2019)"),
    "enemy-nemesis-t-type": ("nemesis-re3-2020", "Resident Evil 3 (2020)"),
    "enemy-tyrant": ("tyrant-concept-okamoto", "Tyrant artwork"),
    "enemy-tyrant-t-002-model": ("tyrant-t002", "T-002 · Resident Evil"),
    "enemy-t-00": ("tyrant-mr-x-re2-2019", "T-00 · Resident Evil 2 (2019)"),
    "enemy-super-tyrant": ("tyrant-super-re2-2019", "Super Tyrant · Resident Evil 2 (2019)"),
    "location-raccoon-police-station": ("rpd-exterior-2019", "Resident Evil 2 (2019)"),
    "organization-raccoon-police-department": ("rpd-entrance-1998", "Resident Evil 2 (1998)"),
}


def lead_text(title: str, is_game: bool = False) -> str | None:
    CACHE.mkdir(exist_ok=True)
    f = CACHE / (re.sub(r"[^\w.-]+", "_", title) + ".lead.txt")
    if f.exists():
        raw = f.read_text()
    else:
        try:
            data = api(action="parse", page=title, prop="text", section=0, redirects=1)
            raw = html_to_text(data["parse"]["text"]["*"]) if "parse" in data else ""
        except Exception as exc:  # network/API error: treat as no text
            print(f"  ! {title}: {exc}")
            raw = ""
        f.write_text(raw)
    text = re.sub(r"\s+", " ", raw)
    # Drop Japanese readings like "(菌(きん)根(こん), kinkon)": innermost brackets first.
    text = re.sub(r"（[^）]*）", "", text)
    while True:
        stripped = re.sub(r"\s*\([^()]*[^\x00-\x7F][^()]*\)", "", text)
        if stripped == text:
            break
        text = stripped
    text = text.replace(' "', " ").replace('" ', " ")  # stray quotes around code-names

    # Infobox text runs straight into the opening sentence with no full stop, so
    # find the defining sentence directly: "[Lord|Lady|…] <Name> … is/was …".
    # Try the full name first, then its first word ("Lady Bela Dimitrescu…").
    base = title.split(" (")[0] if is_game else title.split(",")[0].split(" (")[0]
    cores = [base] if is_game else list(dict.fromkeys([base, base.split()[0]]))
    # Initials ("Leon S. Kennedy", "Oswell E. Spencer") mustn't end the match.
    no_stop = r"(?:[^.?]|\b[A-Z]\.|\bc\.)"  # also "(c. 1923-2006)"
    start = None
    # Prefer a defining sentence ("is a", "was an", "are the"), then any is/was.
    for verb in (r"(?:is|was|are|were) (?:a|an|the|one)\b", r"(?:is|was|are|were)\b"):
        for core in cores:
            for m in re.finditer(
                rf"(?:\b(?:Lord|Lady|Sir|Countess|Count|Dr\.|The)\s+)?\b{re.escape(core)}s?\b(?!'s){no_stop}{{0,160}}?\b{verb}[^?]*?[.](?:\s|$)",
                text,
            ):
                cand = m.group(0)
                if not any(mk in cand for mk in INFOBOX_MARKERS) and ":" not in cand:
                    start = m.start()
                    break
            if start is not None:
                break
        if start is not None:
            break
    if start is None:
        return None
    text = text[start:]
    sentences = re.split(r"(?<!\s[A-Z]\.)(?<!Dr\.)(?<!Mr\.)(?<!St\.)(?<=[.!?])\s+(?=[A-Z])", text)
    out: list[str] = []
    for s in sentences:
        s = s.strip()
        junk = (
            "Prime universe" in s or s.count(":") >= 2 or "Cite error" in s or "↑" in s
            or "disambiguation" in s or len(s) < 30
            or re.match(r"(For (the|other)|See also|This article)\b", s)
            or any(m_ in s for m_ in INFOBOX_MARKERS)
        )
        if junk:
            if out:
                break
            return None  # the defining sentence itself is junk
        if sum(len(x) + 1 for x in out) + len(s) > MAX_CHARS and out:
            break
        out.append(s)
    lead = " ".join(out).strip()
    return lead if len(lead) >= 60 else None


def main() -> None:
    nodes: dict[str, dict] = {}
    for f in sorted((DEMO / "queries").glob("*.json")):
        for n in json.loads(f.read_text())["graph"]["nodes"]:
            nodes.setdefault(n["id"], n)

    out_dir = DEMO / "entities"
    out_dir.mkdir(exist_ok=True)
    for old in out_dir.glob("*.json"):
        old.unlink()

    written = 0
    for nid, n in sorted(nodes.items()):
        title = TITLE_OVERRIDES.get(nid, n["name"])
        lead = lead_text(title, is_game=nid.startswith("game-"))
        if not lead:
            print(f"  - no lead: {nid}")
            continue
        rec = {"id": nid, "title": title, "summary": lead, "section": "Overview", "url": page_url(title)}
        if nid in IMAGES:
            img, caption = IMAGES[nid]
            rec["image"] = {"path": f"demo/images/{img}.webp", "caption": caption}
        (out_dir / f"{nid}.json").write_text(json.dumps(rec, ensure_ascii=False, indent=1) + "\n")
        written += 1
    print(f"{written}/{len(nodes)} entities with lead text -> {out_dir.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
