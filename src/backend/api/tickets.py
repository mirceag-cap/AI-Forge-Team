"""
Router: /api/tickets

GET /api/tickets       — all tickets parsed from .claude/board/tickets/TICKET-*.md
                         query params: ?status=X&blocked=true/false
GET /api/tickets/{id}  — single ticket with its messages and related ADRs
"""
from __future__ import annotations

from pathlib import Path
from typing import Any, Optional

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse

from parsers import parse_ticket, parse_message, parse_adr, TicketData, MessageData, AdrData

router = APIRouter()

_PROJECT_ROOT = Path(__file__).parent.parent.parent.parent
_TICKETS_DIR = _PROJECT_ROOT / ".claude" / "board" / "tickets"
_MESSAGES_DIR = _PROJECT_ROOT / ".claude" / "board" / "messages"
_ADRS_DIR = _PROJECT_ROOT / "architecture"


def _get_tickets_dir() -> Path:
    return _TICKETS_DIR


def _get_messages_dir() -> Path:
    return _MESSAGES_DIR


def _get_adrs_dir() -> Path:
    return _ADRS_DIR


def _ticket_to_dict(t: TicketData) -> dict[str, Any]:
    return {
        "id": t.id,
        "title": t.title,
        "status": t.status,
        "blocked": t.blocked,
        "priority": t.priority,
        "assigned_to": t.assigned_to,
        "created_by": t.created_by,
    }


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


def _adr_to_dict(a: AdrData) -> dict[str, Any]:
    return {
        "id": a.id,
        "title": a.title,
        "status": a.status,
        "date": a.date,
        "ticket": a.ticket,
        "body": a.body,
    }


def _load_all_tickets() -> list[TicketData]:
    """Parse all TICKET-*.md files and return TicketData instances."""
    tickets_dir = _get_tickets_dir()
    results: list[TicketData] = []
    if not tickets_dir.exists():
        return results
    for f in sorted(tickets_dir.glob("TICKET-*.md")):
        result = parse_ticket(f)
        if isinstance(result, TicketData):
            results.append(result)
    return results


@router.get("/tickets")
async def get_tickets(
    status: Optional[str] = Query(default=None),
    blocked: Optional[bool] = Query(default=None),
) -> JSONResponse:
    """Return all tickets from .claude/board/tickets/, optionally filtered."""
    all_tickets = _load_all_tickets()

    filtered = all_tickets
    if status is not None:
        filtered = [t for t in filtered if t.status == status]
    if blocked is not None:
        filtered = [t for t in filtered if t.blocked == blocked]

    return JSONResponse({"data": [_ticket_to_dict(t) for t in filtered], "error": None})


@router.get("/tickets/{ticket_id}")
async def get_ticket(ticket_id: str) -> JSONResponse:
    """Return a single ticket with its messages and related ADRs."""
    tickets_dir = _get_tickets_dir()
    ticket_file = tickets_dir / f"{ticket_id}.md"

    if not ticket_file.exists():
        raise HTTPException(status_code=404, detail="Ticket not found")

    result = parse_ticket(ticket_file)
    if not isinstance(result, TicketData):
        raise HTTPException(status_code=404, detail="Ticket not found")

    ticket = _ticket_to_dict(result)

    # Collect messages for this ticket from .claude/board/messages/{ticket_id}/
    messages_dir = _get_messages_dir()
    ticket_messages_dir = messages_dir / ticket_id
    messages: list[dict[str, Any]] = []
    if ticket_messages_dir.exists():
        for msg_file in sorted(ticket_messages_dir.glob("*.md")):
            msg_result = parse_message(msg_file)
            if isinstance(msg_result, MessageData):
                messages.append(_message_to_dict(msg_result))

    # Sort by timestamp ascending
    messages.sort(key=lambda m: m["timestamp"] or "")

    # Collect ADRs that reference this ticket
    adrs_dir = _get_adrs_dir()
    adrs: list[dict[str, Any]] = []
    if adrs_dir.exists():
        for adr_file in sorted(adrs_dir.glob("*.md")):
            adr_result = parse_adr(adr_file)
            if isinstance(adr_result, AdrData) and adr_result.ticket == ticket_id:
                adrs.append(_adr_to_dict(adr_result))

    ticket["messages"] = messages
    ticket["adrs"] = adrs

    return JSONResponse({"data": ticket, "error": None})
