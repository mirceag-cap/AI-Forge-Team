"""
Router: /api/overview

Returns aggregate counts for the dashboard header/overview panel.

Shape:
  agents:    { total, running, idle }
  tickets:   { per_status: {backlog, sprint, in_progress, review, done}, blocked }
  messages:  { unread }
  proposals: { pending_human }

All counts are derived from markdown files at request time — no database.
"""
from __future__ import annotations

from pathlib import Path
from typing import Any

import frontmatter as fm_lib
from fastapi import APIRouter
from fastapi.responses import JSONResponse

from parsers import parse_agent, parse_ticket, parse_message, parse_proposal
from parsers import AgentData, TicketData, MessageData, ProposalData
from api.agents import _derive_status

router = APIRouter()

_PROJECT_ROOT = Path(__file__).parent.parent.parent.parent
_AGENTS_DIR = _PROJECT_ROOT / ".claude" / "agents"
_TICKETS_DIR = _PROJECT_ROOT / ".claude" / "board" / "tickets"
_MESSAGES_DIR = _PROJECT_ROOT / ".claude" / "board" / "messages"
_PROPOSALS_DIR = _PROJECT_ROOT / ".claude" / "process"


def _get_agents_dir() -> Path:
    return _AGENTS_DIR


def _get_tickets_dir() -> Path:
    return _TICKETS_DIR


def _get_messages_dir() -> Path:
    return _MESSAGES_DIR


def _get_proposals_dir() -> Path:
    return _PROPOSALS_DIR


@router.get("/overview")
async def get_overview() -> JSONResponse:
    """Return aggregate dashboard overview counts derived from markdown files."""
    tickets_dir = _get_tickets_dir()
    agents_dir = _get_agents_dir()
    messages_dir = _get_messages_dir()
    proposals_dir = _get_proposals_dir()

    # ── Load all tickets ────────────────────────────────────────────────────
    tickets: list[TicketData] = []
    if tickets_dir.exists():
        for f in sorted(tickets_dir.glob("TICKET-*.md")):
            r = parse_ticket(f)
            if isinstance(r, TicketData):
                tickets.append(r)

    # ── Agent counts ────────────────────────────────────────────────────────
    total_agents = 0
    running_agents = 0
    idle_agents = 0

    if agents_dir.exists():
        for agent_file in sorted(agents_dir.glob("*.md")):
            r = parse_agent(agent_file)
            if not isinstance(r, AgentData):
                continue
            total_agents += 1
            agent_id = agent_file.stem
            status = _derive_status(agent_id, tickets)
            if status == "running":
                running_agents += 1
            elif status == "idle":
                idle_agents += 1

    # ── Ticket counts ───────────────────────────────────────────────────────
    per_status: dict[str, int] = {
        "backlog": 0,
        "sprint": 0,
        "in_progress": 0,
        "review": 0,
        "done": 0,
    }
    blocked_count = 0
    for t in tickets:
        if t.status in per_status:
            per_status[t.status] += 1
        if t.blocked:
            blocked_count += 1

    # ── Unread messages ─────────────────────────────────────────────────────
    # "Unread" = messages with type=question OR type=blocker AND requires_response=True
    unread_count = 0
    if messages_dir.exists():
        for ticket_dir in messages_dir.iterdir():
            if not ticket_dir.is_dir():
                continue
            for msg_file in ticket_dir.glob("*.md"):
                r = parse_message(msg_file)
                if isinstance(r, MessageData):
                    if r.type in ("question", "blocker") and r.requires_response:
                        unread_count += 1

    # ── Proposals pending human review ──────────────────────────────────────
    pending_human = 0
    if proposals_dir.exists():
        for prop_file in proposals_dir.glob("*.md"):
            r = parse_proposal(prop_file)
            if isinstance(r, ProposalData) and r.requires_human:
                # Check reviewed_at in frontmatter directly
                try:
                    raw = prop_file.read_text(encoding="utf-8")
                    post = fm_lib.loads(raw)
                    reviewed_at = post.metadata.get("reviewed_at")
                    if reviewed_at is None:
                        pending_human += 1
                except Exception:  # noqa: BLE001
                    pass

    overview: dict[str, Any] = {
        "agents": {
            "total": total_agents,
            "running": running_agents,
            "idle": idle_agents,
        },
        "tickets": {
            "per_status": per_status,
            "blocked": blocked_count,
        },
        "messages": {
            "unread": unread_count,
        },
        "proposals": {
            "pending_human": pending_human,
        },
    }
    return JSONResponse({"data": overview, "error": None})
