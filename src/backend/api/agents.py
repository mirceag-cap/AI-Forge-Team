"""
Router: /api/agents

Reads agent definition files from .claude/agents/*.md and derives status from
ticket files at request time. No database involved.

Status priority: blocked > in_progress (running) > review > idle.
"""
from __future__ import annotations

from pathlib import Path
from typing import Any

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from parsers import parse_agent, parse_ticket, AgentData, TicketData

router = APIRouter()

# Project root is four levels above this file: src/backend/api/agents.py
_PROJECT_ROOT = Path(__file__).parent.parent.parent.parent
_AGENTS_DIR = _PROJECT_ROOT / ".claude" / "agents"
_TICKETS_DIR = _PROJECT_ROOT / ".claude" / "board" / "tickets"


def _get_agents_dir() -> Path:
    return _AGENTS_DIR


def _get_tickets_dir() -> Path:
    return _TICKETS_DIR


def _derive_status(agent_id: str, tickets: list[TicketData]) -> str:
    """Derive agent status from its assigned tickets.

    Priority: blocked > in_progress (-> 'running') > review > idle.
    """
    assigned = [t for t in tickets if t.assigned_to == agent_id]
    if any(t.blocked for t in assigned):
        return "blocked"
    if any(t.status == "in_progress" for t in assigned):
        return "running"
    if any(t.status == "review" for t in assigned):
        return "review"
    return "idle"


@router.get("/agents")
async def get_agents() -> JSONResponse:
    """Return all agents parsed from .claude/agents/*.md.

    Status is derived from ticket assignment at request time.
    Priority when multiple conditions match: blocked > in_progress > review > idle.
    """
    agents_dir = _get_agents_dir()
    tickets_dir = _get_tickets_dir()

    # Parse all ticket files so we can derive status
    tickets: list[TicketData] = []
    if tickets_dir.exists():
        for ticket_file in sorted(tickets_dir.glob("TICKET-*.md")):
            result = parse_ticket(ticket_file)
            if isinstance(result, TicketData):
                tickets.append(result)

    agents: list[dict[str, Any]] = []
    if agents_dir.exists():
        for agent_file in sorted(agents_dir.glob("*.md")):
            result = parse_agent(agent_file)
            if not isinstance(result, AgentData):
                continue
            agent_id = agent_file.stem  # e.g. "be-silas"
            agents.append({
                "id": agent_id,
                "name": result.name,
                "model": result.model or "",
                "description": result.description or "",
                "status": _derive_status(agent_id, tickets),
            })

    return JSONResponse({"data": agents, "error": None})
