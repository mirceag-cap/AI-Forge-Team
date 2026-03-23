"""
Parser for message files (.claude/board/messages/TICKET-NNN/NNN-agent-to-agent.md).
"""
from __future__ import annotations

import os
from datetime import datetime
from pathlib import Path
from typing import Union

from parsers.base import _load_frontmatter, _to_bool, _to_str
from parsers.models import MessageData, ParseError


def parse_message(file_path: Union[str, Path]) -> Union[MessageData, ParseError]:
    """
    Parse a message markdown file and return a MessageData instance.

    Timestamp is inferred from the file's mtime when not present in frontmatter.
    The `from` frontmatter key (Python keyword) is mapped to `from_agent`.

    Missing fields receive sensible defaults:
      - requires_response → False
      - type              → "handoff"

    Returns a ParseError if the YAML frontmatter is malformed.
    """
    path = Path(file_path)
    meta, body, error = _load_frontmatter(path)
    if error is not None:
        return error

    # Infer timestamp from file mtime
    try:
        mtime = os.path.getmtime(path)
        timestamp = datetime.fromtimestamp(mtime)
    except OSError:
        timestamp = None

    return MessageData(
        file_path=str(path),
        from_agent=_to_str(meta.get("from"), default=""),
        to=_to_str(meta.get("to"), default=""),
        ticket=_to_str(meta.get("ticket")),
        type=_to_str(meta.get("type"), default="handoff"),
        requires_response=_to_bool(meta.get("requires_response"), default=False),
        body=body.strip(),
        timestamp=timestamp,
    )
