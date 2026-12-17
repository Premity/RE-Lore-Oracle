"""LangGraph node logic that runs without external services."""

from app.graph.nodes.assemble import _meaningful_len, assemble_evidence
from app.graph.nodes.classify import _extract_hints, classify_query


def _state(**overrides):
    base = {
        "query": "",
        "entity_hints": [],
        "needs_image_search": False,
        "graph_results": [],
        "text_results": [],
        "image_results": [],
        "evidence": "",
        "answer": "",
        "retrieval_adequate": False,
    }
    base.update(overrides)
    return base


# ── classify_query ─────────────────────────────────────────────────────────


def test_classify_query():
    out = classify_query(_state(query="Who is Albert Wesker?"))
    assert "Albert Wesker" in out["entity_hints"]
    assert out["needs_image_search"] is False


def test_classify_flags_visual_questions():
    out = classify_query(_state(query="What does Jill Valentine look like?"))
    assert out["needs_image_search"] is True
    assert "Jill Valentine" in out["entity_hints"]


def test_hint_patterns():
    hints = _extract_hints("Did the BSAA and S.T.A.R.S. fight the T-Virus?")
    assert "BSAA" in hints
    assert "S.T.A.R.S" in hints  # dotted abbreviation, trailing dot stripped
    assert "T-Virus" in hints


def test_lowercase_query_falls_back_to_known_aliases():
    assert _extract_hints("what is the t-virus") == ["t-virus"]
    assert _extract_hints("tell me about some monsters") == []


def test_hints_are_deduplicated_in_order():
    assert _extract_hints("Leon met Leon") == ["Leon"]


# ── assemble_evidence ──────────────────────────────────────────────────────

LONG = "Umbrella developed the t-Virus at the Arklay Laboratory beneath the Spencer Mansion. " * 2


def test_meaningful_len_ignores_citation_brackets():
    assert _meaningful_len("[ 1 ] [ ] [12]") == 0
    assert _meaningful_len("abc [ 3 ]") == 3


def test_assemble_dedupes_sections_and_skips_stubs():
    text_results = [
        {"entity_id": "virus-t", "title": "t-Virus", "section": "History", "parent_text": LONG},
        {"entity_id": "virus-t", "title": "t-Virus", "section": "History", "parent_text": LONG},  # same section
        {"entity_id": "virus-t", "title": "t-Virus", "section": "Gallery", "parent_text": "[ 1 ] [ 2 ]"},  # stub
    ]
    evidence = assemble_evidence(_state(text_results=text_results))["evidence"]
    assert evidence.count("### t-Virus — History") == 1
    assert "Gallery" not in evidence


def test_assemble_lists_concept_art():
    images = [{"image_id": "img-1", "caption": "Nemesis concept", "entity_id": "enemy-nemesis", "section": "Infobox"}]
    evidence = assemble_evidence(_state(image_results=images))["evidence"]
    assert "## Concept Art Found" in evidence
    assert "- [img-1] Nemesis concept (entity: enemy-nemesis, section: Infobox)" in evidence


def test_assemble_with_nothing_found():
    assert assemble_evidence(_state())["evidence"] == "No relevant lore found."
