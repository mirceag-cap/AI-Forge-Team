"""
Parser for ticket files (.claude/board/tickets/TICKET-NNN.md).
"""
from __future__ import annotations

from pathlib import Path
from typing import Union

from parsers.base import _load_frontmatter, _to_bool, _to_list, _to_str
from parsers.models import ParseError, TicketData


def parse_ticket(file_path: Union[str, Path]) -> Union[TicketData, ParseError]:
    """
    Parse a ticket markdown file and return a TicketData instance.

    Missing fields receive sensible defaults:
      - status   → "backlog"
      - priority → "medium"
      - blocked  → False

    Returns a ParseError if the YAML frontmatter is malformed.
    """
    path = Path(file_path)
    meta, _body, error = _load_frontmatter(path)
    if error is not None:
        return error

    return TicketData(
        file_path=str(path),
        id=_to_str(meta.get("id"), default=path.stem),
        title=_to_str(meta.get("title"), default=""),
        status=_to_str(meta.get("status"), default="backlog"),
        blocked=_to_bool(meta.get("blocked"), default=False),
        priority=_to_str(meta.get("priority"), default="medium"),
        assigned_to=_to_str(meta.get("assigned_to")),
        created_by=_to_str(meta.get("created_by")),
        depends_on=_to_list(meta.get("depends_on")),
    )
