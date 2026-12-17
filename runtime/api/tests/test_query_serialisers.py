"""Serialisers and stage events behind POST /query and GET /graph/{id}."""

from app.routers.query import (
    _serialise_graph,
    _serialise_images,
    _serialise_sources,
    _stage_detail,
)


class FakeNode(dict):
    """Mimics neo4j.graph.Node: mapping of properties plus labels/element_id."""

    def __init__(self, element_id, labels, **props):
        super().__init__(props)
        self.element_id = element_id
        self.labels = frozenset(labels)


class FakeRel:
    def __init__(self, start, rel_type, end):
        self.start_node, self.type, self.end_node = start, rel_type, end


# ── images / sources ───────────────────────────────────────────────────────


def test_images_get_browser_paths():
    out = _serialise_images([
        {"image_id": "a", "image_path": "/data/raw/images/char/a.webp", "caption": "Jill"},
        {"image_id": "b", "image_path": "https://cdn.example/b.png"},
    ])
    assert out[0] == {"image_id": "a", "path": "/api/images/char/a.webp", "caption": "Jill"}
    assert out[1]["path"] == "https://cdn.example/b.png"
    assert out[1]["caption"] == "b"  # falls back to the id


def test_sources_dedupe_by_entity_and_carry_rerank_score():
    out = _serialise_sources([
        {"entity_id": "e1", "title": "Leon", "section": "Bio", "parent_text": "x" * 500, "rerank_score": 0.91},
        {"entity_id": "e1", "title": "Leon", "section": "Other"},
        {"entity_id": "e2", "chunk_text": "short"},
    ])
    assert [s["entity_id"] for s in out] == ["e1", "e2"]
    assert out[0]["score"] == 0.91 and len(out[0]["snippet"]) == 200
    assert out[1]["title"] == "e2" and out[1]["score"] is None


# ── graph ──────────────────────────────────────────────────────────────────


def test_graph_uses_entity_ids_and_names():
    leon = FakeNode("4:1", ["Character"], id="character-leon", title="Leon S. Kennedy")
    ada = FakeNode("4:2", ["Character"], id="character-ada", name="Ada Wong")
    g = _serialise_graph([{"nodes": [leon, ada, leon], "relationships": [FakeRel(leon, "MENTIONS", ada)]}])
    assert [n["id"] for n in g["nodes"]] == ["character-leon", "character-ada"]
    assert [n["name"] for n in g["nodes"]] == ["Leon S. Kennedy", "Ada Wong"]
    assert g["edges"] == [{"source": "character-leon", "type": "MENTIONS", "target": "character-ada"}]


def test_graph_falls_back_to_text_results():
    g = _serialise_graph([], [
        {"entity_id": "virus-t", "entity_type": "virus", "title": "t-Virus"},
        {"entity_id": "virus-t", "entity_type": "virus", "title": "t-Virus"},
        {"entity_id": "odd-thing", "entity_type": "weird"},
    ])
    assert [(n["id"], n["labels"]) for n in g["nodes"]] == [("virus-t", ["Virus"]), ("odd-thing", ["Entity"])]


def test_graph_is_capped_and_dangling_edges_trimmed():
    nodes = [FakeNode(f"4:{i}", ["Enemy"], id=f"n{i}") for i in range(70)]
    rels = [FakeRel(nodes[0], "MENTIONS", nodes[1]), FakeRel(nodes[0], "MENTIONS", nodes[65])]
    g = _serialise_graph([{"nodes": nodes, "relationships": rels}])
    assert len(g["nodes"]) == 60
    assert g["edges"] == [{"source": "n0", "type": "MENTIONS", "target": "n1"}]


# ── stage events ───────────────────────────────────────────────────────────


def test_stage_details():
    assert _stage_detail("classify_query", {"entity_hints": ["Nemesis", "Tyrant"]}) == "entities: Nemesis, Tyrant"
    assert _stage_detail("classify_query", {"entity_hints": []}) == "no entity hints"
    recs = [{"nodes": [1, 2, 3], "relationships": [1, 2]}, {"nodes": [4], "relationships": []}]
    assert _stage_detail("graph_retrieval", {"graph_results": recs}) == "4 nodes · 2 edges"
    assert _stage_detail("vector_retrieval", {"text_results": [{}] * 15}) == "15 candidates (dense+bm25)"
    assert _stage_detail("rerank", {"text_results": [{}] * 3}) == "3 kept ≥ 0.30"
    assert _stage_detail("image_retrieval", {"image_results": []}) == "0 matches"
    assert _stage_detail("assemble_evidence", {"evidence": "abc"}) == "3 chars of evidence"
    assert _stage_detail("generate_answer", {"answer": "x"}) == ""
    assert _stage_detail("rerank", None) == ""
