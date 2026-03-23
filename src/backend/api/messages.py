"""
Router: /api/messages

GET /api/messages              — all messages grouped by from_agent (inbox view)
GET /api/messages/ticket/{id}  — messages for a specific ticket (thread view)
"""
from __future__ import annotations

from pathlib import Path
from typing import Any

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from parsers import parse_message, parse_agent, MessageData, AgentData

router = APIRouter()

_PROJECT_ROOT = Path(__file__).parent.parent.parent.parent
_MESSAGES_DIR = _PROJECT_ROOT / ".claude" / "board" / "messages"
_AGENTS_DIR = _PROJECT_ROOT / ".claude" / "agents"


def _get_messages_dir() -> Path:
    return _MESSAGES_DIR


def _get_agents_dir() -> Path:
    return _AGENTS_DIR


def _message_to_dict(m: MessageData) -> dict[str, Any]:
    return {
        "ticket_id": m.ticket,
        "from_agent": m.from_agent,
        "to_agent": m.to,
        "type": m.type,
        "requires_response": m.requires_response,
        "body": m.body,
        "timestamp": m.timestamp.isoformat() if m.timestamp else None,
    }


def _load_agent_index() -> dict[str, dict[str, str]]:
    """Return a dict of agent_id -> {name, model} from agent markdown files."""
    agents_dir = _get_agents_dir()
    index: dict[str, dict[str, str]] = {}
    if not agents_dir.exists():
        return index
    for agent_file in agents_dir.glob("*.md"):
        result = parse_agent(agent_file)
        if isinstance(result, AgentData):
            index[agent_file.stem] = {
                "name": result.name,
                "model": result.model or "",
            }
    return index


@router.get("/messages")
async def get_messages_grouped() -> JSONResponse:
    """
    Return all messages grouped by from_agent (inbox view).

    Response shape: { data: [ { agent_id, agent_name, model, messages: [] }[] ], error }
    """
    messages_dir = _get_messages_dir()
    agent_index = _load_agent_index()

    # Walk all subdirectories of .claude/board/messages/
    grouped: dict[str, dict[str, Any]] = {}
    if messages_dir.exists():
        for ticket_dir in sorted(messages_dir.iterdir()):
            if not ticket_dir.is_dir():
                continue
            for msg_file in sorted(ticket_dir.glob("*.md")):
                result = parse_message(msg_file)
                if not isinstance(result, MessageData):
                    continue
                agent_id = result.from_agent
                if not agent_id:
                    continue
                if agent_id not in grouped:
                    agent_info = agent_index.get(agent_id, {})
                    grouped[agent_id] = {
                        "agent_id": agent_id,
                        "agent_name": agent_info.get("name") or agent_id,
                        "model": agent_info.get("model") or "",
                        "messages": [],
                    }
                grouped[agent_id]["messages"].append(_message_to_dict(result))

    # Sort messages within each group by timestamp
    for group in grouped.values():
        group["messages"].sort(key=lambda m: m["timestamp"] or "")

    result_list = sorted(grouped.values(), key=lambda g: g["agent_id"])
    return JSONResponse({"data": result_list, "error": None})


@router.get("/messages/ticket/{ticket_id}")
async def get_messages_for_ticket(ticket_id: str) -> JSONResponse:
    """Return all messages for a specific ticket in chronological order (thread view)."""
    messages_dir = _get_messages_dir()
    ticket_messages_dir = messages_dir / ticket_id

    messages: list[dict[str, Any]] = []
    if ticket_messages_dir.exists():
        for msg_file in sorted(ticket_messages_dir.glob("*.md")):
            result = parse_message(msg_file)
            if isinstance(result, MessageData):
                messages.append(_message_to_dict(result))

    messages.sort(key=lambda m: m["timestamp"] or "")
    return JSONResponse({"data": messages, "error": None})
