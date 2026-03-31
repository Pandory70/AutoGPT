from fastapi import APIRouter, HTTPException, Header
from typing import Optional

from models import StartRequest, StartResponse, MoveRequest, MoveResponse, ActionRequest, ActionResponse, StateResponse
from map_data import REGIONS_BY_ID
from session import create_session, get_session, update_region, append_history
from ai import generate_narrative

router = APIRouter(prefix="/api/game", tags=["game"])


def _require_session(session_id: str) -> dict:
    player = get_session(session_id)
    if not player:
        raise HTTPException(status_code=404, detail="Session not found. Start a new game.")
    return player


def _require_region(region_id: str) -> dict:
    region = REGIONS_BY_ID.get(region_id)
    if not region:
        raise HTTPException(status_code=404, detail=f"Region '{region_id}' not found")
    return region.model_dump()


@router.post("/start", response_model=StartResponse)
def start_game(req: StartRequest):
    if req.status not in ("peasant", "noble", "king"):
        raise HTTPException(status_code=400, detail="status must be 'peasant', 'noble', or 'king'")
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="name cannot be empty")

    player = create_session(req.name.strip(), req.status)
    region = _require_region(player["current_region"])
    return StartResponse(session_id=player["session_id"], player=player, region=region)


@router.get("/state", response_model=StateResponse)
def get_state(session_id: str):
    player = _require_session(session_id)
    region = _require_region(player["current_region"])
    return StateResponse(player=player, region=region)


@router.post("/move", response_model=MoveResponse)
def move_player(req: MoveRequest):
    player = _require_session(req.session_id)
    current_region = REGIONS_BY_ID.get(player["current_region"])

    if not current_region:
        raise HTTPException(status_code=500, detail="Current region data missing")

    if req.region_id not in current_region.neighbors:
        return MoveResponse(
            ok=False,
            error=f"Vous ne pouvez pas voyager directement de {current_region.name} vers cette région. "
                  f"Elle n'est pas adjacente à votre position actuelle.",
        )

    target = REGIONS_BY_ID.get(req.region_id)
    if not target:
        raise HTTPException(status_code=404, detail=f"Region '{req.region_id}' not found")

    update_region(req.session_id, req.region_id)
    return MoveResponse(ok=True, region=target.model_dump())


@router.post("/action", response_model=ActionResponse)
async def player_action(req: ActionRequest):
    player = _require_session(req.session_id)
    region = _require_region(player["current_region"])

    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Action text cannot be empty")

    narrative = await generate_narrative(player, region, req.text.strip())

    append_history(req.session_id, "user", req.text.strip())
    append_history(req.session_id, "assistant", narrative)

    return ActionResponse(response=narrative, region=region)
