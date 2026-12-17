#!/usr/bin/env python3
"""Derive the demo's expandable subgraphs from the stored query records.

Every node/edge across runtime/frontend/public/demo/queries/*.json is merged
into one graph; each node then gets subgraphs/<entity_id>.json holding its
1-hop neighbourhood (plus edges among those neighbours). This mirrors what
GET /graph/{entity_id} returns from Neo4j in the live app, so "EXPAND" in the
relation map can link entities across different stored answers.

    python scripts/demo/build_subgraphs.py
"""

import json
from pathlib import Path

DEMO = Path(__file__).resolve().parents[2] / "runtime/frontend/public/demo"
MAX_NEIGHBOURS = 24


def main() -> None:
    nodes: dict[str, dict] = {}
    edges: set[tuple[str, str, str]] = set()
    for f in sorted((DEMO / "queries").glob("*.json")):
        g = json.loads(f.read_text())["graph"]
        for n in g["nodes"]:
            nodes.setdefault(n["id"], n)
        for e in g["edges"]:
            edges.add((e["source"], e["type"], e["target"]))

    adjacency: dict[str, set[str]] = {nid: set() for nid in nodes}
    for s, _, t in edges:
        adjacency[s].add(t)
        adjacency[t].add(s)

    out_dir = DEMO / "subgraphs"
    out_dir.mkdir(exist_ok=True)
    for old in out_dir.glob("*.json"):
        old.unlink()

    for nid, neighbours in adjacency.items():
        # Keep the best-connected neighbours if a hub has too many.
        keep = sorted(neighbours, key=lambda x: -len(adjacency[x]))[:MAX_NEIGHBOURS]
        ids = {nid, *keep}
        sub = {
            "nodes": [nodes[i] for i in sorted(ids, key=lambda x: (x != nid, x))],
            "edges": [{"source": s, "type": r, "target": t} for s, r, t in sorted(edges) if s in ids and t in ids],
        }
        (out_dir / f"{nid}.json").write_text(json.dumps(sub, ensure_ascii=False, separators=(",", ":")) + "\n")

    print(f"{len(nodes)} entities, {len(edges)} relations -> {len(adjacency)} subgraphs in {out_dir.relative_to(DEMO.parents[3])}")


if __name__ == "__main__":
    main()
