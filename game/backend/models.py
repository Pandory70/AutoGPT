from pydantic import BaseModel
from typing import List, Optional


class Region(BaseModel):
    id: str
    name: str
    capital: str
    neighbors: List[str]
    description: str
    svg_points: str  # SVG polygon points string "x1,y1 x2,y2 ..."
    label_x: float   # x position for region label
    label_y: float   # y position for region label


class Player(BaseModel):
    session_id: str
    name: str
    status: str  # peasant | noble | king
    current_region: str
    history: List[dict]  # {"role": "user"|"assistant", "content": "..."}


class StartRequest(BaseModel):
    name: str
    status: str  # peasant | noble | king


class StartResponse(BaseModel):
    session_id: str
    player: dict
    region: dict


class MoveRequest(BaseModel):
    session_id: str
    region_id: str


class MoveResponse(BaseModel):
    ok: bool
    region: Optional[dict] = None
    error: Optional[str] = None


class ActionRequest(BaseModel):
    session_id: str
    text: str


class ActionResponse(BaseModel):
    response: str
    region: dict


class StateResponse(BaseModel):
    player: dict
    region: dict
