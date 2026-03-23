"""
Router: /api/errors

GET /api/errors — collect parse errors on-the-fly by attempting to parse all
                  markdown files. Returns any files that fail to parse.
"""
from __future__ import annotations

from pathlib import Path
from typing import Any

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from parsers import (
    parse_agent, parse_ticket, parse_message, parse_adr, parse_proposal,
    ParseError,
)

router = APIRouter()

_PROJECT_ROOT = Path(__file__).parent.parent.parent.parent


def _collect_parse_errors() -> list[dict[str, Any]]:
    """Scan all known markdown directories and return parse errors."""
    errors: list[dict[str, Any]] = []

    checks: list[tuple[str, Any]] = []

    # Agent files
    agents_dir = _PROJECT_ROOT / ".claude" / "agents"
    if agents_dir.exists():
        for f in sorted(agents_dir.glob("*.md")):
            checks.append((str(f), parse_agent(f)))

    # Ticket files
    tickets_dir = _PROJECT_ROOT / ".claude" / "board" / "tickets"
    if tickets_dir.exists():
        for f in sorted(tickets_dir.glob("TICKET-*.md")):
            checks.append((str(f), parse_ticket(f)))

    # Message files
    messages_dir = _PROJECT_ROOT / ".claude" / "board" / "messages"
    if messages_dir.exists():
        for ticket_dir in sorted(messages_dir.iterdir()):
            if not ticket_dir.is_dir():
                continue
            for f in sorted(ticket_dir.glob("*.md")):
                checks.append((str(f), parse_message(f)))

    # ADR files
    adrs_dir = _PROJECT_ROOT / "architecture"
    if adrs_dir.exists():
        for f in sorted(adrs_dir.glob("*.md")):
            checks.append((str(f), parse_adr(f)))

    # Proposal files
    proposals_dir = _PROJECT_ROOT / ".claude" / "process"
    if proposals_dir.exists():
        for f in sorted(proposals_dir.glob("*.md")):
            checks.append((str(f), parse_proposal(f)))

    for file_path, result in checks:
        if isinstance(result, ParseError):
            errors.append({
                "file_path": result.file_path,
                "error_message": result.error_message,
            })

    return errors


@router.get("/errors")
async def get_errors() -> JSONResponse:
    """Return all current parse errors (for the dashboard alert banner)."""
    errors = _collect_parse_errors()
    return JSONResponse({"data": errors, "error": None})
