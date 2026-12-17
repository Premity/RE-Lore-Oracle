"""Shared test setup.

CI installs only runtime/api/requirements.txt: the heavy ML stack (torch,
sentence-transformers) lives in the re-lore-base Docker image. Importing
app.graph.workflow builds the LangGraph pipeline, whose rerank node loads a
cross-encoder model at import time, so it is replaced with a stub here. Tests
cover the pure logic (classification, evidence assembly, API serialisers)
without Neo4j, Qdrant, Groq or model weights.
"""

import sys
import types
from pathlib import Path

API_ROOT = Path(__file__).resolve().parents[1]
if str(API_ROOT) not in sys.path:
    sys.path.insert(0, str(API_ROOT))

_workflow_stub = types.ModuleType("app.graph.workflow")
_workflow_stub.compiled_graph = None
sys.modules.setdefault("app.graph.workflow", _workflow_stub)
