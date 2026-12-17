import mimetypes
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.logging import configure_logging
from app.core.middleware import RequestLoggingMiddleware
from app.routers import health, query, graph, search

# Ensure modern image types are recognised on minimal Linux images.
# (StaticFiles looks types up per request, so registering after imports is fine.)
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("image/avif", ".avif")
mimetypes.add_type("image/jpeg", ".jpg")

_IMAGES_DIR = Path("/data/raw/images")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    configure_logging()
    yield


app = FastAPI(
    title="RE Lore Oracle API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RequestLoggingMiddleware)

app.include_router(health.router)
app.include_router(query.router)
app.include_router(graph.router)
app.include_router(search.router)

if _IMAGES_DIR.exists():
    app.mount("/images", StaticFiles(directory=str(_IMAGES_DIR)), name="images")
