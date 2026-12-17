from fastapi import APIRouter, HTTPException

from app.routers.query import _serialise_graph
from app.services.neo4j_service import neo4j_service

router = APIRouter(prefix="/graph", tags=["graph"])

_SUBGRAPH_CYPHER = """
MATCH (e {id: $entity_id})
CALL apoc.path.subgraphAll(e, {maxLevel: 2, limit: 50}) YIELD nodes, relationships
RETURN nodes, relationships
"""


@router.get("/{entity_id}")
async def get_entity_subgraph(entity_id: str):
    try:
        records = await neo4j_service.run(_SUBGRAPH_CYPHER, entity_id=entity_id)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    if not records:
        raise HTTPException(status_code=404, detail="Entity not found")

    # Same serialiser as /query, so expanded nodes share ids/names with the
    # query graph and merge cleanly in the UI.
    return _serialise_graph(records)
