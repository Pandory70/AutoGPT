from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os

from routes.world import router as world_router
from routes.game import router as game_router

app = FastAPI(
    title="AI RPG Game — Europe",
    description="Narrative RPG with Claude AI and an interactive Europe map",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(world_router)
app.include_router(game_router)

# Serve frontend static files if the frontend directory exists
frontend_dir = os.path.join(os.path.dirname(__file__), "..", "frontend")
frontend_dir = os.path.abspath(frontend_dir)

if os.path.isdir(frontend_dir):
    app.mount("/static", StaticFiles(directory=frontend_dir), name="static")

    @app.get("/", response_class=FileResponse)
    def serve_index():
        return os.path.join(frontend_dir, "index.html")


@app.get("/health")
def health():
    return {"status": "ok"}
