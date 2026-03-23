"""
Router: /api/adrs

GET /api/adrs       — all ADRs parsed from architecture/*.md, optional ?status=X
GET /api/adrs/{id}  — single ADR with related ticket info
"""
from __future__ import annotations

from pathlib import Path
from typing import Any, Optional

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse

from parsers import parse_adr, parse_ticket, AdrData, TicketData

router = APIRouter()

_PROJECT_ROOT = Path(__file__).parent.parent.parent.parent
_ADRS_DIR = _PROJECT_ROOT / "architecture"
_TICKETS_DIR = _PROJECT_ROOT / ".claude" / "board" / "tickets"


def _get_adrs_dir() -> Path:
    return _ADRS_DIR


def _get_tickets_dir() -> Path:
    return _TICKETS_DIR


def _adr_to_dict(a: AdrData) -> dict[str, Any]:
    return {
        "id": a.id,
        "title": a.title,
        "status": a.status,
        "date": a.date,
        "ticket": a.ticket,
        "body": a.body,
    }


@router.get("/adrs")
async def get_adrs(
    status: Optional[str] = Query(default=None),
) -> JSONResponse:
    """Return all ADRs from architecture/*.md, optionally filtered by status."""
    adrs_dir = _get_adrs_dir()
    adrs: list[dict[str, Any]] = []

    if adrs_dir.exists():
        for adr_file in sorted(adrs_dir.glob("*.md"), reverse=True):
            result = parse_adr(adr_file)
            if not isinstance(result, AdrData):
                continue
            if status is not None and result.status != status:
                continue
            adrs.append(_adr_to_dict(result))

    return JSONResponse({"data": adrs, "error": None})


@router.get("/adrs/{adr_id}")
async def get_adr(adr_id: str) -> JSONResponse:
    """Return a single ADR with related ticket info if the ticket field is set."""
    adrs_dir = _get_adrs_dir()
    adr_file = adrs_dir / f"{adr_id}.md"

    if not adr_file.exists():
        raise HTTPException(status_code=404, detail="ADR not found")

    result = parse_adr(adr_file)
    if not isinstance(result, AdrData):
        raise HTTPException(status_code=404, detail="ADR not found")

    adr = _adr_to_dict(result)

    # Look up the related ticket when the ADR has a ticket reference
    related_ticket: Optional[dict[str, Any]] = None
    if result.ticket:
        tickets_dir = _get_tickets_dir()
        ticket_file = tickets_dir / f"{result.ticket}.md"
        if ticket_file.exists():
            ticket_result = parse_ticket(ticket_file)
            if isinstance(ticket_result, TicketData):
                related_ticket = {
                    "id": ticket_result.id,
                    "title": ticket_result.title,
                    "status": ticket_result.status,
                    "blocked": ticket_result.blocked,
                    "priority": ticket_result.priority,
                    "assigned_to": ticket_result.assigned_to,
                }

    adr["related_ticket"] = related_ticket
    return JSONResponse({"data": adr, "error": None})
