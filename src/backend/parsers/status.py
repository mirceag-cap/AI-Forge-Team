"""
Parser for agent status files (wherever agents write their current status).
"""
from __future__ import annotations

from pathlib import Path
from typing import Union

from parsers.base import _load_frontmatter, _to_str
from parsers.models import ParseError, StatusData


def parse_status(file_path: Union[str, Path]) -> Union[StatusData, ParseError]:
    """
    Parse a status markdown file and return a StatusData instance.

    Expected frontmatter fields:
      agent, status, ticket (optional), started_at (optional), updated_at (optional)

    Returns a ParseError if the YAML frontmatter is malformed.
    """
    path = Path(file_path)
    meta, _body, error = _load_frontmatter(path)
    if error is not None:
        return error

    return StatusData(
        file_path=str(path),
        agent=_to_str(meta.get("agent"), default=""),
        status=_to_str(meta.get("status"), default=""),
        ticket=_to_str(meta.get("ticket")),
        started_at=_to_str(meta.get("started_at")),
        updated_at=_to_str(meta.get("updated_at")),
    )
