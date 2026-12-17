# GitHub Pages demo — plan

A static demo of RE Lore Oracle on GitHub Pages. It has no backend: every answer is stored and replayed. The answers are written by hand to show what the system is meant to produce.

- **Deploy from:** `Premity/RE-Lore-Oracle` (fork), served from the `gh-pages` branch
- **URL:** https://premity.github.io/RE-Lore-Oracle/ (so Vite's `base` is `/RE-Lore-Oracle/`)
- **Visual direction:** B · Umbrella terminal (see the mockups at https://claude.ai/artifact/TzHeQG2zTxkFEsdzwup8f7)
- **Work branch:** `feature/gh-pages-demo`, pushed to the fork only

---

## Phase 1 — Demo mode (logic only, no visual changes)

1. **Build flag.** `VITE_DEMO=true` picks `src/api/demo/client.ts` in place of the real `src/api/client.ts`. Both export the same four functions (`streamQuery`, `fetchEntitySubgraph`, `searchEntities`, `healthCheck`), so the components don't change.
2. **Stage events.** Add an optional `stage` field to `StreamToken`: `{ stage: 'graph_retrieval', status: 'done', ms: 84, detail: '23 nodes · 41 edges' }`. The demo sends these, and the terminal UI prints them as boot-log lines. The real backend can send them later from `astream_events` `on_chain_start`/`on_chain_end`. That would be an optional follow-up for the real app.
3. **Stored-answer format.** One JSON file per question in `public/demo/queries/<id>.json`, loaded only when needed. `public/demo/index.json` lists the id, the question, keywords and aliases for each.
   ```jsonc
   {
     "id": "nemesis-tyrant",
     "query": "How is Nemesis connected to the Tyrant program?",
     "keywords": ["nemesis", "tyrant", "t-103", "ne-alpha"],
     "pipeline": {
       "entities": ["Nemesis", "Tyrant"],
       "stages": [{ "name": "classify_query", "ms": 12, "detail": "..." }, ...],
       "cypher": "MATCH (e) WHERE toLower(e.title) = ...",
       "rerank": [{ "title": "...", "section": "...", "score": 0.91 }]
     },
     "answer": "markdown…",
     "sources": [...], "images": [...], "graph": { "nodes": [...], "edges": [...] }
   }
   ```
4. **Replay.** Stage events arrive at realistic intervals. Graph and vector retrieval show as running in parallel. The answer then streams in chunks of 1–3 words with small random delays.
5. **Typed questions.** Match against the index with normalised word overlap, plus a bonus for entity aliases ("leon", "kennedy", "rpd"…). Above the threshold, replay that answer. Below it, return an in-character fallback that says it's a demo and suggests the three closest questions.
6. **Expanding the graph.** Clicking a node calls `fetchEntitySubgraph`, which reads from `public/demo/subgraphs/<entity_id>.json`. These are stored ahead of time for nodes that appear in the demo graphs. A node without a file shows "no further records".
7. **Pages setup.** Set Vite `base` from an env var, build every asset URL from `import.meta.env.BASE_URL`, and support `#q=<id>` links so a specific answer can be shared.

## Phase 2 — Terminal redesign (direction B)

1. **Theme.** Phosphor green `#9fe8a0`, bright `#c8ffc9`, dim `#6fae70`, amber `#ffb347`, warning red `#ff5a4e`, background `#070a07`, borders `#2f5a30`. Fonts: VT323 for display, IBM Plex Mono for everything else. Add a scanline overlay and a faint CRT vignette. Turn off flicker and typing effects when `prefers-reduced-motion` is set.
2. **Header.** The Umbrella-style logo mark (drawn in SVG, generic), `RE LORE ORACLE // RESEARCH ARCHIVE`, and `TERMINAL 03 · DEMO MODE · ACCESS LEVEL: GUEST`.
3. **Left panel (`QUERY_INDEX`).** Numbered questions (`[01] NEMESIS / TYRANT`), with the active one highlighted. The stack readout goes at the bottom.
4. **Message area.**
   - The question shows as a prompt line: `guest@oracle:~$ query "…"`
   - The pipeline prints as boot-log lines (`[ OK ] rerank .......... 3 kept ≥ 0.30`)
   - The answer appears as a dossier block with a red rule (subject and class lines, then markdown text)
   - Sources: a compact line that expands into a table with scores and wiki links
   - Images: `IMG_xxxx` frames that open in a full-screen viewer
   - A `--verbose` toggle reveals the Cypher query and the rerank table
5. **Right panel (`RELATION_MAP`).** Cytoscape restyled: rectangular nodes, dashed edges, the matched entity outlined in red, a colour legend by entity type, and click-to-expand.
6. **Input.** A `guest@oracle:~$` prompt with an `EXECUTE` button, a blinking cursor, and ↑/↓ to go through earlier questions.
7. **Empty state.** A short boot sequence ("Mounting archive… 14 records indexed") that ends with a list of questions to try.
8. **Mobile.** The panels stack, and the left panel and graph become tabs.
9. **Background video.** To be decided (see Open questions).

## Phase 3 — Content

1. **Questions** (proposed — edit freely):
   1. How is Nemesis connected to the Tyrant program?
   2. Which games connect Leon S. Kennedy and Ada Wong?
   3. Who founded Umbrella Corporation?
   4. What does Jill Valentine look like across the games? *(images)*
   5. Trace the origin of Las Plagas.
   6. What is the Progenitor virus and what came from it?
   7. Who is Albert Wesker and how did his allegiances change?
   8. What happened at the Spencer Mansion?
   9. Who are the Ashford twins?
   10. What is the G-virus and who created it?
   11. How did the Raccoon City incident end?
   12. Who is Ethan Winters and what is the Mold?
   13. What is the BSAA and how was it formed?
   14. Show me concept art of the Tyrant family. *(images)*
2. **Answers.** Hand-written, 120–250 words, checked against the wiki. Bold names, give dates, and finish with a link to the next question where it fits.
3. **Sources.** 3–5 per answer, each with a real Fandom URL, a section name and a believable rerank score.
4. **Graphs.** 10–25 nodes per answer. Ids follow the corpus format (`character-leon-s-kennedy`, `game-resident-evil-4`), and relationship types follow `docs/data-model.md`.
5. **Images.** `scripts/demo/fetch_images.py` uses the Fandom API (`action=query&prop=imageinfo`) to download a hand-picked list, converts each to WebP under about 120 KB, and writes `public/demo/images/` plus a `CREDITS.md`. About 30–50 images in total.
6. **Subgraphs** for each node that can be expanded.

## Phase 4 — Deployment

1. Add a `fork` git remote pointing at `Premity/RE-Lore-Oracle`.
2. Add `.github/workflows/deploy-demo.yml`. On push to `main` (and on manual run) it runs `npm ci` and `VITE_DEMO=true npm run build` in `runtime/frontend`, then `peaceiris/actions-gh-pages` publishes `dist/` to `gh-pages`. A guard, `if: github.repository == 'Premity/RE-Lore-Oracle'`, stops it running upstream.
3. Turn on Pages with `gh api` (source: `gh-pages` branch, root).
4. Add a social preview image, a `favicon`, a meta description, and a link to the demo in the README.

## Phase 5 — Checks

- Run every stored question; check typed-question matching and the fallback.
- Check phone width, reduced motion, keyboard use and contrast.
- Lighthouse; total size under about 10 MB.

---

## Decisions

- The terminal redesign applies to the **real app too** (shared components).
- **Two themes with a toggle:** `terminal` (new, default, no video) and `classic` (the original look with the background video). The choice is saved in `localStorage` under `re-lore-theme`.
- The background video is compressed from 77 MB (4K/60fps) to 1.7 MB (1080p/30fps, no audio). `bg-poster.jpg` shows while it loads, and only the poster shows under reduced motion.

## Progress

**Phase 1 — done** (branch `feature/gh-pages-demo`, not committed)
- `src/api/index.ts` picks the live or demo client; `src/api/demo/{client,matcher}.ts`
- Stage events added to the real backend (`routers/query.py`), and the rerank score is passed through to sources (`nodes/rerank.py`)
- Theme state in the store; `BackgroundVideo` only renders for `classic`; a basic theme toggle in the header
- `#q=` links (`useDeepLink`); sidebar reads `public/demo/index.json` in demo mode
- `VITE_BASE`, plus `npm run dev:demo` and `npm run build:demo`
- Seed data: `index.json` (all 14 questions) and `queries/nemesis-tyrant.json`. The other 13 come in Phase 3.

**Phase 2 — done** (not yet committed)
- `src/components/terminal/`: `TerminalShell` (three panels on lg+, tabs on mobile), `TerminalHeader`, `QueryIndex`, `BootScreen`, `TerminalMessage` (prompt line, `BootLog`, dossier answer, `--verbose` → `VerbosePanel`), `SourceList`, `ImageFrames` (full-screen viewer), `TerminalInput` (↑/↓ history), `RelationMap` (styled Cytoscape, focus node, click-to-expand, QUERY button)
- `Markdown.tsx`, a small renderer used by both themes (no innerHTML)
- `useQueryList` hook, shared by the classic sidebar and the terminal index
- Theme CSS in `index.css`: scanlines, vignette, flicker, cursor; all turned off under reduced motion
- Backend fix: `/graph/{id}` used to return `id=""` for every node (it read `node.get("element_id")`, a property that doesn't exist). It now reuses `_serialise_graph` from `/query`.
- Checked with headless screenshots at 1440×900 and 390×844, in both themes, with no console errors

**Phase 3 — done** (not yet committed)
- All 14 answers are written and checked against the wiki articles. Every source link resolves to a real page, and every snippet is a real sentence from that page.
- Images (15, about 770 KB as WebP) are listed in `scripts/demo/images.json` and downloaded with `python scripts/demo/wiki.py fetch-images`; credits are in `public/demo/images/CREDITS.md`. As in the real pipeline, only questions with a visual keyword (Jill, Tyrant art) run image retrieval.
- Expandable subgraphs are derived from the merged query graphs with `python scripts/demo/build_subgraphs.py` (101 entities, 200 relations).
- The query JSON files in `public/demo/queries/` are the source of truth: edit them directly, then rerun `build_subgraphs.py` if a graph changed.
- Relation map: the layout now accounts for label size, and a short pass afterwards removes any remaining overlaps.

**Phase 4 — done.** Live at https://premity.github.io/RE-Lore-Oracle/. The fork was renamed from RE-Lore-RAG-System to RE-Lore-Oracle, and the workflow actions were bumped to v5.

**Phase 5 — done**
- Lighthouse (local production build, mobile simulation): Performance 96, Accessibility 100, Best Practices 100, SEO 100. Performance was 84 before Cytoscape was split out (main bundle 608 KB → 185 KB) and the font stylesheet was made non-blocking.
- Contrast: added `term-muted` (#558a56, 4.9:1) for the dimmest text. `term-line` (2.5:1) is now used only for borders.
- Screen readers: the log is no longer a live region that announced every streamed word; a single status message reads "Searching the archive…" / "Answer ready.". There is now one `<h1>`.
- Keyboard: an INSPECT dropdown in the relation map selects entities without a mouse, and focus rings are visible throughout.
- The relation map re-fits when its panel resizes, and the boot-screen pipeline diagram no longer overflows.
- Regression (headless): all 14 queries replay, all 15 images load, select → expand works, the mobile layout is fine, and there are no console errors.

**Batch 2 — fan questions** (23 questions total)
- Nine everyday questions now sit at the top of the index: Leon, Chris, Claire, Lickers, Lady Dimitrescu, the RPD, the t-Virus, game order and the boulder. As before, each is checked against the wiki.
- Image questions include a visual phrase ("what does he look like", "show me pictures") so they match what the live pipeline does: its image search is conditional on wording (option C).
- Images: 49 in total (about 2.2 MB). Graph: 124 entities and 294 relations.
- Matcher: a small bonus for matching an entry's primary keyword, so "jill" goes to Jill's own question, and single letters are kept so "g virus" doesn't match the t-Virus.
- Markdown: a lead-in line followed by list items in the same block now renders as a list.
- The favicon has a transparent background, with PNG versions (32 px and a 180 px apple-touch-icon) alongside the SVG.

