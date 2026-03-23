"""
Parser for process evolution proposal files (.claude/evo-sage/proposals/PROP-NNN.md).
"""
from __future__ import annotations

from pathlib import Path
from typing import Union

from parsers.base import _load_frontmatter, _to_bool, _to_list, _to_str
from parsers.models import ParseError, ProposalData


def parse_proposal(file_path: Union[str, Path]) -> Union[ProposalData, ParseError]:
    """
    Parse a proposal markdown file and return a ProposalData instance.

    The `id` field is always derived from the filename stem (e.g. "PROP-001").
    The `body` field contains the full markdown content below the frontmatter.

    Returns a ParseError if the YAML frontmatter is malformed.
    """
    path = Path(file_path)
    meta, body, error = _load_frontmatter(path)
    if error is not None:
        return error

    return ProposalData(
        file_path=str(path),
        id=path.stem,
        date=_to_str(meta.get("date")),
        type=_to_str(meta.get("type")),
        affects=_to_list(meta.get("affects")),
        requires_human=_to_bool(meta.get("requires_human"), default=False),
        body=body.strip(),
    )
