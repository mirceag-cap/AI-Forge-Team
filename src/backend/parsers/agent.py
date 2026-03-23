"""
Parser for agent definition files (.claude/agents/agent-id.md).
"""
from __future__ import annotations

from pathlib import Path
from typing import Union

from parsers.base import _load_frontmatter, _to_str
from parsers.models import AgentData, ParseError


def parse_agent(file_path: Union[str, Path]) -> Union[AgentData, ParseError]:
    """
    Parse an agent definition markdown file and return an AgentData instance.

    Agent definitions use YAML frontmatter with at minimum a `name` field.
    The `name` field defaults to the filename stem if absent.

    Returns a ParseError if the YAML frontmatter is malformed.
    """
    path = Path(file_path)
    meta, _body, error = _load_frontmatter(path)
    if error is not None:
        return error

    return AgentData(
        file_path=str(path),
        name=_to_str(meta.get("name"), default=path.stem),
        model=_to_str(meta.get("model")),
        description=_to_str(meta.get("description")),
    )
