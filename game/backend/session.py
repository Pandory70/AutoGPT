"""In-memory session store. Each session holds a Player dict."""

import uuid
from typing import Optional

_sessions: dict[str, dict] = {}

MAX_HISTORY = 6  # keep last 6 messages (3 exchanges) for AI context


def create_session(name: str, status: str, start_region: str = "france") -> dict:
    session_id = str(uuid.uuid4())
    player = {
        "session_id": session_id,
        "name": name,
        "status": status,
        "current_region": start_region,
        "history": [],
    }
    _sessions[session_id] = player
    return player


def get_session(session_id: str) -> Optional[dict]:
    return _sessions.get(session_id)


def update_region(session_id: str, region_id: str) -> None:
    if session_id in _sessions:
        _sessions[session_id]["current_region"] = region_id


def append_history(session_id: str, role: str, content: str) -> None:
    if session_id not in _sessions:
        return
    history = _sessions[session_id]["history"]
    history.append({"role": role, "content": content})
    # Keep only the last MAX_HISTORY messages
    if len(history) > MAX_HISTORY:
        _sessions[session_id]["history"] = history[-MAX_HISTORY:]
